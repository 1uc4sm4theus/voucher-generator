// Camada de armazenamento. Três backends, escolhidos pelas variáveis de ambiente:
//   1. DATA_BACKEND=memory                      -> memória (só para `npm run dev`; NÃO persiste na Vercel)
//   2. REDIS_URL (Redis conectado pela Vercel)   -> Redis (produção sem planilha)
//   3. SHEET_ID + conta de serviço Google       -> Google Sheets
import fs from "node:fs";
import path from "node:path";
import { JWT } from "google-auth-library";
import { createClient } from "redis";
import { hashPin } from "./auth-crypto.js";

const MEMORY = process.env.DATA_BACKEND === "memory";
const REDIS_URL = process.env.REDIS_URL ?? process.env.KV_URL;
const USE_REDIS = !MEMORY && !!REDIS_URL;

// No Redis lemos sempre fresco (várias instâncias serverless); no Sheets, cache curto para poupar a API.
const TTL = USE_REDIS ? { Reservas: 0, default: 60_000 } : { Reservas: 8_000, default: 60_000 };
const cache = globalThis.__llCache ?? (globalThis.__llCache = new Map());

function loadSeed() {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "seed.json"), "utf8"));
}

// ---------- backend em memória (demo/teste local) ----------
function mem() {
  if (!globalThis.__llMem) {
    const seed = loadSeed();
    const demoHash = hashPin("demo1234");
    for (const r of seed.Vendedores.slice(1)) r[2] = demoHash; // todos com a senha demo1234
    globalThis.__llMem = seed;
  }
  return globalThis.__llMem;
}

// ---------- backend Redis (Upstash) ----------
// Por aba: ll:v1:hdr:<aba> = cabeçalho (JSON) e ll:v1:rows:<aba> = lista com uma linha de dados por item.
// Cada aba é carregada do data/seed.json na primeira vez que é usada.
// Uma conexão por instância serverless, reaproveitada entre requisições.
function redis() {
  return (globalThis.__llRedis ??= (async () => {
    const c = createClient({ url: REDIS_URL });
    c.on("error", (e) => console.error("Redis:", e.message));
    try { await c.connect(); } catch (e) { globalThis.__llRedis = undefined; throw e; }
    return c;
  })());
}
const HDR = (n) => `ll:v1:hdr:${n}`;
const ROWS = (n) => `ll:v1:rows:${n}`;
const LOCK = (n) => `ll:v1:lock:${n}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ensureSeeded(name) {
  const r = await redis();
  if (await r.exists(HDR(name))) return;

  const got = await r.set(LOCK(name), "1", { NX: true, EX: 30 });
  if (!got) { // outra instância está carregando: espera terminar
    for (let i = 0; i < 20; i++) { await sleep(500); if (await r.exists(HDR(name))) return; }
    throw new Error(`Carga inicial da aba ${name} demorou demais`);
  }

  const [header = [], ...rows] = loadSeed()[name] ?? [];
  let data = rows;
  if (name === "Vendedores") {
    const pin = process.env.ADMIN_PIN;
    if (!pin || pin.length < 6) throw new Error("Defina a variável ADMIN_PIN (mínimo 6 caracteres) antes do primeiro acesso");
    // Só quem está Ativo = Sim ganha senha; os demais ficam sem PIN_Hash (não conseguem entrar).
    data = rows.map((x) => (String(x[3]).trim().toLowerCase() === "sim" ? [x[0], x[1], hashPin(pin), ...x.slice(3)] : x));
  }
  await r.del(ROWS(name));
  for (let i = 0; i < data.length; i += 200) await r.rPush(ROWS(name), data.slice(i, i + 200).map((x) => JSON.stringify(x)));
  await r.set(HDR(name), JSON.stringify(header)); // por último: é o marcador de "carga concluída"
}

// ---------- Google Sheets via REST ----------
let jwt;
async function token() {
  jwt ??= new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return (await jwt.getAccessToken()).token;
}
async function api(pathAndQuery, { method = "GET", body } = {}) {
  const id = process.env.SHEET_ID;
  if (!id) throw new Error("Nenhum armazenamento configurado: conecte o Redis (REDIS_URL) ou defina SHEET_ID");
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}/${pathAndQuery}`, {
    method,
    headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Sheets API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

const colLetter = (n) => { let s = ""; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

/** Lê uma aba inteira. Retorna { header: string[], rows: any[][] } (rows sem o cabeçalho). */
export async function readTab(name, { fresh = false } = {}) {
  const hit = cache.get(name);
  if (!fresh && hit && Date.now() - hit.t < (TTL[name] ?? TTL.default)) return hit.v;
  let header, rows;
  if (MEMORY) {
    const values = mem()[name] ?? [];
    header = values[0] ?? []; rows = values.slice(1);
  } else if (USE_REDIS) {
    await ensureSeeded(name);
    const r = await redis();
    const [h, raw] = await Promise.all([r.get(HDR(name)), r.lRange(ROWS(name), 0, -1)]);
    header = h ? JSON.parse(h) : [];
    rows = raw.map((x) => JSON.parse(x));
  } else {
    const r = await api(`values/${encodeURIComponent(name)}?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`);
    const values = r.values ?? [];
    header = values[0] ?? []; rows = values.slice(1);
  }
  const v = { header: header.map(String), rows };
  cache.set(name, { t: Date.now(), v });
  return v;
}

export function invalidate(name) { cache.delete(name); }

export async function appendRow(name, row) {
  if (MEMORY) mem()[name].push(row);
  else if (USE_REDIS) { await ensureSeeded(name); await (await redis()).rPush(ROWS(name), JSON.stringify(row)); }
  else await api(`values/${encodeURIComponent(name)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: "POST", body: { values: [row] } });
  invalidate(name);
}

/** rowIndex: 0 = primeira linha de dados (linha 2 da planilha). */
export async function writeRow(name, rowIndex, row) {
  if (MEMORY) mem()[name][rowIndex + 1] = row;
  else if (USE_REDIS) { await ensureSeeded(name); await (await redis()).lSet(ROWS(name), rowIndex, JSON.stringify(row)); }
  else {
    const n = rowIndex + 2;
    await api(`values/${encodeURIComponent(`${name}!A${n}:${colLetter(row.length)}${n}`)}?valueInputOption=RAW`, { method: "PUT", body: { values: [row] } });
  }
  invalidate(name);
}

export const toObj = (header, row) => Object.fromEntries(header.map((h, i) => [h, row[i] ?? ""]));
export const toRow = (header, obj) => header.map((h) => obj[h] ?? "");
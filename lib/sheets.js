// Camada de armazenamento. Sem banco: Google Sheets (produção) ou memória (teste local).
import fs from "node:fs";
import path from "node:path";
import { JWT } from "google-auth-library";
import { hashPin } from "./auth-crypto.js";

// Memória se pedido explicitamente OU se não houver SHEET_ID (ex.: demo na Vercel sem planilha).
const MEMORY = process.env.DATA_BACKEND === "memory" || !process.env.SHEET_ID;
const TTL = { Reservas: 8_000, default: 60_000 };
const cache = globalThis.__llCache ?? (globalThis.__llCache = new Map());

// ---------- backend em memória (demo/teste) ----------
function mem() {
  if (!globalThis.__llMem) {
    const seed = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "seed.json"), "utf8"));
    const demoHash = hashPin("passeios2026");
    for (const r of seed.Vendedores.slice(1)) r[2] = demoHash; // todos com a senha demo1234
    globalThis.__llMem = seed;
  }
  return globalThis.__llMem;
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
  if (!id) throw new Error("SHEET_ID não configurado");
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
  let values;
  if (MEMORY) values = mem()[name] ?? [];
  else {
    const r = await api(`values/${encodeURIComponent(name)}?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`);
    values = r.values ?? [];
  }
  const v = { header: (values[0] ?? []).map(String), rows: values.slice(1) };
  cache.set(name, { t: Date.now(), v });
  return v;
}

export function invalidate(name) { cache.delete(name); }

export async function appendRow(name, row) {
  if (MEMORY) mem()[name].push(row);
  else await api(`values/${encodeURIComponent(name)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: "POST", body: { values: [row] } });
  invalidate(name);
}

/** rowIndex: 0 = primeira linha de dados (linha 2 da planilha). */
export async function writeRow(name, rowIndex, row) {
  if (MEMORY) mem()[name][rowIndex + 1] = row;
  else {
    const n = rowIndex + 2;
    await api(`values/${encodeURIComponent(`${name}!A${n}:${colLetter(row.length)}${n}`)}?valueInputOption=RAW`, { method: "PUT", body: { values: [row] } });
  }
  invalidate(name);
}

export const toObj = (header, row) => Object.fromEntries(header.map((h, i) => [h, row[i] ?? ""]));
export const toRow = (header, obj) => header.map((h) => obj[h] ?? "");
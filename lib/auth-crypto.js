// Funções puras de senha e assinatura de sessão (sem dependências do Next).
import crypto from "node:crypto";

export function hashPin(pin) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(String(pin), salt, 32);
  return `scrypt$${salt.toString("base64url")}$${h.toString("base64url")}`;
}

export function verifyPin(pin, stored) {
  try {
    const [alg, s, h] = String(stored).split("$");
    if (alg !== "scrypt") return false;
    const expected = Buffer.from(h, "base64url");
    const got = crypto.scryptSync(String(pin), Buffer.from(s, "base64url"), expected.length);
    return crypto.timingSafeEqual(got, expected);
  } catch { return false; }
}

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 24) throw new Error("SESSION_SECRET ausente ou curto (mínimo 24 caracteres)");
  return s;
}
const mac = (data) => crypto.createHmac("sha256", secret()).update(data).digest("base64url");

export function signSession(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${mac(body)}`;
}

export function readSessionToken(token) {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const a = Buffer.from(sig), b = Buffer.from(mac(body));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}

export const newId = () => crypto.randomBytes(16).toString("base64url"); // 22 caracteres, imprevisível

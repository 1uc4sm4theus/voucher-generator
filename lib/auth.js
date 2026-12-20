import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_DAYS, TAB } from "./config.js";
import { readTab, toObj } from "./sheets.js";
import { readSessionToken, signSession, verifyPin } from "./auth-crypto.js";

const sim = (v) => String(v).trim().toLowerCase() === "sim";

export async function listVendedores() {
  const { header, rows } = await readTab(TAB.vendedores);
  return rows.map((r) => toObj(header, r)).filter((v) => v.Nome && sim(v.Ativo));
}

/** Confere nome+PIN. Retorna a sessão ou null. */
export async function login(nome, pin) {
  const v = (await listVendedores()).find((x) => x.Nome === nome);
  if (!v || !v.PIN_Hash || !verifyPin(pin, v.PIN_Hash)) {
    await new Promise((r) => setTimeout(r, 700)); // freia tentativas em série
    return null;
  }
  return { nome: v.Nome, perfil: String(v.Perfil).toLowerCase() === "admin" ? "admin" : "vendedor" };
}

export async function startSession(s) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  (await cookies()).set(SESSION_COOKIE, signSession({ ...s, exp }), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400,
  });
}

export async function endSession() { (await cookies()).delete(SESSION_COOKIE); }

/** Sessão válida E vendedor ainda ativo na planilha (desativar = acesso cortado). */
export async function getSession() {
  const p = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!p) return null;
  const v = (await listVendedores()).find((x) => x.Nome === p.nome);
  if (!v) return null;
  return { nome: v.Nome, perfil: String(v.Perfil).toLowerCase() === "admin" ? "admin" : "vendedor" };
}

export async function requireSession() {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}

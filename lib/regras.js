import { TAB } from "./config.js";
import { readTab } from "./sheets.js";

export async function parametros() {
  const { rows } = await readTab(TAB.parametros);
  return Object.fromEntries(rows.filter((r) => r[0]).map((r) => [String(r[0]), r[1]]));
}

/** Regras do voucher: bloco "Geral" + bloco do Tipo, com {chaves} trocadas pelos Parametros. */
export async function regrasDoTipo(tipo) {
  const [tipos, regras, params] = await Promise.all([readTab(TAB.tipos), readTab(TAB.regras), parametros()]);
  const bloco = tipos.rows.find((r) => r[0] === tipo)?.[2];
  const sub = (t) => String(t).replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
  const sel = regras.rows.filter((r) => r[3] && (r[0] === "Geral" || r[0] === bloco));
  const ord = (r) => (r[0] === "Geral" ? 0 : 1) * 1000 + Number(r[2] || 0);
  return sel.sort((a, b) => ord(a) - ord(b)).map((r) => sub(r[3]));
}

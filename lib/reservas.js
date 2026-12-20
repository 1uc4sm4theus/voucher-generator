import { COLS, TAB, METODOS, MAX_VALOR } from "./config.js";
import { appendRow, readTab, toObj, toRow, writeRow } from "./sheets.js";
import { newId } from "./auth-crypto.js";
import { agoraLocal, dataCelula, foneValido, horaCelula, normalizaFone, num } from "./format.js";

const clean = (s, max = 200) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);

/** Planilha -> objeto limpo (tolera edição manual: datas/horas como número, texto com vírgula etc.). */
function normaliza(o) {
  return {
    ...o,
    Data_Registro: String(o.Data_Registro ?? ""),
    Data_Passeio: dataCelula(o.Data_Passeio),
    Horario_Saida: horaCelula(o.Horario_Saida),
    Whatsapp: String(o.Whatsapp ?? "").replace(/\D/g, ""),
    Qtd_Pessoas: Math.round(num(o.Qtd_Pessoas)),
    Valor_Passeio: num(o.Valor_Passeio),
    Valor_Recebido: num(o.Valor_Recebido),
    Valor_Pendente: num(o.Valor_Pendente),
    Quarto: String(o.Quarto ?? ""),
    Status_Reserva: o.Status_Reserva || "Ativa",
  };
}

export function financeiro(tipo, valor, recebido) {
  const pendente = Math.max(Math.round((valor - recebido) * 100) / 100, 0);
  let status = "Pendente";
  if (tipo === "Cortesia") status = "Grátis";
  else if (recebido >= valor && valor > 0) status = "Pago";
  else if (recebido > 0) status = "Parcial";
  return { pendente: tipo === "Cortesia" ? 0 : pendente, status };
}

export const podeVer = (s, r) => s.perfil === "admin" || r.Vendedor === s.nome;

async function lerTudo(fresh = false) {
  const { header, rows } = await readTab(TAB.reservas, { fresh });
  return { header, list: rows.map((r, i) => ({ i, obj: toObj(header, r) })).filter((x) => x.obj.ROW_ID) };
}

export async function listaReservas(s, { q = "", status = "", de = "", ate = "", vendedor = "" } = {}) {
  const { list } = await lerTudo();
  const termo = q.trim().toLowerCase();
  const out = list.map((x) => normaliza(x.obj)).filter((r) => {
    if (!podeVer(s, r)) return false;
    if (vendedor && r.Vendedor !== vendedor) return false;
    if (status === "cancelada" && r.Status_Reserva === "Ativa") return false;
    if (status && status !== "cancelada" && (r.Status_Reserva !== "Ativa" || r.Status_Pagamento !== status)) return false;
    if (de && r.Data_Passeio < de) return false;
    if (ate && r.Data_Passeio > ate) return false;
    if (termo && !`${r.Turista} ${r.Codigo_Voucher} ${r.Hotel} ${r.Passeio} ${r.Whatsapp}`.toLowerCase().includes(termo)) return false;
    return true;
  });
  out.sort((a, b) => String(b.Data_Registro).localeCompare(String(a.Data_Registro)));
  return { total: out.length, itens: out.slice(0, 200) };
}

/** Busca por ROW_ID sem checar permissão (uso: página pública do voucher). */
export async function reservaPorId(id) {
  const { list } = await lerTudo();
  const x = list.find((x) => x.obj.ROW_ID === id);
  return x ? normaliza(x.obj) : null;
}

async function proximoCodigo() {
  const { list } = await lerTudo(true);
  let max = 0;
  for (const x of list) { const m = /^LL-(\d+)$/.exec(String(x.obj.Codigo_Voucher)); if (m) max = Math.max(max, +m[1]); }
  return `LL-${String(max + 1).padStart(6, "0")}`;
}

async function listas() {
  const [t, p] = await Promise.all([readTab(TAB.tipos), readTab(TAB.passeios)]);
  return {
    tipos: t.rows.map((r) => String(r[0])).filter(Boolean),
    passeios: p.rows.filter((r) => String(r[6] ?? "Sim").toLowerCase() !== "não").map((r) => String(r[0])).filter(Boolean),
  };
}

export async function criaReserva(s, inp) {
  const L = await listas();
  const e = {};
  const turista = clean(inp.Turista, 120); if (!turista) e.Turista = "Informe o nome";
  const fone = normalizaFone(inp.Whatsapp); if (!foneValido(fone)) e.Whatsapp = "WhatsApp inválido (com DDD)";
  if (!L.tipos.includes(inp.Tipo)) e.Tipo = "Escolha o tipo";
  if (!L.passeios.includes(inp.Passeio)) e.Passeio = "Escolha o passeio";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inp.Data_Passeio ?? "")) e.Data_Passeio = "Data inválida";
  if (!/^\d{2}:\d{2}$/.test(inp.Horario_Saida ?? "")) e.Horario_Saida = "Horário inválido";
  const qtd = Math.round(num(inp.Qtd_Pessoas)); if (qtd < 1 || qtd > 60) e.Qtd_Pessoas = "1 a 60 pessoas";
  const valor = num(inp.Valor_Passeio); const recebido = num(inp.Valor_Recebido);
  const cortesia = inp.Tipo === "Cortesia";
  if (valor < 0 || valor > MAX_VALOR || (!cortesia && valor === 0)) e.Valor_Passeio = `Valor entre 0,01 e ${MAX_VALOR}`;
  if (recebido < 0 || recebido > MAX_VALOR) e.Valor_Recebido = "Valor inválido";
  const metodo = recebido > 0 || cortesia ? (cortesia ? "Cortesia" : inp.Metodo_Pagamento) : (inp.Metodo_Pagamento || "");
  if (metodo && !METODOS.includes(metodo)) e.Metodo_Pagamento = "Método inválido";
  if (recebido > 0 && !metodo) e.Metodo_Pagamento = "Informe o método";
  if (Object.keys(e).length) return { erros: e };

  const f = financeiro(inp.Tipo, valor, recebido);
  const obj = {
    ROW_ID: newId(), Codigo_Voucher: await proximoCodigo(), Data_Registro: agoraLocal(), Vendedor: s.nome,
    Turista: turista, Whatsapp: fone, Tipo: inp.Tipo, Passeio: inp.Passeio, Passeio_Detalhe: clean(inp.Passeio_Detalhe),
    Data_Passeio: inp.Data_Passeio, Horario_Saida: inp.Horario_Saida, Hotel: clean(inp.Hotel, 80), Quarto: clean(inp.Quarto, 20),
    Qtd_Pessoas: qtd, Valor_Passeio: cortesia ? 0 : valor, Metodo_Pagamento: metodo, Valor_Recebido: recebido,
    Valor_Pendente: f.pendente, Status_Pagamento: f.status, Status_Reserva: "Ativa", Motivo_Cancelamento: "",
    Obs: clean(inp.Obs, 500),
    Comprovante_1: urlOk(inp.Comprovantes?.[0]), Comprovante_2: urlOk(inp.Comprovantes?.[1]), Comprovante_3: urlOk(inp.Comprovantes?.[2]),
    Voucher_Enviado_Em: "",
  };
  await appendRow(TAB.reservas, COLS.map((c) => obj[c] ?? ""));
  return { reserva: obj };
}

const urlOk = (u) => (typeof u === "string" && /^https:\/\//.test(u) ? u.slice(0, 500) : "");

/** Ações: pagamento | cancelar | enviado */
export async function atualizaReserva(s, id, acao, p = {}) {
  const { header, list } = await lerTudo(true);
  const x = list.find((x) => x.obj.ROW_ID === id);
  if (!x || !podeVer(s, normaliza(x.obj))) return { status: 404, erro: "Reserva não encontrada" };
  const r = normaliza(x.obj);
  const o = { ...x.obj };

  if (acao === "enviado") {
    o.Voucher_Enviado_Em = agoraLocal();
  } else if (acao === "pagamento") {
    if (r.Status_Reserva !== "Ativa") return { status: 400, erro: "Reserva cancelada" };
    const v = num(p.valor);
    if (!(v > 0) || v > MAX_VALOR) return { status: 400, erro: "Valor inválido" };
    if (!METODOS.includes(p.metodo)) return { status: 400, erro: "Método inválido" };
    const rec = Math.round((r.Valor_Recebido + v) * 100) / 100;
    const f = financeiro(r.Tipo, r.Valor_Passeio, rec);
    Object.assign(o, { Valor_Recebido: rec, Valor_Pendente: f.pendente, Status_Pagamento: f.status, Metodo_Pagamento: p.metodo });
    const livre = ["Comprovante_1", "Comprovante_2", "Comprovante_3"].find((c) => !o[c]);
    if (livre && urlOk(p.comprovante)) o[livre] = p.comprovante;
    o.Obs = [o.Obs, `Pagamento de R$ ${v.toFixed(2)} (${p.metodo}) por ${s.nome} em ${agoraLocal().slice(0, 10)}`].filter(Boolean).join(" | ").slice(0, 1000);
  } else if (acao === "cancelar") {
    const motivos = (await readTab(TAB.motivos)).rows.map((m) => String(m[0]));
    if (!motivos.includes(p.motivo)) return { status: 400, erro: "Escolha o motivo do cancelamento" };
    o.Status_Reserva = p.motivo === "Não compareceu" ? "Não compareceu" : "Cancelada";
    o.Motivo_Cancelamento = p.motivo;
    if (p.devolvido && r.Valor_Recebido > 0) o.Status_Pagamento = "Devolução";
    o.Obs = [o.Obs, `Cancelada por ${s.nome} em ${agoraLocal().slice(0, 10)}`].filter(Boolean).join(" | ").slice(0, 1000);
  } else return { status: 400, erro: "Ação desconhecida" };

  await writeRow(TAB.reservas, x.i, toRow(header, o));
  return { reserva: normaliza(o) };
}

export const brl = (n) => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function dataBR(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || "");
}

export function dataHoraBR(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(iso));
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : dataBR(iso);
}

// Agora em Fortaleza/Natal (UTC-3), no formato "yyyy-mm-dd hh:mm:ss".
export function agoraLocal() {
  const p = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "medium" }).format(new Date());
  return p; // sv-SE => 2026-12-20 10:30:00
}
export const hojeLocal = () => agoraLocal().slice(0, 10);

// Telefone -> só dígitos com DDI. 10/11 dígitos viram 55+número (Brasil).
export function normalizaFone(v) {
  let d = String(v ?? "").replace(/\D/g, "");
  d = d.replace(/^00/, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d;
}
export const foneValido = (d) => /^\d{11,15}$/.test(d);

const serialToDate = (n) => new Date(Date.UTC(1899, 11, 30) + Math.round(n * 864e5));
export function dataCelula(v) {
  if (typeof v === "number") return serialToDate(v).toISOString().slice(0, 10);
  return String(v ?? "").slice(0, 10);
}
export function horaCelula(v) {
  if (typeof v === "number") { const m = Math.round((v % 1) * 1440); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }
  const m = /^(\d{1,2}):(\d{2})/.exec(String(v ?? "")); return m ? `${m[1].padStart(2, "0")}:${m[2]}` : String(v ?? "");
}
export const num = (v) => {
  if (typeof v === "number") return v;
  const s = String(v ?? "").trim();
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
  return Number.isFinite(n) ? n : 0;
};

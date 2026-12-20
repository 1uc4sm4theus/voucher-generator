"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { enviaComprovante } from "@/lib/upload-client";

const METODOS = ["Pix", "Cartão de Crédito", "Cartão de Débito", "Dinheiro", "Boleto"];
const brl = (n) => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Fora do componente principal: se fosse declarado dentro, o React recriaria os campos a cada tecla e o foco se perderia.
function F({ k, label, erros, children }) {
  return (<div><label htmlFor={k}>{label}</label>{children}{erros[k] && <div className="err">{erros[k]}</div>}</div>);
}

export default function NovaForm({ tipos, passeios, hoteis, hoje, upload }) {
  const router = useRouter();
  const [v, setV] = useState({ Tipo: "Compartilhado", Passeio: "", Passeio_Detalhe: "", Turista: "", Whatsapp: "", Data_Passeio: hoje, Horario_Saida: "08:00", Hotel: "Esmeralda", Quarto: "", Qtd_Pessoas: 2, Valor_Passeio: "", Metodo_Pagamento: "Pix", Valor_Recebido: "", Obs: "" });
  const [arqs, setArqs] = useState([]); const [erros, setErros] = useState({}); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((o) => ({ ...o, [k]: e.target.value }));
  const cortesia = v.Tipo === "Cortesia";
  const valor = Number(String(v.Valor_Passeio).replace(",", ".")) || 0, rec = Number(String(v.Valor_Recebido).replace(",", ".")) || 0;
  const pend = cortesia ? 0 : Math.max(valor - rec, 0);

  async function enviar(e) {
    e.preventDefault(); setBusy(true); setMsg(""); setErros({});
    try {
      const Comprovantes = [];
      for (const f of arqs.slice(0, 3)) Comprovantes.push(await enviaComprovante(f));
      const r = await fetch("/api/reservas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, Comprovantes }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 201) { router.push(`/reserva/${j.id}`); return; }
      if (r.status === 422) { setErros(j.erros); setMsg("Confira os campos destacados."); } else setMsg(j.erro || "Erro ao salvar");
    } catch (err) { setMsg(err.message || "Erro ao salvar"); }
    setBusy(false);
  }

  return (
    <form onSubmit={enviar}>
      <div className="card"><h2>Turista</h2>
        <div className="grid c2">
          <F erros={erros} k="Turista" label="Nome"><input id="Turista" value={v.Turista} onChange={set("Turista")} autoComplete="off" required /></F>
          <F erros={erros} k="Whatsapp" label="WhatsApp (com DDD)"><input id="Whatsapp" type="tel" inputMode="tel" placeholder="84 99999-0000" value={v.Whatsapp} onChange={set("Whatsapp")} required /></F>
        </div></div>
      <div className="card"><h2>Passeio</h2>
        <div className="grid c2">
          <F erros={erros} k="Tipo" label="Tipo"><select id="Tipo" value={v.Tipo} onChange={set("Tipo")}>{tipos.map((t) => <option key={t}>{t}</option>)}</select></F>
          <F erros={erros} k="Passeio" label="Passeio"><select id="Passeio" value={v.Passeio} onChange={set("Passeio")} required><option value="">Escolha</option>{passeios.map((p) => <option key={p}>{p}</option>)}</select></F>
          {v.Passeio.startsWith("Outro") && <F erros={erros} k="Passeio_Detalhe" label="Qual passeio?"><input id="Passeio_Detalhe" value={v.Passeio_Detalhe} onChange={set("Passeio_Detalhe")} required /></F>}
          <F erros={erros} k="Data_Passeio" label="Data"><input id="Data_Passeio" type="date" value={v.Data_Passeio} onChange={set("Data_Passeio")} required /></F>
          <F erros={erros} k="Horario_Saida" label="Horário de saída"><input id="Horario_Saida" type="time" value={v.Horario_Saida} onChange={set("Horario_Saida")} required /></F>
          <F erros={erros} k="Hotel" label="Hotel"><input id="Hotel" list="hoteis" value={v.Hotel} onChange={set("Hotel")} /><datalist id="hoteis">{hoteis.map((h) => <option key={h} value={h} />)}</datalist></F>
          <F erros={erros} k="Quarto" label="Quarto"><input id="Quarto" value={v.Quarto} onChange={set("Quarto")} inputMode="text" /></F>
          <F erros={erros} k="Qtd_Pessoas" label="Pessoas"><input id="Qtd_Pessoas" type="number" min="1" max="60" inputMode="numeric" value={v.Qtd_Pessoas} onChange={set("Qtd_Pessoas")} required /></F>
        </div></div>
      <div className="card"><h2>Pagamento</h2>
        {cortesia ? <p className="muted">Cortesia: sem cobrança.</p> : (
          <div className="grid c3">
            <F erros={erros} k="Valor_Passeio" label="Valor total (R$)"><input id="Valor_Passeio" inputMode="decimal" placeholder="0,00" value={v.Valor_Passeio} onChange={set("Valor_Passeio")} required /></F>
            <F erros={erros} k="Valor_Recebido" label="Valor recebido (R$)"><input id="Valor_Recebido" inputMode="decimal" placeholder="0,00" value={v.Valor_Recebido} onChange={set("Valor_Recebido")} /></F>
            <F erros={erros} k="Metodo_Pagamento" label="Método"><select id="Metodo_Pagamento" value={v.Metodo_Pagamento} onChange={set("Metodo_Pagamento")}>{METODOS.map((m) => <option key={m}>{m}</option>)}</select></F>
          </div>)}
        {!cortesia && <p style={{ margin: "12px 0 0" }}>Pendente: <b style={{ color: pend ? "var(--red)" : "var(--ok)" }}>{brl(pend)}</b></p>}
        {upload && !cortesia && (<div style={{ marginTop: 12 }}><label htmlFor="comp">Comprovantes (até 3)</label>
          <input id="comp" type="file" accept="image/*,application/pdf" multiple onChange={(e) => setArqs([...e.target.files].slice(0, 3))} /></div>)}
      </div>
      <div className="card"><F erros={erros} k="Obs" label="Observações (aparecem no voucher)"><textarea id="Obs" value={v.Obs} onChange={set("Obs")} maxLength={500} /></F></div>
      <div className="sticky">
        {msg && <div className="err" role="alert" style={{ marginBottom: 8 }}>{msg}</div>}
        <button className="btn block" disabled={busy}>{busy ? "Salvando…" : "Salvar e gerar voucher"}</button>
      </div>
    </form>
  );
}

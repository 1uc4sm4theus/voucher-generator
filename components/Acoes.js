"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { enviaComprovante } from "@/lib/upload-client";

const METODOS = ["Pix", "Cartão de Crédito", "Cartão de Débito", "Dinheiro", "Boleto"];

export default function Acoes({ id, waHref, ativa, pendente, motivos, upload, enviado }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const [pag, setPag] = useState({ valor: pendente ? String(pendente).replace(".", ",") : "", metodo: "Pix" }); const [arq, setArq] = useState(null);
  const [can, setCan] = useState({ motivo: "", devolvido: false });

  async function patch(body) {
    setBusy(true); setMsg("");
    const r = await fetch(`/api/reservas/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setMsg(j.erro || "Erro"); return false; }
    router.refresh(); return true;
  }
  async function pagar(e) {
    e.preventDefault();
    let comprovante = ""; try { if (arq) comprovante = await enviaComprovante(arq); } catch (err) { setMsg(err.message); return; }
    if (await patch({ acao: "pagamento", valor: pag.valor, metodo: pag.metodo, comprovante })) setAberto("");
  }
  async function cancelar(e) { e.preventDefault(); if (confirm("Cancelar esta reserva?") && (await patch({ acao: "cancelar", ...can }))) setAberto(""); }

  return (
    <div>
      <div className="row">
        <a className="btn wa" href={waHref} target="_blank" rel="noopener noreferrer" onClick={() => fetch(`/api/reservas/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "enviado" }) }).then(() => router.refresh())}>
          {enviado ? "Reenviar no WhatsApp" : "Enviar no WhatsApp"}</a>
        <a className="btn sec" href={`/v/${id}/pdf`} target="_blank" rel="noopener noreferrer">Abrir PDF</a>
      </div>
      {ativa && (
        <div style={{ marginTop: 10 }}>
          {pendente > 0 && (
            <details open={aberto === "pag"} onToggle={(e) => setAberto(e.target.open ? "pag" : "")}>
              <summary>Registrar pagamento</summary>
              <form onSubmit={pagar} className="grid c3" style={{ paddingBottom: 8 }}>
                <div><label>Valor (R$)</label><input inputMode="decimal" value={pag.valor} onChange={(e) => setPag({ ...pag, valor: e.target.value })} required /></div>
                <div><label>Método</label><select value={pag.metodo} onChange={(e) => setPag({ ...pag, metodo: e.target.value })}>{METODOS.map((m) => <option key={m}>{m}</option>)}</select></div>
                {upload && <div><label>Comprovante</label><input type="file" accept="image/*,application/pdf" onChange={(e) => setArq(e.target.files[0] ?? null)} /></div>}
                <div style={{ gridColumn: "1/-1" }}><button className="btn block" disabled={busy}>Salvar pagamento</button></div>
              </form>
            </details>)}
          <details open={aberto === "can"} onToggle={(e) => setAberto(e.target.open ? "can" : "")}>
            <summary style={{ color: "var(--red)" }}>Cancelar reserva</summary>
            <form onSubmit={cancelar} className="grid" style={{ paddingBottom: 8 }}>
              <div><label>Motivo</label><select value={can.motivo} onChange={(e) => setCan({ ...can, motivo: e.target.value })} required><option value="">Escolha</option>{motivos.map((m) => <option key={m}>{m}</option>)}</select></div>
              <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" style={{ width: 20, minHeight: 20 }} checked={can.devolvido} onChange={(e) => setCan({ ...can, devolvido: e.target.checked })} /> Valor já foi devolvido ao cliente</label>
              <button className="btn danger" disabled={busy}>Confirmar cancelamento</button>
            </form>
          </details>
        </div>)}
      {msg && <div className="err" role="alert">{msg}</div>}
    </div>
  );
}

"use client";
import { useState } from "react";

export default function LoginForm({ nomes }) {
  const [nome, setNome] = useState(""); const [pin, setPin] = useState(""); const [erro, setErro] = useState(""); const [busy, setBusy] = useState(false);
  async function enviar(e) {
    e.preventDefault(); setBusy(true); setErro("");
    const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nome, pin }) });
    if (r.ok) { location.href = "/"; return; }
    setErro((await r.json().catch(() => ({}))).erro || "Erro ao entrar"); setBusy(false);
  }
  return (
    <form className="card" onSubmit={enviar}>
      <div style={{ marginBottom: 12 }}>
        <label htmlFor="n">Quem é você?</label>
        <select id="n" value={nome} onChange={(e) => setNome(e.target.value)} required>
          <option value="">Escolha seu nome</option>
          {nomes.map((n) => <option key={n}>{n}</option>)}
        </select>
      </div>
      <div style={{ marginBottom: 12 }}>
        <label htmlFor="p">Senha</label>
        <input id="p" type="password" inputMode="text" autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value)} required />
      </div>
      {erro && <div className="err" role="alert" style={{ marginBottom: 10 }}>{erro}</div>}
      <button className="btn block" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}

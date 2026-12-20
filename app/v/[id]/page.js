import { notFound } from "next/navigation";
import { reservaPorId } from "@/lib/reservas";
import { parametros, regrasDoTipo } from "@/lib/regras";
import { brl, dataBR } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Voucher", robots: { index: false, follow: false } };

// Página pública: o ROW_ID aleatório é o "token". Não mostra vendedor, comprovantes nem observações internas.
export default async function Voucher({ params }) {
  const { id } = await params;
  if (!/^[\w-]{20,24}$/.test(id)) notFound();
  const r = await reservaPorId(id);
  if (!r) notFound();
  const [regras, p] = await Promise.all([regrasDoTipo(r.Tipo), parametros()]);
  const ativa = r.Status_Reserva === "Ativa";
  const mostrar = String(p.mostrar_pendente_no_voucher ?? "Sim").toLowerCase() === "sim";
  return (
    <>
      <div className="vhead"><div className="in"><small>{p.nome_empresa || "LavaiLavem Turismo"} · Voucher {r.Codigo_Voucher}</small><h1>{r.Passeio}</h1></div></div>
      <main className="wrap" style={{ maxWidth: 720 }}>
        {!ativa && <div className="banner">Reserva cancelada — este voucher não é mais válido.</div>}
        <div className="card">
          <dl className="kv" style={{ margin: 0 }}>
            <dt>Turista</dt><dd>{r.Turista}</dd>
            {r.Passeio_Detalhe && <><dt>Detalhe</dt><dd>{r.Passeio_Detalhe}</dd></>}
            <dt>Data</dt><dd>{dataBR(r.Data_Passeio)}</dd>
            <dt>Saída</dt><dd>{r.Horario_Saida}</dd>
            <dt>Hotel / quarto</dt><dd>{r.Hotel || "-"}{r.Quarto ? ` · ${r.Quarto}` : ""}</dd>
            <dt>Pessoas</dt><dd>{r.Qtd_Pessoas}</dd>
            <dt>Pagamento</dt><dd>{r.Tipo === "Cortesia" ? "Cortesia" : !mostrar ? "Reserva confirmada" : r.Valor_Pendente > 0 ? `Pagar no embarque: ${brl(r.Valor_Pendente)}` : "Quitado"}</dd>
          </dl>
        </div>
        <a className="btn block" href={`/v/${id}/pdf`}>Baixar voucher em PDF</a>
        <div className="card" style={{ marginTop: 14 }}>
          <h2>Regras e condições</h2>
          <ol className="rules">{regras.map((t, i) => <li key={i}>{t}</li>)}</ol>
        </div>
        <p className="muted small center">Dúvidas? WhatsApp {p.contato_whatsapp}</p>
      </main>
    </>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import Topbar from "@/components/Topbar";
import Acoes from "@/components/Acoes";
import { requireSession } from "@/lib/auth";
import { podeVer, reservaPorId } from "@/lib/reservas";
import { readTab } from "@/lib/sheets";
import { TAB } from "@/lib/config";
import { baseUrl, linkWhatsApp } from "@/lib/url";
import { brl, dataBR, dataHoraBR } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Reserva({ params }) {
  const s = await requireSession();
  const { id } = await params;
  const r = await reservaPorId(id);
  if (!r || !podeVer(s, r)) notFound();
  const link = `${await baseUrl()}/v/${id}`;
  const motivos = (await readTab(TAB.motivos)).rows.map((m) => String(m[0])).filter(Boolean);
  const ativa = r.Status_Reserva === "Ativa";
  const comps = [r.Comprovante_1, r.Comprovante_2, r.Comprovante_3].filter(Boolean);
  return (
    <>
      <Topbar s={s} />
      <main className="wrap">
        <p><Link href="/">← Reservas</Link></p>
        {!ativa && <div className="banner">{r.Status_Reserva}: {r.Motivo_Cancelamento}</div>}
        <h1>{r.Turista} <span className="muted small">{r.Codigo_Voucher}</span></h1>
        <div className="card">
          <Acoes id={id} waHref={linkWhatsApp(r, link)} ativa={ativa} pendente={r.Valor_Pendente} motivos={motivos} upload={!!process.env.BLOB_READ_WRITE_TOKEN} enviado={!!r.Voucher_Enviado_Em} />
          {r.Voucher_Enviado_Em && <p className="muted small" style={{ marginBottom: 0 }}>Último envio: {dataHoraBR(r.Voucher_Enviado_Em)}</p>}
        </div>
        <div className="card">
          <div className="money"><div><small>Valor</small><b>{brl(r.Valor_Passeio)}</b></div><div><small>Recebido</small><b>{brl(r.Valor_Recebido)}</b></div><div><small>Pendente</small><b style={{ color: r.Valor_Pendente ? "var(--red)" : "var(--ok)" }}>{brl(r.Valor_Pendente)}</b></div></div>
          <p className="small muted" style={{ marginBottom: 0 }}>{r.Status_Pagamento}{r.Metodo_Pagamento ? ` · ${r.Metodo_Pagamento}` : ""}</p>
        </div>
        <div className="card">
          <dl className="kv" style={{ margin: 0 }}>
            <dt>Passeio</dt><dd>{r.Passeio}{r.Passeio_Detalhe ? ` — ${r.Passeio_Detalhe}` : ""}</dd>
            <dt>Tipo</dt><dd>{r.Tipo}</dd>
            <dt>Data / saída</dt><dd>{dataBR(r.Data_Passeio)} às {r.Horario_Saida}</dd>
            <dt>Pessoas</dt><dd>{r.Qtd_Pessoas}</dd>
            <dt>Hotel / quarto</dt><dd>{r.Hotel || "-"}{r.Quarto ? ` · ${r.Quarto}` : ""}</dd>
            <dt>WhatsApp</dt><dd>+{r.Whatsapp}</dd>
            <dt>Vendedor</dt><dd>{r.Vendedor}</dd>
            <dt>Registrada em</dt><dd>{dataHoraBR(r.Data_Registro)}</dd>
            {r.Obs && <><dt>Obs</dt><dd>{r.Obs}</dd></>}
            {comps.length > 0 && <><dt>Comprovantes</dt><dd>{comps.map((c, i) => <a key={c} href={c} target="_blank" rel="noopener noreferrer" style={{ marginRight: 10 }}>#{i + 1}</a>)}</dd></>}
          </dl>
        </div>
        <p className="small muted">Link público do voucher: <a href={link}>{link}</a></p>
      </main>
    </>
  );
}

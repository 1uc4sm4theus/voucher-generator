import Link from "next/link";
import Topbar from "@/components/Topbar";
import { requireSession, listVendedores } from "@/lib/auth";
import { listaReservas } from "@/lib/reservas";
import { brl, dataBR } from "@/lib/format";

export const dynamic = "force-dynamic";

function Badge({ r }) {
  const t = r.Status_Reserva !== "Ativa" ? r.Status_Reserva : r.Status_Pagamento;
  return <span className={`badge b-${t}`}>{t}</span>;
}

export default async function Home({ searchParams }) {
  const s = await requireSession();
  const sp = await searchParams;
  const f = { q: sp.q ?? "", status: sp.status ?? "", de: sp.de ?? "", ate: sp.ate ?? "", vendedor: sp.vendedor ?? "" };
  const { total, itens } = await listaReservas(s, f);
  const vendedores = s.perfil === "admin" ? await listVendedores() : [];
  return (
    <>
      <Topbar s={s} />
      <main className="wrap">
        <div className="row" style={{ alignItems: "center", marginBottom: 8 }}>
          <h1 style={{ margin: 0, flex: "1 1 auto" }}>Reservas</h1>
          <Link href="/nova" className="btn" style={{ flex: "0 0 auto" }}>+ Nova reserva</Link>
        </div>
        <form className="card filters" method="get">
          <div className="full"><label htmlFor="q">Buscar</label><input id="q" name="q" defaultValue={f.q} placeholder="Turista, código, hotel, passeio, telefone" /></div>
          <div><label htmlFor="st">Situação</label>
            <select id="st" name="status" defaultValue={f.status}>
              <option value="">Todas</option><option>Pago</option><option>Parcial</option><option>Pendente</option><option>Grátis</option><option value="cancelada">Canceladas</option>
            </select></div>
          <div><label htmlFor="de">Passeio de</label><input id="de" type="date" name="de" defaultValue={f.de} /></div>
          <div><label htmlFor="ate">até</label><input id="ate" type="date" name="ate" defaultValue={f.ate} /></div>
          {s.perfil === "admin" && (
            <div><label htmlFor="v">Vendedor</label>
              <select id="v" name="vendedor" defaultValue={f.vendedor}><option value="">Todos</option>{vendedores.map((v) => <option key={v.Nome}>{v.Nome}</option>)}</select></div>
          )}
          <div style={{ alignSelf: "end" }}><button className="btn sec block">Filtrar</button></div>
        </form>
        <p className="muted small">{total} reserva(s){total > itens.length ? ` — mostrando as ${itens.length} mais recentes` : ""}</p>
        <div className="list">
          {itens.map((r) => (
            <Link key={r.ROW_ID} href={`/reserva/${r.ROW_ID}`} className="item">
              <div className="l1"><span className="t">{r.Turista}</span><Badge r={r} /></div>
              <div className="s">{r.Passeio} · {dataBR(r.Data_Passeio)} {r.Horario_Saida} · {r.Qtd_Pessoas} pax</div>
              <div className="s">{r.Codigo_Voucher} · {r.Hotel}{r.Valor_Pendente > 0 && r.Status_Reserva === "Ativa" ? ` · pendente ${brl(r.Valor_Pendente)}` : ""}{s.perfil === "admin" ? ` · ${r.Vendedor}` : ""}</div>
            </Link>
          ))}
          {!itens.length && <div className="card center muted">Nenhuma reserva encontrada.</div>}
        </div>
      </main>
    </>
  );
}

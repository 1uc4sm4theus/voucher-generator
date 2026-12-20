import Topbar from "@/components/Topbar";
import NovaForm from "@/components/NovaForm";
import { requireSession } from "@/lib/auth";
import { readTab } from "@/lib/sheets";
import { TAB } from "@/lib/config";
import { hojeLocal } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Nova() {
  const s = await requireSession();
  const [t, p, h] = await Promise.all([readTab(TAB.tipos), readTab(TAB.passeios), readTab(TAB.hoteis)]);
  const tipos = t.rows.map((r) => String(r[0])).filter(Boolean);
  const passeios = p.rows.filter((r) => String(r[6] ?? "Sim").toLowerCase() !== "não").map((r) => String(r[0])).filter(Boolean);
  const hoteis = h.rows.map((r) => String(r[0])).filter((x) => x && x !== "Outro");
  return (
    <>
      <Topbar s={s} />
      <main className="wrap">
        <h1>Nova reserva</h1>
        <NovaForm tipos={tipos} passeios={passeios} hoteis={hoteis} hoje={hojeLocal()} upload={!!process.env.BLOB_READ_WRITE_TOKEN} />
      </main>
    </>
  );
}

import { guard, json } from "@/lib/api";
import { atualizaReserva } from "@/lib/reservas";

export async function PATCH(req, { params }) {
  const g = await guard(req); if (g.res) return g.res;
  const { id } = await params;
  const { acao, ...dados } = (await req.json().catch(() => ({}))) ?? {};
  const r = await atualizaReserva(g.s, id, acao, dados);
  if (r.erro) return json({ erro: r.erro }, r.status ?? 400);
  return json({ ok: true });
}

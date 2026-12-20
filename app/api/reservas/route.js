import { guard, json } from "@/lib/api";
import { criaReserva } from "@/lib/reservas";

export async function POST(req) {
  const g = await guard(req); if (g.res) return g.res;
  const body = await req.json().catch(() => null);
  if (!body) return json({ erro: "Dados inválidos" }, 400);
  const r = await criaReserva(g.s, body);
  if (r.erros) return json({ erros: r.erros }, 422);
  return json({ id: r.reserva.ROW_ID, codigo: r.reserva.Codigo_Voucher }, 201);
}

import { reservaPorId } from "@/lib/reservas";
import { regrasDoTipo, parametros } from "@/lib/regras";
import { buildVoucherPdf } from "@/lib/voucher-pdf";
import { baseUrl } from "@/lib/url";

export const runtime = "nodejs";

// Público de propósito: o ROW_ID (22 caracteres aleatórios) é o "token" do link enviado ao turista.
export async function GET(_req, { params }) {
  const { id } = await params;
  if (!/^[\w-]{20,24}$/.test(id)) return new Response("Não encontrado", { status: 404 });
  const r = await reservaPorId(id);
  if (!r) return new Response("Não encontrado", { status: 404 });
  const [regras, p] = await Promise.all([regrasDoTipo(r.Tipo), parametros()]);
  const pdf = await buildVoucherPdf({ r, regras, params: p, publicUrl: `${await baseUrl()}/v/${id}` });
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Voucher-${r.Codigo_Voucher}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

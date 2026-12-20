import { headers } from "next/headers";

export async function baseUrl() {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return `${h.get("x-forwarded-proto") ?? "http"}://${host}`;
}

export function linkWhatsApp(r, link) {
  const nome = String(r.Turista).trim().split(/\s+/)[0];
  const msg = `Olá, ${nome}! Seu voucher da LavaiLavem Turismo está pronto (${r.Passeio}, ${r.Data_Passeio.split("-").reverse().join("/")}, saída ${r.Horario_Saida}). Acesse aqui: ${link}`;
  return `https://wa.me/${r.Whatsapp}?text=${encodeURIComponent(msg)}`;
}

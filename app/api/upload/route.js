import { put } from "@vercel/blob";
import { guard, json } from "@/lib/api";

const OK = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export async function POST(req) {
  const g = await guard(req); if (g.res) return g.res;
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ erro: "Upload não configurado" }, 501);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") return json({ erro: "Arquivo ausente" }, 400);
  if (!OK.includes(file.type)) return json({ erro: "Use imagem (jpg/png/webp) ou PDF" }, 415);
  if (file.size > 4 * 1024 * 1024) return json({ erro: "Arquivo acima de 4 MB" }, 413);
  const ext = file.type === "application/pdf" ? "pdf" : file.type.split("/")[1];
  const blob = await put(`comprovantes/${Date.now()}.${ext}`, file, { access: "public", addRandomSuffix: true });
  return json({ url: blob.url });
}

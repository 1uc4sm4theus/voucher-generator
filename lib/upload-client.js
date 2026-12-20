"use client";
// Reduz fotos (comprovantes) no navegador antes de enviar: o limite de corpo na Vercel é ~4,5 MB.
async function reduz(file, max = 1600) {
  if (!file.type.startsWith("image/")) return file;
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
  return new File([blob], "comprovante.jpg", { type: "image/jpeg" });
}

export async function enviaComprovante(file) {
  const f = await reduz(file);
  const fd = new FormData(); fd.append("file", f);
  const r = await fetch("/api/upload", { method: "POST", body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || "Falha no upload");
  return j.url;
}

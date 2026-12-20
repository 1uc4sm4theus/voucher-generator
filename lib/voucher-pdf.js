import fs from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { brl, dataBR, dataHoraBR } from "./format.js";

const BLUE = rgb(0.043, 0.29, 0.62), RED = rgb(0.84, 0.16, 0.22), INK = rgb(0.1, 0.12, 0.16), MUTED = rgb(0.4, 0.43, 0.5), LINE = rgb(0.86, 0.88, 0.92);
const W = 595, H = 842, M = 40;
const SUBS = { "→": ">", "⇄": "<>", "←": "<", "“": '"', "”": '"', "‘": "'", "’": "'", "…": "..." };

export async function buildVoucherPdf({ r, regras, publicUrl, params }) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Voucher ${r.Codigo_Voucher}`); doc.setAuthor(params.nome_empresa || "LavaiLavem Turismo");
  const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const safe = (t) => [...String(t ?? "")].map((c) => { c = SUBS[c] ?? c; try { f.encodeText(c); return c; } catch { return ""; } }).join("");
  const empresa = safe(params.nome_empresa || "LavaiLavem Turismo");
  const cancelada = r.Status_Reserva !== "Ativa";

  let page = doc.addPage([W, H]); let y = H;
  const logoPath = path.join(process.cwd(), "public", "logo.png");
  const logo = fs.existsSync(logoPath) ? await doc.embedPng(fs.readFileSync(logoPath)) : null;

  const text = (t, x, yy, { size = 10, font = f, color = INK } = {}) => page.drawText(safe(t), { x, y: yy, size, font, color });
  const wrap = (t, font, size, maxW) => {
    const out = []; let line = "";
    for (const w of safe(t).split(/\s+/)) {
      const test = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(test, size) > maxW && line) { out.push(line); line = w; } else line = test;
    }
    if (line) out.push(line); return out;
  };

  // Cabeçalho
  page.drawRectangle({ x: 0, y: H - 92, width: W, height: 92, color: BLUE });
  page.drawRectangle({ x: 0, y: H - 96, width: W, height: 4, color: RED });
  let tx = M;
  if (logo) { const h = 54, w = (logo.width / logo.height) * h; page.drawImage(logo, { x: M, y: H - 73, width: w, height: h }); tx = M + w + 12; }
  text(empresa, tx, H - 48, { size: 22, font: fb, color: rgb(1, 1, 1) });
  text("VOUCHER DE PASSEIO", tx, H - 68, { size: 10, font: f, color: rgb(0.85, 0.9, 1) });
  const cod = safe(r.Codigo_Voucher); const cw = fb.widthOfTextAtSize(cod, 18);
  text(cod, W - M - cw, H - 52, { size: 18, font: fb, color: rgb(1, 1, 1) });
  y = H - 96 - 28;

  // QR
  const qr = await doc.embedPng(await QRCode.toBuffer(publicUrl, { margin: 1, width: 300, errorCorrectionLevel: "M" }));
  const qrSize = 104, qrX = W - M - qrSize;
  page.drawImage(qr, { x: qrX, y: y - qrSize + 8, width: qrSize, height: qrSize });
  const cap = "Escaneie para validar"; text(cap, qrX + (qrSize - f.widthOfTextAtSize(cap, 7.5)) / 2, y - qrSize - 4, { size: 7.5, color: MUTED });

  // Campos
  const campo = (label, valor, x, yy, maxW) => {
    text(label.toUpperCase(), x, yy, { size: 7.5, font: fb, color: MUTED });
    wrap(valor || "-", fb, 12, maxW).slice(0, 2).forEach((l, i) => text(l, x, yy - 14 - i * 14, { size: 12, font: fb }));
  };
  const colW = (qrX - M - 20) / 2;
  const passeio = r.Passeio_Detalhe ? `${r.Passeio} - ${r.Passeio_Detalhe}` : r.Passeio;
  campo("Turista", r.Turista, M, y, colW * 2);
  campo("Passeio", passeio, M, y - 46, colW * 2);
  campo("Data", dataBR(r.Data_Passeio), M, y - 92, colW);
  campo("Horário de saída", r.Horario_Saida, M + colW + 10, y - 92, colW);
  campo("Hotel", r.Hotel, M, y - 138, colW);
  campo("Quarto", r.Quarto, M + colW + 10, y - 138, colW);
  y -= 186;
  campo("Pessoas", String(r.Qtd_Pessoas), M, y, colW);
  campo("Tipo", r.Tipo, M + colW + 10, y, colW);
  y -= 50;

  // Pagamento
  const mostrarPend = String(params.mostrar_pendente_no_voucher ?? "Sim").toLowerCase() === "sim";
  page.drawRectangle({ x: M, y: y - 52, width: W - 2 * M, height: 60, color: rgb(0.95, 0.97, 1), borderColor: LINE, borderWidth: 1 });
  const pagoTotal = r.Valor_Pendente <= 0;
  const bloco = (label, valor, x, cor = INK) => { text(label.toUpperCase(), x, y - 8, { size: 7.5, font: fb, color: MUTED }); text(valor, x, y - 32, { size: 14, font: fb, color: cor }); };
  if (cancelada) bloco("Situação", r.Status_Reserva.toUpperCase(), M + 14, RED);
  else if (r.Tipo === "Cortesia") bloco("Condição", "Cortesia", M + 14);
  else if (mostrarPend) {
    bloco("Valor do passeio", brl(r.Valor_Passeio), M + 14);
    bloco("Pago", brl(r.Valor_Recebido), M + 190);
    bloco(pagoTotal ? "Situação" : "Pagar no embarque", pagoTotal ? "QUITADO" : brl(r.Valor_Pendente), M + 340, pagoTotal ? rgb(0.1, 0.5, 0.25) : RED);
  } else bloco("Situação", "RESERVA CONFIRMADA", M + 14, rgb(0.1, 0.5, 0.25));
  y -= 78;

  // Obs mistura o que o vendedor digitou com registros internos (" | Pagamento de R$…", " | Cancelada por…"): só o primeiro vai ao cliente.
  const obsCliente = String(r.Obs || "").split(" | ").filter((s) => s && !/^(Pagamento de R\$|Cancelada por)/.test(s)).join(" | ");
  if (obsCliente) {
    text("OBSERVAÇÕES", M, y, { size: 7.5, font: fb, color: MUTED }); y -= 14;
    for (const l of wrap(obsCliente, f, 10, W - 2 * M).slice(0, 4)) { text(l, M, y, { size: 10 }); y -= 13; }
    y -= 10;
  }

  // Regras
  const nova = () => { page = doc.addPage([W, H]); y = H - M; };
  const need = (h) => { if (y - h < 60) nova(); };
  need(40);
  page.drawLine({ start: { x: M, y: y + 6 }, end: { x: W - M, y: y + 6 }, thickness: 1, color: LINE }); y -= 14;
  text("REGRAS E CONDIÇÕES", M, y, { size: 10, font: fb, color: BLUE }); y -= 18;
  regras.forEach((t, i) => {
    const lines = wrap(t, f, 8.5, W - 2 * M - 18); need(lines.length * 11.5 + 4);
    text(`${i + 1}.`, M, y, { size: 8.5, font: fb, color: BLUE });
    lines.forEach((l) => { text(l, M + 18, y, { size: 8.5 }); y -= 11.5; }); y -= 4;
  });

  // Rodapé + marca d'água em todas as páginas
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const rod = safe(`${empresa} | Atendimento WhatsApp ${params.contato_whatsapp ?? ""} | Emitido em ${dataHoraBR(new Date(Date.now() - 3 * 3600e3).toISOString())} | Pág. ${i + 1}/${pages.length}`);
    p.drawText(rod, { x: M, y: 28, size: 7.5, font: f, color: MUTED });
    if (cancelada) p.drawText("CANCELADO", { x: 90, y: 280, size: 96, font: fb, color: RED, opacity: 0.18, rotate: degrees(35) });
  });
  return Buffer.from(await doc.save());
}

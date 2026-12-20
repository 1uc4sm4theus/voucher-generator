import { json } from "@/lib/api";
import { login, startSession } from "@/lib/auth";

export async function POST(req) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && new URL(origin).host !== host) return json({ erro: "Origem inválida" }, 403);
  const { nome, pin } = await req.json().catch(() => ({}));
  const s = await login(String(nome ?? ""), String(pin ?? ""));
  if (!s) return json({ erro: "Nome ou senha incorretos" }, 401);
  await startSession(s);
  return json({ ok: true });
}

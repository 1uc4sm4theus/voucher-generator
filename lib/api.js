import { NextResponse } from "next/server";
import { getSession } from "./auth.js";

export const json = (data, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** Exige sessão e origem igual ao host (defesa extra contra CSRF). */
export async function guard(req) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && new URL(origin).host !== host) return { res: json({ erro: "Origem inválida" }, 403) };
  const s = await getSession();
  if (!s) return { res: json({ erro: "Sessão expirada. Entre de novo." }, 401) };
  return { s };
}

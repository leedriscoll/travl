import { NextRequest, NextResponse } from "next/server";
import { COOKIE, authToken } from "@/lib/server/auth";

const attempts = new Map<string, { n: number; at: number }>();

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const a = attempts.get(ip);
  if (a && a.n >= 10 && Date.now() - a.at < 15 * 60 * 1000) {
    return NextResponse.json({ error: "Too many tries. Wait 15 minutes." }, { status: 429 });
  }
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (!process.env.TRAVL_PASSWORD || password !== process.env.TRAVL_PASSWORD) {
    attempts.set(ip, { n: (a?.n ?? 0) + 1, at: Date.now() });
    return NextResponse.json({ error: "That password isn't right." }, { status: 401 });
  }
  attempts.delete(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await authToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

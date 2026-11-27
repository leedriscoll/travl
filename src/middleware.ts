import { NextRequest, NextResponse } from "next/server";
import { COOKIE, authToken, passwordSet } from "@/lib/server/auth";

export async function middleware(req: NextRequest) {
  if (!passwordSet()) return NextResponse.next(); // local dev with no password
  const ok = req.cookies.get(COOKIE)?.value === (await authToken());
  if (ok) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except the login page, its API, and static files.
  matcher: ["/((?!login|api/login|_next/|icon.svg|manifest.webmanifest|favicon).*)"],
};

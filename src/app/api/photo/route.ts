import { NextRequest, NextResponse } from "next/server";
import { photoNameFor, photoUrl } from "@/lib/server/places";

/**
 * Destination and place photos from Google Places.
 * /api/photo?name=places/…/photos/…  or  /api/photo?q=Vendée, France
 * Redirects to the image; 404 when there's no Places key or no photo (the app then draws a scene).
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const width = Math.min(1600, Math.max(200, Number(p.get("w")) || 1000));
  try {
    const q = (p.get("q") ?? "").trim().slice(0, 100);
    const name = p.get("name") ?? (q ? await photoNameFor(q) : null);
    const url = name ? await photoUrl(name, width) : null;
    if (!url) return new NextResponse(null, { status: 404 });
    return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "private, max-age=86400" } });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}

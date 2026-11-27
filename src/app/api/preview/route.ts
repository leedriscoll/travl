import { NextRequest, NextResponse } from "next/server";
import { lookup } from "dns/promises";
import { isIP } from "net";

/** Reads a stay's page for its title and main picture, so a pasted link fills in the card. */

function privateAddress(ip: string) {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return privateAddress(v.slice(7));
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

async function safeUrl(raw: string): Promise<URL | null> {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(u.protocol) || (u.port && !["80", "443"].includes(u.port))) return null;
  try {
    const addrs = await lookup(u.hostname, { all: true });
    if (!addrs.length || addrs.some((a) => privateAddress(a.address))) return null;
  } catch {
    return null;
  }
  return u;
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();

function meta(html: string, prop: string) {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  return tag ? decode(tag.match(/content=["']([^"']*)["']/i)?.[1] ?? "") : "";
}

export async function GET(req: NextRequest) {
  let url = await safeUrl(req.nextUrl.searchParams.get("url") ?? "");
  if (!url) return NextResponse.json({ error: "That link can't be read." }, { status: 400 });
  try {
    let res: Response | null = null;
    for (let hop = 0; hop < 4 && url; hop++) {
      res = await fetch(url, {
        redirect: "manual",
        headers: { "User-Agent": "Mozilla/5.0 (compatible; TravlPreview/1.0)", Accept: "text/html" },
        signal: AbortSignal.timeout(6000),
      });
      const next = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (!next) break;
      url = await safeUrl(new URL(next, url).toString());
    }
    if (!res || !url || !res.ok) return NextResponse.json({ title: "", image: "" });
    const html = (await res.text()).slice(0, 400_000);
    const title = meta(html, "og:title") || decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "");
    let image = meta(html, "og:image") || meta(html, "twitter:image");
    if (image) image = new URL(image, url).toString();
    if (image && !image.startsWith("https://")) image = "";
    return NextResponse.json({ title: title.slice(0, 120), image });
  } catch {
    return NextResponse.json({ title: "", image: "" });
  }
}

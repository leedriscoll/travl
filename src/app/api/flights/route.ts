import { NextRequest, NextResponse } from "next/server";
import { searchFlights } from "@/lib/server/flights";

const IATA = /^[A-Z]{3}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const from = (p.get("from") ?? "").toUpperCase();
  const to = (p.get("to") ?? "").toUpperCase();
  const depart = p.get("depart") ?? "";
  const ret = p.get("return") || undefined;
  const adults = Math.min(9, Math.max(1, Number(p.get("adults") ?? 2)));
  const currency = (p.get("currency") ?? "GBP").toUpperCase();
  if (!IATA.test(from) || !IATA.test(to) || !DATE.test(depart) || (ret && !DATE.test(ret))) {
    return NextResponse.json({ error: "Use 3-letter airport codes and yyyy-mm-dd dates." }, { status: 400 });
  }
  try {
    return NextResponse.json(await searchFlights({ from, to, depart, ret, adults, currency }));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { searchFlights } from "@/lib/server/flights";
import { addDays } from "@/lib/dates";
import type { FlexDay, FlexResponse } from "@/lib/types";

const IATA = /^[A-Z]{3}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Shift the whole trip a few days either way (same trip length) and return
 * the cheapest fare for each departure date. Costs 2*spread+1 searches.
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const from = (p.get("from") ?? "").toUpperCase();
  const to = (p.get("to") ?? "").toUpperCase();
  const depart = p.get("depart") ?? "";
  const ret = p.get("return") || undefined;
  const adults = Math.min(9, Math.max(1, Number(p.get("adults") ?? 2)));
  const currency = (p.get("currency") ?? "GBP").toUpperCase();
  const spread = Math.min(3, Math.max(1, Number(p.get("spread") ?? 3)));
  if (!IATA.test(from) || !IATA.test(to) || !DATE.test(depart) || (ret && !DATE.test(ret))) {
    return NextResponse.json({ error: "Use 3-letter airport codes and yyyy-mm-dd dates." }, { status: 400 });
  }
  const today = new Date().toISOString().slice(0, 10);
  const offsets = Array.from({ length: spread * 2 + 1 }, (_, i) => i - spread);
  try {
    let demo = false;
    const days: FlexDay[] = await Promise.all(
      offsets.map(async (o) => {
        const d = addDays(depart, o);
        const r = ret ? addDays(ret, o) : undefined;
        if (d < today) return { departDate: d, returnDate: r, cheapest: null };
        const res = await searchFlights({ from, to, depart: d, ret: r, adults, currency });
        demo ||= res.demo;
        const best = res.results[0];
        return { departDate: d, returnDate: r, cheapest: best?.price ?? null, airline: best?.airline };
      }),
    );
    const basePrice = days.find((d) => d.departDate === depart)?.cheapest ?? null;
    const body: FlexResponse = { demo, currency, days, basePrice };
    return NextResponse.json(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

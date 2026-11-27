import { NextRequest, NextResponse } from "next/server";
import { cheapestByOrigin, searchFlights } from "@/lib/server/flights";
import { DATE, IATA, intParam, originsParam } from "@/lib/server/validate";
import { addDays } from "@/lib/dates";
import type { GridCell, GridResponse } from "@/lib/types";

/**
 * The date × airport grid: for each departure date (centre ± flex), one search covering
 * every home airport, split into the cheapest return per airport. Costs 2*flex+1 searches.
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const to = (p.get("to") ?? "").toUpperCase();
  const center = p.get("center") ?? "";
  const origins = originsParam(p.get("origins"));
  const flex = intParam(p.get("flex"), 2, 0, 2);
  const nights = intParam(p.get("nights"), 7, 1, 30);
  const adults = intParam(p.get("adults"), 2, 1, 9);
  const currency = (p.get("currency") ?? "GBP").toUpperCase().slice(0, 3);
  if (!IATA.test(to) || !DATE.test(center) || !origins) {
    return NextResponse.json({ error: "Needs a 3-letter destination airport, a date and home airports." }, { status: 400 });
  }
  const today = new Date().toISOString().slice(0, 10);
  const dates = Array.from({ length: flex * 2 + 1 }, (_, i) => addDays(center, i - flex));
  try {
    let demo = false;
    const perDate = await Promise.all(
      dates.map(async (date): Promise<GridCell[]> => {
        if (date < today) return origins.map((origin) => ({ origin, date, price: null }));
        const res = await searchFlights({ from: origins, to, depart: date, ret: addDays(date, nights), adults, currency });
        demo ||= res.demo;
        const best = cheapestByOrigin(res.results);
        return origins.map((origin) => {
          const r = best.get(origin);
          return r
            ? { origin, date, price: r.price, airline: r.airline, outbound: r.outbound, stops: r.stops }
            : { origin, date, price: null };
        });
      }),
    );
    const body: GridResponse = { demo, currency, cells: perDate.flat() };
    return NextResponse.json(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

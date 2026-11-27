import { NextRequest, NextResponse } from "next/server";
import { searchFlights } from "@/lib/server/flights";
import { DATE, intParam, originsParam } from "@/lib/server/validate";
import { addDays } from "@/lib/dates";
import { SURPRISE_PLACES } from "@/lib/airports";
import type { SurpriseResponse } from "@/lib/types";

/** "Surprise me": the cheapest return to each suggested place on one date. One search per place. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const date = p.get("date") ?? "";
  const origins = originsParam(p.get("origins"));
  const nights = intParam(p.get("nights"), 7, 1, 30);
  const adults = intParam(p.get("adults"), 2, 1, 9);
  const currency = (p.get("currency") ?? "GBP").toUpperCase().slice(0, 3);
  if (!DATE.test(date) || !origins) return NextResponse.json({ error: "Needs a date and home airports." }, { status: 400 });
  try {
    let demo = false;
    const results = await Promise.all(
      SURPRISE_PLACES.map(async (pl) => {
        const res = await searchFlights({ from: origins, to: pl.iata, depart: date, ret: addDays(date, nights), adults, currency });
        demo ||= res.demo;
        const best = res.results[0];
        return { city: pl.city, region: pl.region, iata: pl.iata, price: best?.price ?? null, origin: best?.from, airline: best?.airline };
      }),
    );
    results.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    const body: SurpriseResponse = { demo, currency, date, results };
    return NextResponse.json(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

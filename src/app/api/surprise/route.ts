import { NextRequest, NextResponse } from "next/server";
import { DATE, intParam, originsParam } from "@/lib/server/validate";
import { addDays } from "@/lib/dates";
import { ALL_HOME } from "@/lib/airports";
import { checkedAt, exactPrices, getRoutes, mergeDestinations } from "@/lib/server/routes";
import { kvDurable } from "@/lib/server/kv";
import type { DestinationsResponse } from "@/lib/types";

export const maxDuration = 60;

/**
 * "Surprise me": every place the chosen home airports fly to directly, cheapest first.
 * Comes from the weekly route list (no searches most of the time).
 * Add &exact=1&date=…&nights=…&adults=… to price those exact dates too: one search for all of them.
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const origins = originsParam(p.get("origins")) ?? ALL_HOME;
  try {
    const routes = await getRoutes();
    const body: DestinationsResponse = {
      demo: routes.demo,
      currency: routes.currency,
      checkedAt: checkedAt(routes),
      durable: kvDurable,
      destinations: mergeDestinations(routes, origins),
    };
    if (p.get("exact") === "1") {
      const date = p.get("date") ?? "";
      const nights = intParam(p.get("nights"), 7, 1, 30);
      const adults = intParam(p.get("adults"), 2, 1, 9);
      if (!DATE.test(date)) return NextResponse.json({ error: "Needs a date." }, { status: 400 });
      const prices = await exactPrices({ origins, date, ret: addDays(date, nights), adults });
      body.exact = { date, nights, adults, prices };
    }
    return NextResponse.json(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

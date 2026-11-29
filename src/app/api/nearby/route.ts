import { NextRequest, NextResponse } from "next/server";
import { geocode } from "@/lib/server/geocode";
import { airportsNear, countryName, shortName } from "@/lib/server/airport-db";
import { getRoutes, servedFrom } from "@/lib/server/routes";
import { originsParam } from "@/lib/server/validate";
import { ALL_HOME } from "@/lib/airports";
import type { NearbyResponse } from "@/lib/types";

export const maxDuration = 60;

/**
 * Airports near any place (a town, region or holiday park), with which home airports fly to each
 * directly. Uses the weekly route list, so it costs no flight searches once that's loaded.
 * /api/nearby?q=Le Pin Parasol, Vendée&origins=BRS,LGW
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const q = (p.get("q") ?? "").trim().slice(0, 120);
  const origins = originsParam(p.get("origins")) ?? ALL_HOME;
  if (q.length < 2) return NextResponse.json({ error: "Type a place." }, { status: 400 });
  try {
    const routes = await getRoutes();
    const place = await geocode(q).catch(() => {
      throw new Error("Couldn't look that place up just now. Type the airport code instead, or try again.");
    });
    if (!place) return NextResponse.json({ demo: routes.demo, place: null, airports: [] } satisfies NearbyResponse);
    const near = airportsNear(place.lat, place.lon, 300).filter((a) => !ALL_HOME.includes(a.iata));
    const airports = near
      .map((a) => ({ iata: a.iata, name: shortName(a), city: a.city, country: countryName(a.countryCode), km: a.km, from: servedFrom(routes, a.iata, origins) }))
      // Served airports first (nearest first), then a couple of unserved nearby ones for context.
      .sort((a, b) => Number(!a.from.length) - Number(!b.from.length) || a.km - b.km);
    const served = airports.filter((a) => a.from.length).slice(0, 5);
    const body: NearbyResponse = {
      demo: routes.demo,
      place,
      airports: served.length ? served : airports.slice(0, 3),
    };
    return NextResponse.json(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

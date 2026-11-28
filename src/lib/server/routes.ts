import { ALL_HOME } from "../airports";
import type { Destination, RouteFrom } from "../types";
import { airport, countryName, shortName } from "./airport-db";
import { cached } from "./cache";
import { kvClaim, kvGet, kvRelease, kvSet } from "./kv";

/**
 * The weekly route list: every destination each home airport flies to directly, with the cheapest
 * return seen in the next six months. Comes from SerpApi's Google Travel Explore engine, one search
 * per home airport (8 searches), and is refreshed at most once every 7 days. Roughly 35 searches a month.
 */
const KEY = process.env.SERPAPI_KEY;
const WEEK_MS = 7 * 24 * 3600 * 1000;
const CURRENCY = "GBP";
const STORE_KEY = "routes:v1";

export interface RouteData {
  demo: boolean;
  currency: string;
  /** Per home airport: when it was fetched and what it flies to. */
  byOrigin: Record<string, { at: string; destinations: ExploreDest[] }>;
}

/** One destination from one home airport, as stored. */
export interface ExploreDest {
  iata: string;
  city: string;
  country: string;
  lat?: number;
  lon?: number;
  thumbnail?: string;
  price: number | null;
  airline?: string;
  start?: string;
  end?: string;
}

let refreshing: Promise<RouteData> | null = null;

const stale = (at: string | undefined) => !at || Date.now() - Date.parse(at) > WEEK_MS;

/** The route list, refreshing any home airport whose data is over a week old. */
export async function getRoutes(): Promise<RouteData> {
  const stored = (await kvGet<RouteData>(STORE_KEY))?.value;
  const live = Boolean(KEY);
  const usable = stored && stored.demo === !live ? stored : null;
  const due = ALL_HOME.filter((o) => stale(usable?.byOrigin[o]?.at));
  if (!due.length) return usable!;
  refreshing ??= leasedRefresh(usable).finally(() => (refreshing = null));
  return refreshing;
}

const LEASE = "routes:refreshing";

/**
 * Only one server instance refreshes at a time. Others reuse the stored list, or, if there's none
 * yet, wait briefly for the instance doing the refresh.
 */
async function leasedRefresh(prev: RouteData | null): Promise<RouteData> {
  for (let tries = 0; ; tries++) {
    if (await kvClaim(LEASE, 90_000)) break;
    if (prev) return prev;
    if (tries >= 10) throw new Error("The route list is being fetched. Try again in a moment.");
    await new Promise((r) => setTimeout(r, 3000));
    const now = (await kvGet<RouteData>(STORE_KEY))?.value;
    if (now && now.demo === !KEY) prev = now;
  }
  try {
    // Re-check now we hold the lease: another instance may have just finished.
    const latest = (await kvGet<RouteData>(STORE_KEY))?.value;
    const base = latest && latest.demo === !KEY ? latest : prev;
    const due = ALL_HOME.filter((o) => stale(base?.byOrigin[o]?.at));
    return due.length ? await refresh(base, due) : base!;
  } finally {
    await kvRelease(LEASE);
  }
}

async function refresh(prev: RouteData | null, due: string[]): Promise<RouteData> {
  const next: RouteData = { demo: !KEY, currency: CURRENCY, byOrigin: { ...(prev?.byOrigin ?? {}) } };
  const at = new Date().toISOString();
  const results = await Promise.allSettled(due.map(async (o) => [o, KEY ? await exploreFrom(o) : demoFrom(o)] as const));
  let failures = 0;
  for (const r of results) {
    if (r.status === "fulfilled") next.byOrigin[r.value[0]] = { at, destinations: r.value[1] };
    else {
      failures++;
      console.warn(`Route refresh failed: ${(r.reason as Error).message}`);
    }
  }
  if (failures === results.length && !prev) throw (results[0] as PromiseRejectedResult).reason;
  // Keep what we had for any airport that failed this time; it's retried on the next visit.
  if (failures < results.length) await kvSet(STORE_KEY, next);
  return next;
}

/** Merge per-airport lists into one list of destinations, each with the home airports serving it. */
export function mergeDestinations(data: RouteData, origins: string[]): Destination[] {
  const map = new Map<string, Destination>();
  for (const o of origins) {
    for (const d of data.byOrigin[o]?.destinations ?? []) {
      const from: RouteFrom = { origin: o, price: d.price, airline: d.airline, start: d.start, end: d.end };
      const hit = map.get(d.iata);
      if (hit) {
        hit.from.push(from);
        hit.thumbnail ??= d.thumbnail;
      } else map.set(d.iata, { iata: d.iata, city: d.city, country: d.country, lat: d.lat, lon: d.lon, thumbnail: d.thumbnail, from: [from] });
    }
  }
  const best = (d: Destination) => Math.min(...d.from.map((f) => f.price ?? Infinity));
  for (const d of map.values()) d.from.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  return [...map.values()].sort((a, b) => best(a) - best(b));
}

/** Which home airports fly to a destination airport directly. */
export function servedFrom(data: RouteData, iata: string, origins: string[] = ALL_HOME): RouteFrom[] {
  const out: RouteFrom[] = [];
  for (const o of origins) {
    const d = data.byOrigin[o]?.destinations.find((x) => x.iata === iata);
    if (d) out.push({ origin: o, price: d.price, airline: d.airline, start: d.start, end: d.end });
  }
  return out.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
}

/** The latest fetch time across home airports. */
export function checkedAt(data: RouteData) {
  return Object.values(data.byOrigin).reduce((m, v) => (v.at > m ? v.at : m), "");
}

/* ---------- SerpApi Google Travel Explore ---------- */

interface SerpDest {
  name?: string;
  country?: string;
  gps_coordinates?: { latitude: number; longitude: number };
  thumbnail?: string;
  destination_airport?: { code?: string };
  start_date?: string;
  end_date?: string;
  flight_price?: number;
  airline?: string;
}

async function explore(params: Record<string, string>): Promise<SerpDest[]> {
  const q = new URLSearchParams({ engine: "google_travel_explore", currency: CURRENCY, gl: "uk", hl: "en", stops: "1", api_key: KEY!, ...params });
  const res = await fetch(`https://serpapi.com/search.json?${q}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Route search failed (${res.status})`);
  const data = await res.json();
  if (data.error) {
    if (/no results/i.test(data.error)) return [];
    throw new Error(data.error);
  }
  return data.destinations ?? [];
}

const toDest = (d: SerpDest): ExploreDest | null => {
  const iata = d.destination_airport?.code?.toUpperCase();
  if (!iata || !/^[A-Z]{3}$/.test(iata)) return null;
  const ap = airport(iata);
  return {
    iata,
    city: d.name ?? ap?.city ?? iata,
    country: d.country ?? (ap ? countryName(ap.countryCode) : ""),
    lat: d.gps_coordinates?.latitude ?? ap?.lat,
    lon: d.gps_coordinates?.longitude ?? ap?.lon,
    thumbnail: d.thumbnail,
    price: typeof d.flight_price === "number" ? d.flight_price : null,
    airline: d.airline,
    start: d.start_date,
    end: d.end_date,
  };
};

/** Everywhere one home airport flies to directly, a week's return, any time in the next six months. */
async function exploreFrom(origin: string): Promise<ExploreDest[]> {
  const list = await explore({ departure_id: origin, travel_duration: "2", month: "0", adults: "1" });
  const byIata = new Map<string, ExploreDest>();
  for (const raw of list) {
    const d = toDest(raw);
    if (d && (!byIata.has(d.iata) || (d.price ?? Infinity) < (byIata.get(d.iata)!.price ?? Infinity))) byIata.set(d.iata, d);
  }
  return [...byIata.values()];
}

/**
 * Prices for exact dates to every destination at once: one search covering all the chosen home
 * airports. Cached for 6 hours. Returns total prices for everyone, by destination airport.
 */
export async function exactPrices(q: { origins: string[]; date: string; ret: string; adults: number }) {
  const key = `explore:${[...q.origins].sort().join(",")}:${q.date}:${q.ret}:${q.adults}`;
  return cached(key, async () => {
    const out: Record<string, { price: number; airline?: string }> = {};
    if (!KEY) {
      for (const o of q.origins)
        for (const d of demoFrom(o)) {
          const p = Math.round((d.price ?? 100) * q.adults * (0.85 + hash(d.iata + q.date) * 0.6));
          if (hash(o + d.iata + q.date) > 0.25 && (!out[d.iata] || p < out[d.iata].price)) out[d.iata] = { price: p, airline: d.airline };
        }
      return out;
    }
    const list = await explore({ departure_id: q.origins.join(","), outbound_date: q.date, return_date: q.ret, adults: String(q.adults) });
    for (const raw of list) {
      const d = toDest(raw);
      if (d?.price != null && (!out[d.iata] || d.price < out[d.iata].price)) out[d.iata] = { price: d.price, airline: d.airline };
    }
    return out;
  });
}

/* ---------- Sample routes (no key yet) ---------- */

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

// Holiday airports with direct flights from the UK, for sample data.
const DEMO_DESTS =
  "AGP ALC FAO PMI IBZ MAH TFS LPA ACE FUE BCN GRO REU VLC SVQ BIO SDR LIS OPO FNC NTE BOD LRH RNS PGF NCE MRS TLN BIQ GNB CMF LYS DNR BES EGC PUY SPU DBV ZAD RJK VRN PSA FLR BLQ NAP BRI CTA PMO OLB CAG VCE TRN BGY ATH HER CHQ RHO CFU KGS ZTH JMK JTR EFL PVK SKG DLM AYT BJV RAK AGA MLA PFO LCA GVA INN SZG BSL AMS DUB KRK PRG BUD"
    .split(" ");
const DEMO_AIRLINE: Record<string, string> = { BRS: "easyJet", CWL: "Vueling", LHR: "British Airways", LGW: "easyJet", STN: "Ryanair", LTN: "Wizz Air", LCY: "BA CityFlyer", SEN: "easyJet" };
const DEMO_REACH: Record<string, number> = { BRS: 0.55, CWL: 0.2, LHR: 0.55, LGW: 0.8, STN: 0.7, LTN: 0.6, LCY: 0.15, SEN: 0.15 };

function demoFrom(origin: string): ExploreDest[] {
  return DEMO_DESTS.filter((iata) => hash(`${origin}>${iata}`) < (DEMO_REACH[origin] ?? 0.3)).flatMap((iata) => {
    const ap = airport(iata);
    if (!ap) return [];
    const start = new Date(Date.now() + (20 + Math.floor(hash(origin + iata) * 150)) * 86400000).toISOString().slice(0, 10);
    const end = new Date(Date.parse(start) + 7 * 86400000).toISOString().slice(0, 10);
    return [
      {
        iata,
        city: shortName(ap),
        country: countryName(ap.countryCode),
        lat: ap.lat,
        lon: ap.lon,
        price: Math.round(45 + hash(iata + origin + "p") * 140 + (origin === "LHR" || origin === "LCY" ? 50 : 0)),
        airline: DEMO_AIRLINE[origin],
        start,
        end,
      },
    ];
  });
}

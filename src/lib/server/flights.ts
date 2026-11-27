import type { FlightResult, FlightSearchResponse } from "../types";
import { cached } from "./cache";

export interface FlightQuery {
  /** One or more departure airports. One search covers them all. */
  from: string[];
  to: string;
  depart: string;
  ret?: string;
  adults: number;
  currency: string;
}

const KEY = process.env.SERPAPI_KEY;
export const flightsAreLive = () => Boolean(KEY);


/** Cheapest flights for a return trip, sorted by price. Each result says which home airport it leaves from. */
export async function searchFlights(q: FlightQuery): Promise<FlightSearchResponse> {
  const from = [...q.from].sort();
  const key = `f:${from.join(",")}:${q.to}:${q.depart}:${q.ret ?? ""}:${q.adults}:${q.currency}`;
  return cached(key, () => (KEY ? serpApi({ ...q, from }) : Promise.resolve(demo({ ...q, from }))));
}

/** The cheapest result per departure airport. */
export function cheapestByOrigin(results: FlightResult[]): Map<string, FlightResult> {
  const m = new Map<string, FlightResult>();
  for (const r of results) if (!m.has(r.from) || r.price < m.get(r.from)!.price) m.set(r.from, r);
  return m;
}

/* ---------- SerpApi Google Flights ---------- */

interface SerpLeg {
  departure_airport: { id: string; time: string };
  arrival_airport: { id: string; time: string };
  airline: string;
}
interface SerpItinerary {
  flights: SerpLeg[];
  total_duration: number;
  price?: number;
}

async function serpApi(q: FlightQuery): Promise<FlightSearchResponse> {
  const params = new URLSearchParams({
    engine: "google_flights",
    departure_id: q.from.join(","),
    arrival_id: q.to,
    outbound_date: q.depart,
    type: q.ret ? "1" : "2",
    adults: String(q.adults),
    currency: q.currency,
    hl: "en",
    gl: "uk",
    api_key: KEY!,
  });
  if (q.ret) params.set("return_date", q.ret);
  const res = await fetch(`https://serpapi.com/search.json?${params}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Flight search failed (${res.status})`);
  const data = await res.json();
  if (data.error) {
    // SerpApi returns an error string when there are simply no flights.
    if (/no results/i.test(data.error)) return { demo: false, currency: q.currency, results: [] };
    throw new Error(data.error);
  }
  const all: SerpItinerary[] = [...(data.best_flights ?? []), ...(data.other_flights ?? [])];
  const results: FlightResult[] = all
    .filter((it) => typeof it.price === "number" && it.flights?.length)
    .map((it) => {
      const first = it.flights[0];
      const last = it.flights[it.flights.length - 1];
      return {
        from: first.departure_airport.id,
        airline: [...new Set(it.flights.map((l) => l.airline))].join(" + "),
        price: it.price!,
        outbound: `${first.departure_airport.time.slice(11)} → ${last.arrival_airport.time.slice(11)}`,
        stops: it.flights.length - 1,
        durationMins: it.total_duration,
        departDate: q.depart,
        returnDate: q.ret,
      };
    })
    .sort((a, b) => a.price - b.price);
  return { demo: false, currency: q.currency, results };
}

/* ---------- Sample prices (no key yet) ---------- */

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

const DEMO_AIRLINES: Record<string, string> = {
  BRS: "easyJet",
  CWL: "Vueling",
  LHR: "British Airways",
  LGW: "easyJet",
  STN: "Ryanair",
  LTN: "Wizz Air",
  LCY: "KLM via Amsterdam",
  SEN: "easyJet",
};

function demo(q: FlightQuery): FlightSearchResponse {
  const day = new Date(q.depart + "T12:00:00Z").getUTCDay();
  const weekendBump = day === 5 || day === 6 ? 1.3 : 1;
  const results: FlightResult[] = [];
  for (const from of q.from) {
    const r = hash(`${from}${q.to}${q.depart}${q.ret}`);
    // Smaller airports don't fly every day.
    const sparse = ["CWL", "LCY", "SEN"].includes(from) ? 0.45 : 0.12;
    if (r < sparse) continue;
    const stops = from === "LCY" || r > 0.9 ? 1 : 0;
    const base = { LHR: 150, LCY: 170, BRS: 110, CWL: 115 }[from] ?? 95;
    const perPerson = Math.round((base + hash(q.to + from) * 60 + r * 70) * weekendBump);
    const depH = 6 + Math.floor(r * 13);
    const dur = 110 + stops * 110 + Math.floor(hash(q.to) * 60);
    const arr = depH * 60 + dur + 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    results.push({
      from,
      airline: DEMO_AIRLINES[from] ?? "easyJet",
      price: perPerson * q.adults,
      outbound: `${pad(depH)}:${pad(Math.floor(r * 6) * 10)} → ${pad(Math.floor(arr / 60) % 24)}:${pad(arr % 60)}`,
      stops,
      durationMins: dur,
      departDate: q.depart,
      returnDate: q.ret,
    });
  }
  results.sort((a, b) => a.price - b.price);
  return { demo: true, currency: q.currency, results };
}

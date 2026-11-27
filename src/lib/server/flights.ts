import type { FlightResult, FlightSearchResponse } from "../types";
import { cached } from "./cache";

export interface FlightQuery {
  from: string;
  to: string;
  depart: string;
  ret?: string;
  adults: number;
  currency: string;
}

const KEY = process.env.SERPAPI_KEY;
export const flightsAreLive = () => Boolean(KEY);

export function googleFlightsUrl(q: FlightQuery) {
  const text = `Flights from ${q.from} to ${q.to} on ${q.depart}${q.ret ? ` returning ${q.ret}` : " one way"} for ${q.adults} adults`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(text)}&curr=${q.currency}`;
}

export async function searchFlights(q: FlightQuery): Promise<FlightSearchResponse> {
  const key = `f:${q.from}:${q.to}:${q.depart}:${q.ret ?? ""}:${q.adults}:${q.currency}`;
  return cached(key, () => (KEY ? serpApi(q) : Promise.resolve(demo(q))));
}

/* ---------- SerpApi Google Flights ---------- */

interface SerpLeg {
  departure_airport: { id: string; time: string };
  arrival_airport: { id: string; time: string };
  airline: string;
  airline_logo?: string;
}
interface SerpItinerary {
  flights: SerpLeg[];
  total_duration: number;
  price?: number;
  airline_logo?: string;
}

async function serpApi(q: FlightQuery): Promise<FlightSearchResponse> {
  const params = new URLSearchParams({
    engine: "google_flights",
    departure_id: q.from,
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
  const link: string = data.search_metadata?.google_flights_url ?? googleFlightsUrl(q);
  const all: SerpItinerary[] = [...(data.best_flights ?? []), ...(data.other_flights ?? [])];
  const results: FlightResult[] = all
    .filter((it) => typeof it.price === "number" && it.flights?.length)
    .map((it) => {
      const first = it.flights[0];
      const last = it.flights[it.flights.length - 1];
      const airlines = [...new Set(it.flights.map((l) => l.airline))].join(" + ");
      return {
        airline: airlines,
        airlineLogo: it.airline_logo ?? first.airline_logo,
        price: it.price!,
        outbound: `${first.departure_airport.time.slice(11)} → ${last.arrival_airport.time.slice(11)}`,
        stops: it.flights.length - 1,
        durationMins: it.total_duration,
        departDate: q.depart,
        returnDate: q.ret,
        link,
      };
    })
    .sort((a, b) => a.price - b.price);
  const pi = data.price_insights;
  return {
    demo: false,
    currency: q.currency,
    results,
    insights: pi
      ? { lowest: pi.lowest_price, level: pi.price_level, typicalRange: pi.typical_price_range }
      : undefined,
  };
}

/* ---------- Demo data (no key yet) ---------- */

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

const DEMO_AIRLINES = ["British Airways", "easyJet", "TAP Air Portugal", "Ryanair", "Vueling", "KLM"];

function demo(q: FlightQuery): FlightSearchResponse {
  const day = new Date(q.depart + "T12:00:00Z").getUTCDay();
  const weekendBump = day === 5 || day === 6 || day === 0 ? 1.35 : 1;
  const results: FlightResult[] = DEMO_AIRLINES.map((airline, i) => {
    const r = hash(`${q.from}${q.to}${q.depart}${q.ret}${airline}`);
    const stops = r > 0.75 ? 1 : 0;
    const perPerson = Math.round((70 + r * 180) * weekendBump * (stops ? 0.85 : 1));
    const depH = 6 + Math.floor(r * 14);
    const dur = 140 + stops * 120 + Math.floor(r * 40);
    const arr = depH * 60 + dur;
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      airline,
      price: perPerson * q.adults + i,
      outbound: `${pad(depH)}:${pad(Math.floor(r * 6) * 10)} → ${pad(Math.floor(arr / 60) % 24)}:${pad(arr % 60)}`,
      stops,
      durationMins: dur,
      departDate: q.depart,
      returnDate: q.ret,
      link: googleFlightsUrl(q),
    };
  }).sort((a, b) => a.price - b.price);
  return { demo: true, currency: q.currency, results };
}

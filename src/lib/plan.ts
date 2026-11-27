import { addDays } from "./dates";
import { ALL_HOME } from "./airports";
import type { GridCell, Stay, Trip } from "./types";

/** The departure dates the grid covers: centre date ± flex. */
export function tripDates(t: Trip): string[] {
  return Array.from({ length: t.flex * 2 + 1 }, (_, i) => addDays(t.centerDate, i - t.flex));
}

export function cell(t: Trip, origin: string, date: string): GridCell | undefined {
  return t.grid?.cells.find((c) => c.origin === origin && c.date === date);
}

export interface Combo {
  key: string;
  date: string;
  origin: string;
  flight: GridCell;
  stay: Stay;
  stayPrice: number;
  total: number;
}

/** Every stay arrival day paired with the cheapest flight out that day, ranked by total trip cost. */
export function combos(t: Trip, origins: string[] = t.origins): Combo[] {
  const out: Combo[] = [];
  for (const stay of t.stays) {
    for (const [date, stayPrice] of Object.entries(stay.prices)) {
      let best: GridCell | undefined;
      for (const c of t.grid?.cells ?? []) {
        if (c.date !== date || c.price == null || !origins.includes(c.origin)) continue;
        if (!best || c.price < best.price!) best = c;
      }
      if (best) {
        out.push({ key: comboKey(date, best.origin, stay.id), date, origin: best.origin, flight: best, stay, stayPrice, total: best.price! + stayPrice });
      }
    }
  }
  return out.sort((a, b) => a.total - b.total);
}

export const comboKey = (date: string, origin: string, stayId: string) => `${date}|${origin}|${stayId}`;

/** Look a saved key back up against current prices. */
export function fromKey(t: Trip, key: string): Combo | null {
  const [date, origin, stayId] = key.split("|");
  const stay = t.stays.find((s) => s.id === stayId);
  const flight = cell(t, origin, date);
  const stayPrice = stay?.prices[date];
  if (!stay || !flight || flight.price == null || stayPrice == null) return null;
  return { key, date, origin, flight, stay, stayPrice, total: flight.price + stayPrice };
}

/** Fill in fields older saved trips don't have, so nothing crashes on them. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeTrip(raw: any): Trip {
  const t = { ...raw };
  if (!t.centerDate) t.centerDate = t.startDate ?? new Date().toISOString().slice(0, 10);
  if (t.nights == null) {
    t.nights = t.startDate && t.endDate ? Math.max(1, Math.round((Date.parse(t.endDate) - Date.parse(t.startDate)) / 86400000)) : 7;
  }
  t.flex ??= 2;
  t.travellers ??= 2;
  t.currency ??= "GBP";
  t.origins ??= ALL_HOME;
  t.stays ??= [];
  t.shortlist ??= [];
  t.favourites ??= {};
  t.destAirport ??= "";
  t.destination ??= t.name ?? "Somewhere";
  t.name ??= t.destination;
  delete t.options;
  delete t.lastFlex;
  delete t.startDate;
  delete t.endDate;
  delete t.origin;
  return t as Trip;
}

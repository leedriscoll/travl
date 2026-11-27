import type { OptionKind, Trip, TripOption } from "./types";

export const byKind = (t: Trip, k: OptionKind) => t.options.filter((o) => o.kind === k);
export const chosen = (t: Trip, k: OptionKind) => t.options.filter((o) => o.kind === k && o.chosen);

/** Total of everything picked for the plan. */
export function planTotal(t: Trip): number {
  return t.options.filter((o) => o.chosen).reduce((s, o) => s + (o.price ?? 0), 0);
}

export interface Combo {
  flight: TripOption;
  hotel: TripOption;
  total: number;
}

/** Every saved flight paired with every saved stay, cheapest first. */
export function combos(t: Trip): Combo[] {
  const flights = byKind(t, "flight").filter((o) => o.price != null);
  const hotels = byKind(t, "hotel").filter((o) => o.price != null);
  const out: Combo[] = [];
  for (const flight of flights)
    for (const hotel of hotels) out.push({ flight, hotel, total: flight.price! + hotel.price! });
  return out.sort((a, b) => a.total - b.total);
}

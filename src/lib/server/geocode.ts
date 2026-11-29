import { cached } from "./cache";

const GOOGLE = process.env.GOOGLE_PLACES_KEY;

export interface GeoPlace {
  name: string;
  lat: number;
  lon: number;
}

/**
 * Where a place is: a town, region, holiday park or address. Uses Google Places when its key is set
 * (best for named parks and hotels), otherwise OpenStreetMap's free Nominatim. Cached for 30 days.
 */
const pending = new Map<string, Promise<GeoPlace | null>>();

export async function geocode(query: string): Promise<GeoPlace | null> {
  const q = query.trim().slice(0, 120);
  if (!q) return null;
  const key = `geo:${q.toLowerCase()}`;
  // Share one provider call between requests for the same place that arrive together.
  let p = pending.get(key);
  if (!p) {
    p = cached(key, () => (GOOGLE ? google(q) : nominatim(q)), 30 * 24 * 3600 * 1000).finally(() => pending.delete(key));
    pending.set(key, p);
  }
  return p;
}

async function google(q: string): Promise<GeoPlace | null> {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": GOOGLE!,
      "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.location",
    },
    body: JSON.stringify({ textQuery: q, pageSize: 1 }),
    cache: "no-store",
  });
  if (!res.ok) return nominatim(q);
  const p = (await res.json()).places?.[0];
  if (!p?.location) return nominatim(q);
  return { name: p.formattedAddress ?? p.displayName?.text ?? q, lat: p.location.latitude, lon: p.location.longitude };
}

async function nominatim(q: string): Promise<GeoPlace | null> {
  const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: "jsonv2", limit: "1", "accept-language": "en-GB" })}`;
  const res = await fetch(url, { headers: { "User-Agent": "Travl trip planner (private, two users)" }, cache: "no-store" });
  if (!res.ok) throw new Error(`Place lookup failed (${res.status})`);
  const hit = (await res.json())[0];
  return hit ? { name: hit.display_name, lat: Number(hit.lat), lon: Number(hit.lon) } : null;
}

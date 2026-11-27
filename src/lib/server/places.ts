import type { PlaceResult, PlacesResponse } from "../types";
import { cached } from "./cache";

const KEY = process.env.GOOGLE_PLACES_KEY;

export type PlaceCategory = "activities" | "car";

/** Rank by rating, but trust ratings backed by more reviews (Bayesian average). */
export function rankScore(p: PlaceResult) {
  const n = p.ratingCount ?? 0;
  const r = p.rating ?? 0;
  const prior = 4.0;
  const weight = 50;
  return (r * n + prior * weight) / (n + weight);
}

export async function searchPlaces(destination: string, category: PlaceCategory): Promise<PlacesResponse> {
  const key = `p:${destination.toLowerCase()}:${category}`;
  return cached(key, () => (KEY ? google(destination, category) : Promise.resolve(demo(destination, category))), 7 * 24 * 3600 * 1000);
}

async function google(destination: string, category: PlaceCategory): Promise<PlacesResponse> {
  const body =
    category === "car"
      ? { textQuery: `car rental in ${destination}`, includedType: "car_rental", pageSize: 20 }
      : { textQuery: `top attractions and things to do in ${destination}`, pageSize: 20 };
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": KEY!,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.rating,places.userRatingCount,places.formattedAddress,places.googleMapsUri,places.websiteUri,places.primaryTypeDisplayName,places.photos",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Places search failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const results: PlaceResult[] = (data.places ?? []).map((p: any) => ({
    id: p.id,
    name: p.displayName?.text ?? "Unnamed",
    rating: p.rating,
    ratingCount: p.userRatingCount,
    address: p.formattedAddress,
    mapsUrl: p.googleMapsUri,
    website: p.websiteUri,
    category: p.primaryTypeDisplayName?.text,
    photo: p.photos?.[0]?.name,
  }));
  results.sort((a, b) => rankScore(b) - rankScore(a));
  return { demo: false, results };
}

function demo(destination: string, category: PlaceCategory): PlacesResponse {
  const q = encodeURIComponent(destination);
  const mk = (name: string, rating: number, ratingCount: number, cat: string): PlaceResult => ({
    id: `demo-${category}-${name}`,
    name,
    rating,
    ratingCount,
    category: cat,
    address: destination,
    mapsUrl: `https://www.google.com/maps/search/${encodeURIComponent(name)}+${q}`,
  });
  const results =
    category === "car"
      ? [
          mk("Europcar", 4.1, 1820, "Car rental agency"),
          mk("Sixt", 4.4, 2450, "Car rental agency"),
          mk("Hertz", 3.9, 960, "Car rental agency"),
          mk("Avis", 3.8, 1200, "Car rental agency"),
          mk("Enterprise Rent-A-Car", 4.5, 640, "Car rental agency"),
          mk("Local Rent a Car", 4.7, 210, "Car rental agency"),
        ]
      : [
          mk(`${destination} Old Town walking tour`, 4.9, 3100, "Tour"),
          mk(`${destination} Cathedral`, 4.7, 41000, "Tourist attraction"),
          mk(`Castle viewpoint`, 4.6, 52000, "Historical landmark"),
          mk(`Food market hall`, 4.5, 38000, "Market"),
          mk(`Botanical garden`, 4.6, 9800, "Park"),
          mk(`Sunset boat trip`, 4.8, 1400, "Tour"),
          mk(`National art museum`, 4.6, 15000, "Museum"),
          mk(`Day trip to the coast`, 4.7, 2200, "Tour"),
        ];
  results.sort((a, b) => rankScore(b) - rankScore(a));
  return { demo: true, results };
}

/* ---------- Photos ---------- */

export const PHOTO_NAME = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;
export const photosAreLive = () => Boolean(KEY);

/** The first Google photo of a place found by text, e.g. "Vendée, France". */
export async function photoNameFor(query: string): Promise<string | null> {
  if (!KEY) return null;
  return cached(`pq:${query.toLowerCase()}`, async () => {
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": "places.photos" },
      body: JSON.stringify({ textQuery: query, pageSize: 1 }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Places photo search failed (${res.status})`);
    const data = await res.json();
    return (data.places?.[0]?.photos?.[0]?.name as string | undefined) ?? null;
  }, 30 * 24 * 3600 * 1000);
}

/** A short-lived public image URL for a photo name. Keeps the API key on the server. */
export async function photoUrl(name: string, width: number): Promise<string | null> {
  if (!KEY || !PHOTO_NAME.test(name)) return null;
  return cached(`pu:${name}:${width}`, async () => {
    const res = await fetch(
      `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${width}&skipHttpRedirect=true&key=${KEY}`,
      { cache: "no-store" },
    );
    if (!res.ok) throw new Error(`Places photo failed (${res.status})`);
    return ((await res.json()).photoUri as string | undefined) ?? null;
  }, 24 * 3600 * 1000);
}

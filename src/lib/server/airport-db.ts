import raw from "./airports-data.json";

/**
 * Airports with scheduled passenger flights, from OurAirports (public domain):
 * every large and medium one worldwide, plus small ones in Europe.
 * Rows are [iata, name, city, countryCode, lat, lon].
 */
type Row = [string, string, string, string, number, number];
const ROWS = raw as Row[];

export interface Airport {
  iata: string;
  name: string;
  city: string;
  countryCode: string;
  lat: number;
  lon: number;
}

// OurAirports towns can read "Nice, Alpes-Maritimes" or "Caselle Torinese (TO)": keep the first part.
const town = (s: string) => s.split(/[,(/]/)[0].trim();
const byIata = new Map<string, Airport>(
  ROWS.map(([iata, name, city, countryCode, lat, lon]) => [iata, { iata, name, city: town(city), countryCode, lat, lon }]),
);

/** "Nantes Atlantique Airport" → "Nantes Atlantique". */
export const shortName = (a: Airport) => a.name.replace(/\s+(International\s+)?Air(port|field)$/i, "").replace(/^(.+?) International$/i, "$1");

export const airport = (iata: string) => byIata.get(iata.toUpperCase());
export const allAirports = () => byIata.values();

const regions = new Intl.DisplayNames(["en-GB"], { type: "region" });
export function countryName(code: string) {
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Great-circle distance in km. */
export function km(aLat: number, aLon: number, bLat: number, bLon: number) {
  const r = Math.PI / 180;
  const dLat = (bLat - aLat) * r;
  const dLon = (bLon - aLon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Airports within `maxKm` of a point, nearest first. */
export function airportsNear(lat: number, lon: number, maxKm: number) {
  const out: (Airport & { km: number })[] = [];
  for (const a of byIata.values()) {
    const d = km(lat, lon, a.lat, a.lon);
    if (d <= maxKm) out.push({ ...a, km: Math.round(d) });
  }
  return out.sort((a, b) => a.km - b.km);
}

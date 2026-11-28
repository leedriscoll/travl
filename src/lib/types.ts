/** One flight price in the date × airport grid: a return trip for everyone, leaving on `date`. */
export interface GridCell {
  origin: string; // IATA, e.g. "BRS"
  date: string; // yyyy-mm-dd, outbound
  price: number | null;
  airline?: string;
  outbound?: string; // "07:10 → 10:05"
  stops?: number;
}

export interface FlightGrid {
  at: string; // ISO time the prices were checked
  demo: boolean;
  currency: string;
  cells: GridCell[];
}

/** A holiday park, hotel or flat added by hand: a link plus a price for each arrival day it allows. */
export interface Stay {
  id: string;
  name: string;
  url?: string;
  image?: string;
  notes?: string;
  /** Total price for the trip's nights, by arrival date (yyyy-mm-dd). */
  prices: Record<string, number>;
  addedBy?: string;
  addedAt: string;
}

/** A flight + stay pair someone saved. key = `${date}|${origin}|${stayId}`. */
export interface ShortlistItem {
  key: string;
  addedBy?: string;
  addedAt: string;
}

export interface Trip {
  id: string;
  name: string;
  destination: string; // place name, e.g. "Vendée, France"
  destAirport: string; // IATA, e.g. "NTE"
  /** The middle departure date; the grid looks `flex` days either side. */
  centerDate: string;
  flex: number; // 0..2
  nights: number;
  travellers: number;
  currency: string;
  origins: string[]; // home airports to search
  grid?: FlightGrid;
  stays: Stay[];
  shortlist: ShortlistItem[];
  /** Each person's favourite shortlist key, by first name. */
  favourites: Record<string, string>;
  /** The shortlist key picked to book. */
  booked?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FlightResult {
  from: string;
  airline: string;
  price: number;
  outbound: string;
  stops: number;
  durationMins: number;
  departDate: string;
  returnDate?: string;
}

export interface FlightSearchResponse {
  demo: boolean;
  currency: string;
  results: FlightResult[];
}

export interface GridResponse {
  demo: boolean;
  currency: string;
  cells: GridCell[];
}

export interface PlaceResult {
  id: string;
  name: string;
  rating?: number;
  ratingCount?: number;
  address?: string;
  mapsUrl?: string;
  website?: string;
  category?: string;
  /** Google Places photo resource name, served through /api/photo. */
  photo?: string;
}

export interface PlacesResponse {
  demo: boolean;
  results: PlaceResult[];
}

/** One home airport's direct flight to a destination, from the weekly route list. */
export interface RouteFrom {
  origin: string; // home airport IATA
  /** Cheapest return per person seen in the next six months, or null if not priced. */
  price: number | null;
  airline?: string;
  /** The dates of that cheapest week. */
  start?: string;
  end?: string;
}

/** A destination airport that at least one home airport flies to directly. */
export interface Destination {
  iata: string;
  city: string;
  country: string;
  lat?: number;
  lon?: number;
  thumbnail?: string;
  from: RouteFrom[];
}

export interface DestinationsResponse {
  demo: boolean;
  currency: string;
  /** When the route list was last fetched (refreshed at most weekly). */
  checkedAt: string;
  /** False when the list couldn't be saved (e.g. the kv table is missing), so it refreshes more often. */
  durable: boolean;
  destinations: Destination[];
  /** Prices for exact dates, when asked for: total for everyone, by destination IATA. */
  exact?: { date: string; nights: number; adults: number; prices: Record<string, { price: number; airline?: string }> };
}

export interface NearbyAirport {
  iata: string;
  name: string;
  city: string;
  country: string;
  km: number;
  /** Home airports with direct flights there (empty if none in the route list). */
  from: RouteFrom[];
}

export interface NearbyResponse {
  demo: boolean;
  place: { name: string; lat: number; lon: number } | null;
  airports: NearbyAirport[];
}

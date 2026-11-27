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

export interface SurpriseResult {
  city: string;
  region: string;
  iata: string;
  price: number | null;
  origin?: string;
  airline?: string;
}

export interface SurpriseResponse {
  demo: boolean;
  currency: string;
  date: string;
  results: SurpriseResult[];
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

export type OptionKind = "flight" | "hotel" | "activity" | "car";

export interface FlightDetails {
  from: string;
  to: string;
  departDate: string;
  returnDate?: string;
  airline: string;
  outbound: string; // e.g. "07:05 → 10:40"
  inbound?: string;
  stops: number;
  durationMins: number;
}

export interface TripOption {
  id: string;
  kind: OptionKind;
  title: string;
  /** Price in the trip currency. For hotels/cars this is the total for the stay. */
  price?: number;
  link?: string;
  notes?: string;
  rating?: number;
  ratingCount?: number;
  address?: string;
  flight?: FlightDetails;
  addedBy?: string;
  addedAt: string;
  /** Picked for the plan (at most one flight, hotel and car; any number of activities). */
  chosen?: boolean;
  /** Thumbs up from each person, by name/email. */
  likes?: string[];
}

export interface Trip {
  id: string;
  name: string;
  destination: string; // city name, e.g. "Lisbon"
  origin: string; // IATA, e.g. "LHR"
  destAirport: string; // IATA, e.g. "LIS"
  startDate: string; // yyyy-mm-dd
  endDate: string;
  travellers: number;
  currency: string; // ISO, e.g. GBP
  options: TripOption[];
  /** Last flexible-date check, kept so both of you see it without spending searches again. */
  lastFlex?: FlexResponse & { at: string; from: string; to: string };
  createdAt: string;
  updatedAt: string;
}

export interface FlightResult {
  airline: string;
  airlineLogo?: string;
  price: number;
  outbound: string;
  stops: number;
  durationMins: number;
  departDate: string;
  returnDate?: string;
  link: string;
}

export interface FlightSearchResponse {
  demo: boolean;
  currency: string;
  results: FlightResult[];
  insights?: { lowest?: number; level?: string; typicalRange?: [number, number] };
}

export interface FlexDay {
  departDate: string;
  returnDate?: string;
  cheapest: number | null;
  airline?: string;
}

export interface FlexResponse {
  demo: boolean;
  currency: string;
  days: FlexDay[];
  /** Cheapest price on the trip's own dates. */
  basePrice: number | null;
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
}

export interface PlacesResponse {
  demo: boolean;
  results: PlaceResult[];
}

/** Home airports: Bristol, Cardiff and every London airport. */
export const HOME_AIRPORTS = [
  { code: "BRS", name: "Bristol", group: "local" },
  { code: "CWL", name: "Cardiff", group: "local" },
  { code: "LHR", name: "Heathrow", group: "london" },
  { code: "LGW", name: "Gatwick", group: "london" },
  { code: "STN", name: "Stansted", group: "london" },
  { code: "LTN", name: "Luton", group: "london" },
  { code: "LCY", name: "London City", group: "london" },
  { code: "SEN", name: "Southend", group: "london" },
] as const;

export const ALL_HOME = HOME_AIRPORTS.map((a) => a.code as string);

export function airportName(code: string) {
  return HOME_AIRPORTS.find((a) => a.code === code)?.name ?? code;
}

/** Places Travl suggests for "Surprise me": spots with holiday parks and direct-ish flights from home. */
export const SURPRISE_PLACES = [
  { city: "Nantes", region: "Vendée coast", iata: "NTE", scene: "vendee" },
  { city: "Faro", region: "Algarve", iata: "FAO", scene: "faro" },
  { city: "Málaga", region: "Costa del Sol", iata: "AGP", scene: "malaga" },
  { city: "Bordeaux", region: "Gironde coast", iata: "BOD", scene: "bordeaux" },
  { city: "Girona", region: "Costa Brava", iata: "GRO", scene: "girona" },
  { city: "La Rochelle", region: "Île de Ré", iata: "LRH", scene: "rochelle" },
  { city: "Pula", region: "Istria", iata: "PUY", scene: "pula" },
  { city: "Verona", region: "Lake Garda", iata: "VRN", scene: "chateau" },
  { city: "Rennes", region: "Brittany", iata: "RNS", scene: "plage" },
  { city: "Perpignan", region: "Roussillon coast", iata: "PGF", scene: "dunes" },
] as const;

/** A few holiday airports to suggest when typing a destination. */
export const DEST_SUGGESTIONS: { label: string; iata: string }[] = [
  ...SURPRISE_PLACES.map((p) => ({ label: `${p.region} · ${p.city}`, iata: p.iata })),
  { label: "Lisbon", iata: "LIS" },
  { label: "Porto", iata: "OPO" },
  { label: "Barcelona", iata: "BCN" },
  { label: "Palma, Mallorca", iata: "PMI" },
  { label: "Alicante", iata: "ALC" },
  { label: "Nice", iata: "NCE" },
  { label: "Split", iata: "SPU" },
  { label: "Dubrovnik", iata: "DBV" },
  { label: "Rome", iata: "FCO" },
  { label: "Pisa, Tuscany", iata: "PSA" },
  { label: "Venice", iata: "VCE" },
  { label: "Tenerife South", iata: "TFS" },
  { label: "Lanzarote", iata: "ACE" },
];

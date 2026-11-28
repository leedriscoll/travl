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

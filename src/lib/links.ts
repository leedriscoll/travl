/** A Google Flights search for one home airport and dates, to book from. */
export function googleFlightsUrl(q: { from: string; to: string; depart: string; ret?: string; adults: number; currency: string }) {
  const text = `Flights from ${q.from} to ${q.to} on ${q.depart}${q.ret ? ` returning ${q.ret}` : " one way"} for ${q.adults} adults`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(text)}&curr=${q.currency}`;
}

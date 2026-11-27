"use client";

import { useEffect, useState } from "react";
import { addDays, fmtDay, fmtDuration, fmtMoney, nightsBetween } from "@/lib/dates";
import type { FlexResponse, FlightResult, FlightSearchResponse } from "@/lib/types";
import type { TripActions } from "./TripView";
import { OptionList } from "./TripView";
import { Button, Card, Field, Pill } from "./ui";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body as T;
}

export function FlightsTab(a: TripActions) {
  const { trip } = a;
  const tripLen = nightsBetween(trip.startDate, trip.endDate);
  const [q, setQ] = useState({ from: trip.origin, to: trip.destAirport, depart: trip.startDate });
  const ret = addDays(q.depart, tripLen);
  const [flex, setFlex] = useState<(FlexResponse & { at?: string }) | null>(
    trip.lastFlex && trip.lastFlex.from === trip.origin && trip.lastFlex.to === trip.destAirport ? trip.lastFlex : null,
  );
  const [results, setResults] = useState<FlightSearchResponse | null>(null);
  const [loading, setLoading] = useState<"" | "flex" | "search">("");
  const [error, setError] = useState("");
  const [manual, setManual] = useState(false);

  const params = (depart: string) =>
    new URLSearchParams({
      from: q.from,
      to: q.to,
      depart,
      return: addDays(depart, tripLen),
      adults: String(trip.travellers),
      currency: trip.currency,
    });

  async function search(depart = q.depart) {
    setLoading("search");
    setError("");
    setQ((x) => ({ ...x, depart }));
    try {
      setResults(await getJson<FlightSearchResponse>(`/api/flights?${params(depart)}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading("");
    }
  }

  async function checkDates() {
    setLoading("flex");
    setError("");
    try {
      const f = await getJson<FlexResponse>(`/api/flex?${params(q.depart)}&spread=3`);
      const stamped = { ...f, at: new Date().toISOString(), from: q.from, to: q.to };
      setFlex(stamped);
      a.setLastFlex(stamped);
      await search(q.depart);
    } catch (e) {
      setError((e as Error).message);
      setLoading("");
    }
  }

  useEffect(() => {
    if (flex && !results) search(trip.startDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cheapestDay = flex?.days.filter((d) => d.cheapest != null).sort((x, y) => x.cheapest! - y.cheapest!)[0];
  const saving = flex?.basePrice != null && cheapestDay?.cheapest != null ? flex.basePrice - cheapestDay.cheapest : 0;
  const maxPrice = Math.max(...(flex?.days.map((d) => d.cheapest ?? 0) ?? [0]));
  const demo = flex?.demo || results?.demo;

  function save(r: FlightResult) {
    a.addOption({
      kind: "flight",
      title: `${r.airline}${r.stops === 0 ? " direct" : ""}`,
      price: r.price,
      link: r.link,
      flight: {
        from: q.from,
        to: q.to,
        departDate: r.departDate,
        returnDate: r.returnDate,
        airline: r.airline,
        outbound: r.outbound,
        stops: r.stops,
        durationMins: r.durationMins,
      },
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="text-lg font-bold">Find flights</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="From" maxLength={3} value={q.from} onChange={(e) => setQ({ ...q, from: e.target.value.toUpperCase() })} />
          <Field label="To" maxLength={3} value={q.to} onChange={(e) => setQ({ ...q, to: e.target.value.toUpperCase() })} />
          <Field label="Leave" type="date" value={q.depart} onChange={(e) => setQ({ ...q, depart: e.target.value })} />
          <Field label={`Back (${tripLen} nights)`} type="date" value={ret} disabled />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={checkDates} disabled={!!loading}>
            {loading === "flex" ? "Checking 7 days…" : "Search ± 3 days"}
          </Button>
          <Button variant="soft" onClick={() => search()} disabled={!!loading}>
            {loading === "search" ? "Searching…" : "Just these dates"}
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted">
          Prices are round trip for {trip.travellers} {trip.travellers === 1 ? "person" : "people"}, keeping the trip at {tripLen} nights.
        </p>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </Card>

      {demo && (
        <p className="rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
          Sample prices: live flight search switches on once the SerpApi key is added.
        </p>
      )}

      {flex && (
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">Cheapest by departure day</h2>
            {flex.at && (
              <span className="text-xs text-muted">
                checked {new Date(flex.at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}
              </span>
            )}
          </div>
          {saving > 0 && cheapestDay && (
            <div className="mt-2 rounded-xl bg-good-soft px-3 py-2 text-sm text-good">
              <strong>
                Leave {fmtDay(cheapestDay.departDate)}
                {cheapestDay.returnDate && `, back ${fmtDay(cheapestDay.returnDate)}`}
              </strong>{" "}
              and save {fmtMoney(saving, flex.currency)} compared with your dates.
            </div>
          )}
          {saving <= 0 && flex.basePrice != null && (
            <div className="mt-2 rounded-xl bg-brand-soft px-3 py-2 text-sm text-brand">Your dates are already the cheapest nearby.</div>
          )}
          <div className="mt-3 grid grid-cols-7 items-end gap-1">
            {flex.days.map((d) => {
              const isBase = d.departDate === trip.startDate;
              const isBest = d.departDate === cheapestDay?.departDate;
              const isSel = d.departDate === q.depart && results;
              const h = d.cheapest ? Math.max(18, (d.cheapest / maxPrice) * 96) : 6;
              return (
                <button
                  key={d.departDate}
                  disabled={d.cheapest == null}
                  onClick={() => search(d.departDate)}
                  className={`flex flex-col items-center gap-1 rounded-lg p-1 ${isSel ? "bg-brand-soft" : ""}`}
                  title={d.airline}
                >
                  <span className={`text-[11px] font-semibold sm:text-xs ${isBest ? "text-good" : ""}`}>
                    {d.cheapest != null ? fmtMoney(d.cheapest, flex.currency) : "–"}
                  </span>
                  <span
                    className={`w-full rounded-md ${isBest ? "bg-good" : isBase ? "bg-brand" : "bg-line"}`}
                    style={{ height: h }}
                  />
                  <span className="text-[11px] leading-tight text-muted sm:text-xs">
                    {fmtDay(d.departDate).split(" ").slice(0, 2).join(" ")}
                  </span>
                  {isBase && <span className="text-[10px] font-semibold text-brand">yours</span>}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">Tap a day to see its flights.</p>
        </Card>
      )}

      {results && (
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">
              {fmtDay(q.depart)} – {fmtDay(ret)}
            </h2>
            {results.insights?.level && <Pill tone={results.insights.level === "low" ? "good" : "warn"}>Prices are {results.insights.level}</Pill>}
          </div>
          {results.results.length === 0 && <p className="mt-2 text-sm text-muted">No flights found for these dates.</p>}
          <ul className="mt-2 divide-y divide-line">
            {results.results.slice(0, 12).map((r, i) => {
              const saved = trip.options.some(
                (o) => o.kind === "flight" && o.flight?.departDate === r.departDate && o.flight.outbound === r.outbound && o.price === r.price,
              );
              return (
                <li key={i} className="flex items-center gap-3 py-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.airlineLogo ? <img src={r.airlineLogo} alt="" className="h-7 w-7 rounded" /> : <span className="h-7 w-7 rounded bg-brand-soft" />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{r.airline}</div>
                    <div className="text-sm text-muted">
                      {r.outbound} · {r.stops === 0 ? "direct" : `${r.stops} stop`} · {fmtDuration(r.durationMins)}
                    </div>
                  </div>
                  <div className="font-bold">{fmtMoney(r.price, results.currency)}</div>
                  <Button variant={saved ? "ghost" : "soft"} disabled={saved} onClick={() => save(r)}>
                    {saved ? "Saved" : "Save"}
                  </Button>
                </li>
              );
            })}
          </ul>
          {results.results[0] && (
            <a href={results.results[0].link} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-brand">
              See these on Google Flights ↗
            </a>
          )}
        </Card>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Saved flights</h2>
        <Button variant="ghost" onClick={() => setManual((m) => !m)}>+ Add one I found</Button>
      </div>
      {manual && <ManualFlight {...a} onDone={() => setManual(false)} />}
      <OptionList {...a} kind="flight" empty="Save flights from the search above, or add ones you found elsewhere." />
    </div>
  );
}

function ManualFlight(a: TripActions & { onDone: () => void }) {
  const [f, setF] = useState({ title: "", price: "", link: "", depart: a.trip.startDate, notes: "" });
  return (
    <Card>
      <form
        className="grid grid-cols-2 gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const p = parseFloat(f.price.replace(/[^0-9.]/g, ""));
          a.addOption({
            kind: "flight",
            title: f.title || "Flight",
            price: Number.isFinite(p) ? p : undefined,
            link: f.link || undefined,
            notes: f.notes || undefined,
            flight: {
              from: a.trip.origin,
              to: a.trip.destAirport,
              departDate: f.depart,
              returnDate: addDays(f.depart, nightsBetween(a.trip.startDate, a.trip.endDate)),
              airline: f.title,
              outbound: "",
              stops: 0,
              durationMins: 0,
            },
          });
          a.onDone();
        }}
      >
        <Field className="col-span-2" label="Airline / description" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="BA 08:15 from Gatwick" />
        <Field label={`Total price (${a.trip.currency})`} inputMode="decimal" required value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
        <Field label="Leave" type="date" value={f.depart} onChange={(e) => setF({ ...f, depart: e.target.value })} />
        <Field className="col-span-2" label="Link" type="url" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
        <div className="col-span-2 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={a.onDone}>Cancel</Button>
          <Button type="submit">Save flight</Button>
        </div>
      </form>
    </Card>
  );
}

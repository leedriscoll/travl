"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteTrip } from "@/lib/store";
import { addDays, fmtDay, fmtMoney, fmtShort, todayIso } from "@/lib/dates";
import { cell, tripDates } from "@/lib/plan";
import { ALL_HOME, HOME_AIRPORTS, airportName } from "@/lib/airports";
import { googleFlightsUrl } from "@/lib/links";
import type { GridCell } from "@/lib/types";
import type { TripActions } from "./TripView";
import { Field } from "./ui";

export type AirportFilter = "all" | "local" | "london";
export const FILTERS: { id: AirportFilter; label: string }[] = [
  { id: "all", label: "Any home airport" },
  { id: "local", label: "Bristol or Cardiff" },
  { id: "london", label: "London" },
];
export function filterOrigins(origins: string[], f: AirportFilter) {
  if (f === "all") return origins;
  return origins.filter((o) => HOME_AIRPORTS.find((a) => a.code === o)?.group === f);
}

export function checkedAt(iso: string) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === new Date().toDateString() ? `${time} today` : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${time}`;
}

export function FlightsTab(a: TripActions) {
  const { trip } = a;
  const [filter, setFilter] = useState<AirportFilter>("all");
  const [sel, setSel] = useState<{ origin: string; date: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const dates = tripDates(trip);
  const origins = filterOrigins(trip.origins, filter);
  const cur = trip.currency;
  const priced = (trip.grid?.cells ?? []).filter((c) => c.price != null && origins.includes(c.origin) && dates.includes(c.date));
  const best = priced.reduce<GridCell | null>((m, c) => (!m || c.price! < m.price! ? c : m), null);
  const dayLow = new Map(dates.map((d) => [d, Math.min(...priced.filter((c) => c.date === d).map((c) => c.price!))]));
  const centreLow = dayLow.get(trip.centerDate);
  const chosen = sel ? cell(trip, sel.origin, sel.date) : best;

  return (
    <>
      {editing ? (
        <EditTrip {...a} onDone={() => setEditing(false)} />
      ) : (
        <>
          {best && (
            <div className="tip">
              <b>
                Cheapest flight: {fmtDay(best.date)} from {airportName(best.origin)}, {fmtMoney(best.price, cur)}.
              </b>{" "}
              {best.date !== trip.centerDate && centreLow != null && Number.isFinite(centreLow) && centreLow > best.price! && (
                <>
                  That&apos;s {fmtMoney(centreLow - best.price!, cur)} less than the cheapest on {fmtShort(trip.centerDate, { weekday: "long" })}.
                </>
              )}
            </div>
          )}
          <div className="chips" style={{ marginBottom: 10 }}>
            {FILTERS.map((f) => (
              <button key={f.id} className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                {f.label}
              </button>
            ))}
          </div>
          <div className="wide">
            <div>
              {a.gridBusy && !trip.grid && <p className="muted">Checking {dates.length} days of flights from {trip.origins.length} airports…</p>}
              {a.gridError && <p className="err">{a.gridError}</p>}
              {trip.grid && (
                <>
                  <div className="gridwrap">
                    <table className="g">
                      <thead>
                        <tr>
                          <th className="ap" />
                          {dates.map((d) => (
                            <th key={d}>
                              <b>{fmtShort(d, { weekday: "short" })}</b>
                              {fmtShort(d, { day: "numeric", month: "short" })}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {origins.map((o) => (
                          <tr key={o}>
                            <th className="ap">
                              {o}
                              <small>{airportName(o)}</small>
                            </th>
                            {dates.map((d) => {
                              const c = cell(trip, o, d);
                              if (c?.price == null)
                                return (
                                  <td key={d}>
                                    <span className="none">–</span>
                                  </td>
                                );
                              const cls = c === best ? "best" : c.price === dayLow.get(d) ? "low" : "";
                              const on = chosen?.origin === o && chosen?.date === d;
                              return (
                                <td key={d}>
                                  <button className={cls} aria-pressed={on} onClick={() => setSel({ origin: o, date: d })} aria-label={`${airportName(o)}, ${fmtDay(d)}: ${fmtMoney(c.price, cur)}`}>
                                    {fmtMoney(c.price, cur)}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="legend">
                    <span>
                      <i style={{ background: "var(--good)" }} />
                      Cheapest overall
                    </span>
                    <span>
                      <i style={{ background: "var(--accs)" }} />
                      Cheapest that day
                    </span>
                    <span>– no flight found</span>
                  </div>
                  <p className="muted">
                    Return for {trip.travellers === 2 ? "both of you" : trip.travellers}, back {trip.nights} nights later. Checked {checkedAt(trip.grid.at)}.{" "}
                    <button className="btn ghost sm" style={{ padding: 0, minHeight: 0, color: "var(--acc)" }} disabled={a.gridBusy} onClick={a.refreshGrid}>
                      {a.gridBusy ? "Checking…" : "Check again"}
                    </button>
                  </p>
                  {trip.grid.demo && <p className="note">Sample prices: real fares switch on once the flight search key is added.</p>}
                </>
              )}
            </div>
            <div>
              {chosen?.price != null && (
                <>
                  <h3 style={{ marginTop: 4 }}>
                    {airportName(chosen.origin)} · {fmtDay(chosen.date)}
                  </h3>
                  <div className="card fl">
                    <div>
                      <b>{chosen.airline}</b>
                      <br />
                      <span className="muted">
                        Out {fmtDay(chosen.date)}
                        {chosen.outbound ? ` · ${chosen.outbound}` : ""}
                        {chosen.stops ? ` · ${chosen.stops} stop${chosen.stops > 1 ? "s" : ""}` : " · direct"}
                        <br />
                        Back {fmtDay(addDays(chosen.date, trip.nights))}
                      </span>
                    </div>
                    <div className="price" style={{ fontSize: 26 }}>{fmtMoney(chosen.price, cur)}</div>
                    <div style={{ gridColumn: "1/3", display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button className="btn sm" onClick={() => a.go(trip.stays.length ? "combos" : "stays")}>
                        {trip.stays.length ? "See trip totals" : "Add a stay"}
                      </button>
                      <a
                        className="btn alt sm"
                        target="_blank"
                        rel="noreferrer"
                        href={googleFlightsUrl({ from: chosen.origin, to: trip.destAirport, depart: chosen.date, ret: addDays(chosen.date, trip.nights), adults: trip.travellers, currency: cur })}
                      >
                        Google Flights ↗
                      </a>
                    </div>
                  </div>
                </>
              )}
              <p style={{ marginTop: 16 }}>
                <button className="btn alt sm" onClick={() => setEditing(true)}>Change dates or airports</button>
              </p>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function EditTrip(a: TripActions & { onDone: () => void }) {
  const router = useRouter();
  const { trip } = a;
  const [f, setF] = useState({
    name: trip.name,
    destination: trip.destination,
    destAirport: trip.destAirport,
    centerDate: trip.centerDate,
    flex: trip.flex,
    nights: trip.nights,
    travellers: trip.travellers,
  });
  const [origins, setOrigins] = useState(trip.origins);
  const [error, setError] = useState("");
  const num = (k: "flex" | "nights" | "travellers") => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: Number(e.target.value) });

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[A-Za-z]{3}$/.test(f.destAirport)) return setError("The airport needs its 3-letter code.");
    const nextOrigins = ALL_HOME.filter((c) => origins.includes(c));
    const searchChanged =
      f.destAirport.toUpperCase() !== trip.destAirport ||
      f.centerDate !== trip.centerDate ||
      f.flex !== trip.flex ||
      f.nights !== trip.nights ||
      f.travellers !== trip.travellers ||
      nextOrigins.join() !== trip.origins.join();
    a.mutate((t) => {
      Object.assign(t, { ...f, destAirport: f.destAirport.toUpperCase(), origins: nextOrigins });
      // Different search: old prices no longer apply, so check again.
      if (searchChanged) delete t.grid;
    });
    a.onDone();
  }

  async function remove() {
    if (!confirm(`Delete ${trip.name}, its stays and shortlist? This can't be undone.`)) return;
    await deleteTrip(trip.id);
    router.push("/");
  }

  return (
    <form className="card form" onSubmit={save} style={{ maxWidth: 640 }}>
      <h3 style={{ margin: 0 }}>Trip details</h3>
      <div className="row2">
        <Field label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Field label="Fly into (code)" maxLength={3} value={f.destAirport} onChange={(e) => setF({ ...f, destAirport: e.target.value.toUpperCase() })} />
      </div>
      <Field label="Where (for photos and things to do)" value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value })} />
      <div className="row2">
        <Field label="Leave around" type="date" min={todayIso()} value={f.centerDate} onChange={(e) => setF({ ...f, centerDate: e.target.value })} />
        <label className="f">
          Flexible by
          <select value={f.flex} onChange={num("flex")}>
            <option value={2}>±2 days</option>
            <option value={1}>±1 day</option>
            <option value={0}>Exact date</option>
          </select>
        </label>
      </div>
      <div className="row2">
        <Field label="Nights" type="number" min={1} max={30} value={f.nights} onChange={num("nights")} />
        <Field label="Travellers" type="number" min={1} max={9} value={f.travellers} onChange={num("travellers")} />
      </div>
      <div className="chips">
        {HOME_AIRPORTS.map((ap) => (
          <button
            type="button"
            key={ap.code}
            className="chip"
            aria-pressed={origins.includes(ap.code)}
            onClick={() => setOrigins((o) => (o.includes(ap.code) ? (o.length > 1 ? o.filter((c) => c !== ap.code) : o) : [...o, ap.code]))}
          >
            {ap.name}
          </button>
        ))}
      </div>
      {f.nights !== trip.nights && trip.stays.length > 0 && (
        <p className="note" style={{ margin: 0 }}>Stay prices were entered for {trip.nights} nights. Update them on Stays after changing this.</p>
      )}
      {error && <p className="err">{error}</p>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" type="submit">Save</button>
          <button className="btn alt" type="button" onClick={a.onDone}>Cancel</button>
        </div>
        <button className="btn ghost" type="button" onClick={remove} style={{ color: "var(--bad)" }}>Delete trip</button>
      </div>
    </form>
  );
}

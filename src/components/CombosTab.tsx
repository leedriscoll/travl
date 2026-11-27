"use client";

import { useState } from "react";
import { addDays, fmtDay, fmtMoney } from "@/lib/dates";
import { combos } from "@/lib/plan";
import { airportName } from "@/lib/airports";
import { sceneFor, STAY_SCENES } from "@/lib/scene";
import type { TripActions } from "./TripView";
import { FILTERS, filterOrigins, type AirportFilter } from "./FlightsTab";
import { Photo } from "./ui";

export const span = (date: string, nights: number) => `${fmtDay(date)} – ${fmtDay(addDays(date, nights))}`;

export function CombosTab(a: TripActions) {
  const { trip } = a;
  const [filter, setFilter] = useState<AirportFilter>("all");
  const cur = trip.currency;
  const list = combos(trip, filterOrigins(trip.origins, filter));
  const best = list[0];
  const max = Math.max(...list.map((c) => c.total));
  const cheapestFlight = Math.min(...(trip.grid?.cells ?? []).filter((c) => trip.origins.includes(c.origin)).map((c) => c.price ?? Infinity));

  if (!trip.stays.length)
    return (
      <div className="card empty">
        <p style={{ marginTop: 0 }}>Add a stay or two with their prices, and every flight and stay that line up appear here, cheapest whole trip first.</p>
        <button className="btn" onClick={() => a.go("stays")}>Add a stay</button>
      </div>
    );
  if (!trip.grid) return <p className="muted">{a.gridBusy ? "Checking flights…" : "Flights haven't been checked yet."}</p>;

  return (
    <>
      {best && (
        <div className="card topc">
          <Photo kind={sceneFor(best.stay.name, STAY_SCENES)} src={best.stay.image} w={800} />
          <div className="in">
            <span className="tag g">Cheapest whole trip</span>
            <div className="big" style={{ marginTop: 8 }}>{fmtMoney(best.total, cur)}</div>
            <p style={{ margin: "8px 0 0", fontSize: 14 }}>
              <b>{span(best.date, trip.nights)}</b>
              <br />
              Fly from {airportName(best.origin)} · stay at {best.stay.name}
              <br />
              <span className="muted">
                {fmtMoney(best.flight.price, cur)} flights + {fmtMoney(best.stayPrice, cur)} stay
                {trip.travellers > 1 ? ` · ${fmtMoney(Math.round(best.total / trip.travellers), cur)} each` : ""}
              </span>
            </p>
          </div>
        </div>
      )}
      <div className="chips">
        {FILTERS.map((f) => (
          <button key={f.id} className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      {filter === "all" && best && best.flight.price! > cheapestFlight && (
        <p className="muted" style={{ margin: "10px 0 0" }}>
          The cheapest flight on its own ({fmtMoney(cheapestFlight, cur)}) isn&apos;t in the cheapest trip: the stays cost more that day.
        </p>
      )}
      {!list.length && <p className="muted">No flights from these airports line up with your stays&apos; arrival days.</p>}
      <div>
        {list.map((c, n) => {
          const saved = trip.shortlist.some((x) => x.key === c.key);
          return (
            <div className="combo" key={c.key}>
              <div className="thumb">
                <Photo kind={sceneFor(c.stay.name, STAY_SCENES)} src={c.stay.image} w={200} />
                <b>{n + 1}</b>
              </div>
              <div className="what">
                <b>{span(c.date, trip.nights)}</b>
                <br />
                {airportName(c.origin)} · {c.stay.name}
              </div>
              <span className="sb" title={`Flight ${fmtMoney(c.flight.price, cur)}, stay ${fmtMoney(c.stayPrice, cur)}`}>
                <span style={{ display: "flex", width: `${(c.total / max) * 100}%` }}>
                  <i className="f" style={{ width: `${(c.flight.price! / c.total) * 100}%` }} />
                  <i className="s" style={{ flex: 1 }} />
                </span>
              </span>
              <div className="tot">
                <span className="price">{fmtMoney(c.total, cur)}</span>
                <small className={n ? "" : "g"}>{n ? `+${fmtMoney(c.total - best.total, cur)}` : "Cheapest"}</small>
              </div>
              <div className="act">
                <span className="muted">
                  Flight {fmtMoney(c.flight.price, cur)} · Stay {fmtMoney(c.stayPrice, cur)}
                </span>
                <button
                  className={`btn sm ${saved ? "alt" : ""}`}
                  onClick={() =>
                    a.mutate((t) => {
                      if (t.shortlist.some((x) => x.key === c.key)) t.shortlist = t.shortlist.filter((x) => x.key !== c.key);
                      else t.shortlist.push({ key: c.key, addedBy: a.user || undefined, addedAt: new Date().toISOString() });
                    })
                  }
                >
                  {saved ? "✓ Shortlisted" : "Shortlist"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="legend" style={{ marginTop: 10 }}>
        <span>
          <i style={{ background: "var(--acc)" }} />
          Flight
        </span>
        <span>
          <i style={{ background: "var(--coral)" }} />
          Stay
        </span>
        <span>Each row uses the cheapest flight that day from the airports picked above.</span>
      </div>
    </>
  );
}

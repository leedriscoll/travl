"use client";

import { addDays, fmtDay, fmtMoney } from "@/lib/dates";
import { fromKey } from "@/lib/plan";
import { airportName } from "@/lib/airports";
import { googleFlightsUrl } from "@/lib/links";
import { sceneFor, STAY_SCENES } from "@/lib/scene";
import type { TripActions } from "./TripView";
import { span } from "./CombosTab";
import { Avatar, Photo } from "./ui";

export function ShortlistTab(a: TripActions) {
  const { trip, user } = a;
  const cur = trip.currency;
  const items = trip.shortlist
    .map((x) => ({ ...x, c: fromKey(trip, x.key) }))
    .filter((x) => x.c)
    .sort((x, y) => x.c!.total - y.c!.total);
  const pickers = (key: string) => Object.entries(trip.favourites).filter(([, k]) => k === key).map(([n]) => n);
  const booked = trip.booked ? fromKey(trip, trip.booked) : null;
  const stale = trip.shortlist.length - items.length;

  return (
    <>
      {booked ? (
        <div className="book">
          <h4>Booking this one: {fmtMoney(booked.total, cur)}</h4>
          <ol>
            <li>
              Book the {booked.flight.airline} flight from {airportName(booked.origin)}, {span(booked.date, trip.nights)}:{" "}
              <a
                href={googleFlightsUrl({ from: booked.origin, to: trip.destAirport, depart: booked.date, ret: addDays(booked.date, trip.nights), adults: trip.travellers, currency: cur })}
                target="_blank"
                rel="noreferrer"
              >
                open ↗
              </a>{" "}
              (was {fmtMoney(booked.flight.price, cur)})
            </li>
            <li>
              Book {booked.stay.name}, arriving {fmtDay(booked.date)} for {trip.nights} nights
              {booked.stay.url && (
                <>
                  :{" "}
                  <a href={booked.stay.url} target="_blank" rel="noreferrer">
                    open ↗
                  </a>
                </>
              )}{" "}
              (was {fmtMoney(booked.stayPrice, cur)})
            </li>
            <li>
              Car hire at {trip.destAirport || "the airport"}:{" "}
              <button className="btn ghost sm" style={{ padding: 0, minHeight: 0, color: "var(--acc)", fontSize: 14 }} onClick={() => a.go("explore")}>
                see Explore
              </button>
            </li>
          </ol>
          <button
            className="btn sm alt"
            style={{ marginTop: 8, background: "#fff" }}
            onClick={() =>
              a.mutate((t) => {
                delete t.booked;
              })
            }
          >
            Change our minds
          </button>
        </div>
      ) : (
        <p className="muted" style={{ marginTop: 0 }}>
          Both of you add from Combos. Each marks a favourite, then pick one to book. Nothing is booked for you.
        </p>
      )}
      {stale > 0 && (
        <p className="note">
          {stale} shortlisted {stale === 1 ? "trip has" : "trips have"} no price any more (the dates, flights or stay changed).
        </p>
      )}
      <div className="sl">
        {items.map((x) => {
          const c = x.c!;
          const picks = pickers(x.key);
          const mine = user && trip.favourites[user] === x.key;
          const others = picks.filter((n) => n !== user);
          return (
            <div key={x.key} className={`card sli ${trip.booked === x.key ? "pick" : ""}`}>
              <Photo kind={sceneFor(c.stay.name, STAY_SCENES)} src={c.stay.image} w={700} />
              <div className="in">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div className="price" style={{ fontSize: 28 }}>{fmtMoney(c.total, cur)}</div>
                  {x.addedBy && <span className="tag">added by {x.addedBy}</span>}
                </div>
                <p style={{ margin: "6px 0 10px", fontSize: 14 }}>
                  <b>{span(c.date, trip.nights)}</b>
                  <br />
                  <span className="muted">
                    {airportName(c.origin)} · {c.flight.airline} · {fmtMoney(c.flight.price, cur)}
                    <br />
                    {c.stay.name} · {fmtMoney(c.stayPrice, cur)}
                  </span>
                </p>
                <div className="favs">
                  {user && (
                    <button
                      className="fav"
                      aria-pressed={!!mine}
                      onClick={() =>
                        a.mutate((t) => {
                          if (t.favourites[user] === x.key) delete t.favourites[user];
                          else t.favourites[user] = x.key;
                        })
                      }
                    >
                      <Avatar name={user} />
                      {mine ? "♥ My pick" : "♡ Make this my pick"}
                    </button>
                  )}
                  {others.map((n) => (
                    <span key={n} className="picked">
                      <Avatar name={n} />♥ {n}&apos;s pick
                    </span>
                  ))}
                </div>
                {picks.length >= 2 && (
                  <p style={{ margin: "8px 0 0" }}>
                    <span className="tag g">You both like this one</span>
                  </p>
                )}
                <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                  <button
                    className="btn sm"
                    onClick={() => {
                      a.mutate((t) => {
                        t.booked = x.key;
                      });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Book this one
                  </button>
                  <button
                    className="btn sm alt"
                    onClick={() =>
                      a.mutate((t) => {
                        t.shortlist = t.shortlist.filter((s) => s.key !== x.key);
                        if (t.booked === x.key) delete t.booked;
                        for (const [n, k] of Object.entries(t.favourites)) if (k === x.key) delete t.favourites[n];
                      })
                    }
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {!items.length && (
          <div className="card empty">
            <p style={{ marginTop: 0 }}>Nothing here yet.</p>
            <button className="btn" onClick={() => a.go("combos")}>Pick from Combos</button>
          </div>
        )}
      </div>
    </>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icon, Photo, Shell } from "@/components/ui";
import { listTrips, subscribe } from "@/lib/store";
import { useCurrentUser } from "@/lib/user";
import { fmtDay, fmtMoney } from "@/lib/dates";
import { combos } from "@/lib/plan";
import { destinationScene } from "@/lib/scene";
import type { Trip } from "@/lib/types";

export default function Home() {
  const { user } = useCurrentUser();
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => listTrips().then(setTrips).catch((e) => setError(e.message)), []);

  useEffect(() => {
    load();
    return subscribe(load);
  }, [load]);

  return (
    <Shell
      people={user ? [user] : []}
      side={
        <>
          <Link href="/" aria-current="true">
            <Icon k="trips" />
            <span>Trips</span>
          </Link>
          <Link href="/new">
            <Icon k="start" />
            <span>New trip</span>
          </Link>
        </>
      }
    >
      <div className="hero tall">
        <Photo kind="faro" />
        <div className="hc">
          <h1>Where next?</h1>
          <p>{user ? `Plan it together, ${user}` : "Plan it together"}</p>
        </div>
      </div>
      <div className="sheet">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <h2 className="sec" style={{ margin: 0 }}>Your trips</h2>
          <Link href="/new" className="btn sm">+ New trip</Link>
        </div>
        {error && <p className="err">{error}</p>}
        {trips?.length === 0 && (
          <div className="card empty">
            <p style={{ marginTop: 0 }}>No trips yet. Start with a place in mind, or let Travl find somewhere cheap for your dates.</p>
            <Link href="/new" className="btn">Plan a trip</Link>
          </div>
        )}
        <div className="trips">
          {trips?.map((t) => {
            const best = combos(t)[0];
            const cheapestFlight = Math.min(...(t.grid?.cells ?? []).map((c) => c.price ?? Infinity));
            return (
              <Link key={t.id} href={`/trip/${t.id}`} className="tcard">
                <Photo kind={destinationScene(t.destination, t.destAirport)} q={t.destination} w={700} />
                <div className="in">
                  <div>
                    <b>{t.name}</b>
                    <span className="muted">
                      Around {fmtDay(t.centerDate)} · {t.nights} nights
                    </span>
                  </div>
                  {best ? (
                    <div style={{ textAlign: "right" }}>
                      <div className="price">{fmtMoney(best.total, t.currency)}</div>
                      <span className="muted">whole trip</span>
                    </div>
                  ) : Number.isFinite(cheapestFlight) ? (
                    <div style={{ textAlign: "right" }}>
                      <div className="price">{fmtMoney(cheapestFlight, t.currency)}</div>
                      <span className="muted">flights from</span>
                    </div>
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}

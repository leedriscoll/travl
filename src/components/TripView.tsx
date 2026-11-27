"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getTrip, subscribe, updateTrip } from "@/lib/store";
import { useCurrentUser } from "@/lib/user";
import { fmtDay, fmtMoney } from "@/lib/dates";
import { combos } from "@/lib/plan";
import { airportName } from "@/lib/airports";
import { destinationScene } from "@/lib/scene";
import type { GridResponse, Trip } from "@/lib/types";
import { Icon, People, Photo, Shell } from "./ui";
import { FlightsTab } from "./FlightsTab";
import { StaysTab } from "./StaysTab";
import { CombosTab } from "./CombosTab";
import { ShortlistTab } from "./ShortlistTab";
import { ExploreTab } from "./ExploreTab";

const TABS = [
  { id: "flights", label: "Flights" },
  { id: "stays", label: "Stays" },
  { id: "combos", label: "Combos" },
  { id: "shortlist", label: "Shortlist" },
  { id: "explore", label: "Explore" },
] as const;
export type TabId = (typeof TABS)[number]["id"];

export interface TripActions {
  trip: Trip;
  user: string;
  mutate: (change: (t: Trip) => void) => void;
  go: (t: TabId) => void;
  refreshGrid: () => void;
  gridBusy: boolean;
  gridError: string;
}

/** Everyone who has touched the trip, so both of you show in the corner. */
function peopleOf(t: Trip, me: string) {
  const s = new Set<string>();
  if (me) s.add(me);
  t.stays.forEach((x) => x.addedBy && s.add(x.addedBy));
  t.shortlist.forEach((x) => x.addedBy && s.add(x.addedBy));
  Object.keys(t.favourites).forEach((n) => s.add(n));
  return [...s];
}

export function TripView({ id }: { id: string }) {
  const { user } = useCurrentUser();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [tab, setTab] = useState<TabId | null>(null);
  const [error, setError] = useState("");
  const [gridBusy, setGridBusy] = useState(false);
  const [gridError, setGridError] = useState("");
  const autoChecked = useRef(false);

  const load = useCallback(() => getTrip(id).then(setTrip).catch((e) => setError(e.message)), [id]);
  useEffect(() => {
    load();
    return subscribe(load);
  }, [load]);

  const go = useCallback((t: TabId) => {
    setTab(t);
    history.replaceState(null, "", `#${t}`);
    window.scrollTo({ top: 0 });
  }, []);

  // Start on the tab in the link, else Combos once there's something to combine, else Flights.
  useEffect(() => {
    if (!trip || tab) return;
    const h = window.location.hash.slice(1) as TabId;
    setTab(TABS.some((t) => t.id === h) ? h : trip.stays.length && trip.grid ? "combos" : "flights");
  }, [trip, tab]);

  const mutate = useCallback(
    (change: (t: Trip) => void) => {
      // Optimistic update, then write against the freshest copy.
      setTrip((t) => {
        if (!t) return t;
        const copy: Trip = structuredClone(t);
        change(copy);
        return copy;
      });
      updateTrip(id, change).catch((e) => setError(e.message));
    },
    [id],
  );

  const refreshGrid = useCallback(async () => {
    if (!trip) return;
    setGridBusy(true);
    setGridError("");
    try {
      const qs = new URLSearchParams({
        to: trip.destAirport,
        center: trip.centerDate,
        flex: String(trip.flex),
        nights: String(trip.nights),
        adults: String(trip.travellers),
        currency: trip.currency,
        origins: trip.origins.join(","),
      });
      const res = await fetch(`/api/grid?${qs}`);
      const body: GridResponse & { error?: string } = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Flight search failed.");
      mutate((t) => {
        t.grid = { at: new Date().toISOString(), demo: body.demo, currency: body.currency, cells: body.cells };
      });
    } catch (e) {
      setGridError((e as Error).message);
    }
    setGridBusy(false);
  }, [trip, mutate]);

  // A new trip (or one whose dates changed) has no prices yet: check them straight away.
  useEffect(() => {
    if (trip && !trip.grid && !gridBusy && !autoChecked.current) {
      autoChecked.current = true;
      refreshGrid();
    }
    if (trip?.grid) autoChecked.current = false;
  }, [trip, gridBusy, refreshGrid]);

  if (trip === undefined || (trip && !tab)) return <Shell><p className="pad muted">Loading…</p></Shell>;
  if (trip === null)
    return (
      <Shell>
        <div className="card empty" style={{ margin: 18 }}>
          <p>That trip doesn&apos;t exist any more.</p>
          <Link href="/" className="btn">Back to trips</Link>
        </div>
      </Shell>
    );

  const me = user ?? "";
  const people = peopleOf(trip, me);
  const a: TripActions = { trip, user: me, mutate, go, refreshGrid, gridBusy, gridError };
  const best = combos(trip)[0];
  const end = (iso: string) => fmtDay(iso);
  const sub = `${trip.destAirport ? `${trip.destAirport} · ` : ""}around ${end(trip.centerDate)}${trip.flex ? ` ±${trip.flex} day${trip.flex > 1 ? "s" : ""}` : ""} · ${trip.nights} nights · ${trip.travellers === 2 ? "2 of you" : `${trip.travellers} travellers`}`;

  const tabButtons = TABS.map((t) => (
    <button key={t.id} onClick={() => go(t.id)} aria-current={tab === t.id}>
      <Icon k={t.id} />
      <span>{t.label}</span>
    </button>
  ));

  return (
    <Shell
      people={people}
      side={
        <>
          <Link href="/">
            <Icon k="trips" />
            <span>All trips</span>
          </Link>
          {tabButtons}
          {best && (
            <div className="tot">
              <div className="muted" style={{ fontWeight: 600 }}>Cheapest trip</div>
              <div className="price">{fmtMoney(best.total, trip.currency)}</div>
              <div className="muted">
                {fmtDay(best.date)} · {airportName(best.origin)}
              </div>
            </div>
          )}
        </>
      }
      nav={tabButtons}
    >
      <div className="hero">
        <Photo kind={destinationScene(trip.destination, trip.destAirport)} q={trip.destination} w={1400} />
        <div className="tb">
          <Link href="/" className="glass">‹ Trips</Link>
          <People names={people} />
        </div>
        <div className="hc">
          <h2>{trip.name}</h2>
          <p>{sub}</p>
        </div>
      </div>
      <div className="sheet">
        {error && <p className="err">{error}</p>}
        {tab === "flights" && <FlightsTab {...a} />}
        {tab === "stays" && <StaysTab {...a} />}
        {tab === "combos" && <CombosTab {...a} />}
        {tab === "shortlist" && <ShortlistTab {...a} />}
        {tab === "explore" && <ExploreTab {...a} />}
      </div>
    </Shell>
  );
}

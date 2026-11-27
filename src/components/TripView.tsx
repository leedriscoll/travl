"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { deleteTrip, getTrip, newId, subscribe, updateTrip } from "@/lib/store";
import { useCurrentUser } from "@/lib/user";
import { fmtDay, fmtMoney, nightsBetween } from "@/lib/dates";
import { byKind, combos, planTotal } from "@/lib/plan";
import type { OptionKind, Trip, TripOption } from "@/lib/types";
import { OptionCard } from "./OptionCard";
import { FlightsTab } from "./FlightsTab";
import { ExploreTab } from "./ExploreTab";
import { Button, Card, Field, Pill } from "./ui";
import { useRouter } from "next/navigation";

const TABS = [
  { id: "plan", label: "Plan", icon: "★" },
  { id: "flights", label: "Flights", icon: "✈" },
  { id: "stays", label: "Stays", icon: "⌂" },
  { id: "explore", label: "Explore", icon: "◎" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export interface TripActions {
  trip: Trip;
  user: string;
  addOption: (o: Omit<TripOption, "id" | "addedAt" | "addedBy">) => void;
  changeOption: (id: string, change: (o: TripOption) => void) => void;
  removeOption: (id: string) => void;
  chooseOption: (id: string) => void;
  setLastFlex: (f: NonNullable<Trip["lastFlex"]>) => void;
}

export function TripView({ id }: { id: string }) {
  const router = useRouter();
  const { user } = useCurrentUser();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [tab, setTab] = useState<TabId>("plan");
  const [error, setError] = useState("");

  const load = useCallback(() => getTrip(id).then(setTrip).catch((e) => setError(e.message)), [id]);
  useEffect(() => {
    load();
    return subscribe(load);
  }, [load]);

  useEffect(() => {
    const h = window.location.hash.slice(1) as TabId;
    if (TABS.some((t) => t.id === h)) setTab(h);
  }, []);
  const go = (t: TabId) => {
    setTab(t);
    history.replaceState(null, "", `#${t}`);
    window.scrollTo({ top: 0 });
  };

  const mutate = (change: (t: Trip) => void) => {
    // Optimistic update, then write against the freshest copy.
    setTrip((t) => {
      if (!t) return t;
      const copy: Trip = structuredClone(t);
      change(copy);
      return copy;
    });
    updateTrip(id, change).catch((e) => setError(e.message));
  };

  if (trip === undefined) return <p className="text-muted">Loading…</p>;
  if (trip === null)
    return (
      <Card>
        <p>That trip doesn&apos;t exist any more.</p>
        <Link href="/" className="font-semibold text-brand">Back to trips</Link>
      </Card>
    );

  const me = user ?? "";
  const actions: TripActions = {
    trip,
    user: me,
    addOption: (o) =>
      mutate((t) => {
        t.options.push({ ...o, id: newId(), addedAt: new Date().toISOString(), addedBy: me });
      }),
    changeOption: (oid, change) =>
      mutate((t) => {
        const o = t.options.find((x) => x.id === oid);
        if (o) change(o);
      }),
    removeOption: (oid) =>
      mutate((t) => {
        t.options = t.options.filter((x) => x.id !== oid);
      }),
    chooseOption: (oid) =>
      mutate((t) => {
        const o = t.options.find((x) => x.id === oid);
        if (!o) return;
        const next = !o.chosen;
        // One flight, one stay and one car in the plan; activities can be many.
        if (next && o.kind !== "activity") t.options.forEach((x) => x.kind === o.kind && (x.chosen = false));
        o.chosen = next;
      }),
    setLastFlex: (f) =>
      mutate((t) => {
        t.lastFlex = f;
      }),
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/" className="text-sm text-muted">← All trips</Link>
        <h1 className="mt-1 text-2xl font-bold">{trip.name}</h1>
        <p className="text-sm text-muted">
          {trip.origin} → {trip.destination} ({trip.destAirport}) · {fmtDay(trip.startDate)} – {fmtDay(trip.endDate)} ·{" "}
          {nightsBetween(trip.startDate, trip.endDate)} nights · {trip.travellers} travellers
        </p>
      </div>

      {/* Tabs: top on laptop, bottom bar on phone */}
      <nav className="hidden gap-1 rounded-2xl border border-line bg-surface p-1 sm:flex">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => go(t.id)}
            className={`flex-1 rounded-xl py-2 text-sm font-semibold ${tab === t.id ? "bg-brand text-brand-ink" : "text-muted hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => go(t.id)}
            className={`flex flex-1 flex-col items-center py-2 text-xs font-semibold ${tab === t.id ? "text-brand" : "text-muted"}`}
          >
            <span className="text-lg leading-none">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {tab === "plan" && <PlanTab {...actions} onGo={go} onDelete={async () => {
        if (confirm(`Delete ${trip.name} and everything saved in it?`)) {
          await deleteTrip(trip.id);
          router.push("/");
        }
      }} />}
      {tab === "flights" && <FlightsTab {...actions} />}
      {tab === "stays" && <StaysTab {...actions} />}
      {tab === "explore" && <ExploreTab {...actions} />}
    </div>
  );
}

export function OptionList({ kind, empty, ...a }: TripActions & { kind: OptionKind; empty: string }) {
  const list = byKind(a.trip, kind).sort((x, y) => (x.price ?? Infinity) - (y.price ?? Infinity));
  if (!list.length) return <p className="text-sm text-muted">{empty}</p>;
  const cheapest = list[0]?.price;
  return (
    <div className="flex flex-col gap-3">
      {list.map((o) => (
        <OptionCard
          key={o.id}
          trip={a.trip}
          option={o}
          user={a.user}
          onChange={(c) => a.changeOption(o.id, c)}
          onRemove={() => a.removeOption(o.id)}
          onChoose={() => a.chooseOption(o.id)}
          extra={
            o.price != null && cheapest != null && list.length > 1 ? (
              o.price === cheapest ? (
                <Pill tone="good">cheapest</Pill>
              ) : (
                <span className="text-xs text-muted">+{fmtMoney(o.price - cheapest, a.trip.currency)}</span>
              )
            ) : null
          }
        />
      ))}
    </div>
  );
}

/* ---------------- Plan ---------------- */

function PlanTab(a: TripActions & { onGo: (t: TabId) => void; onDelete: () => void }) {
  const { trip } = a;
  const total = planTotal(trip);
  const picked = trip.options.filter((o) => o.chosen);
  const best = combos(trip).slice(0, 5);
  const nights = nightsBetween(trip.startDate, trip.endDate);
  const slots: { kind: OptionKind; label: string; tab: TabId }[] = [
    { kind: "flight", label: "Flight", tab: "flights" },
    { kind: "hotel", label: "Stay", tab: "stays" },
    { kind: "car", label: "Car hire", tab: "explore" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold">The plan</h2>
          <div className="text-right">
            <div className="text-2xl font-extrabold">{fmtMoney(total, trip.currency)}</div>
            {total > 0 && (
              <div className="text-xs text-muted">{fmtMoney(total / trip.travellers, trip.currency)} each</div>
            )}
          </div>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {slots.map((s) => {
            const o = picked.find((p) => p.kind === s.kind);
            return (
              <li key={s.kind} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted">{s.label}</div>
                  {o ? (
                    <div className="truncate">{o.title}</div>
                  ) : (
                    <button onClick={() => a.onGo(s.tab)} className="text-sm font-semibold text-brand">
                      Choose one →
                    </button>
                  )}
                </div>
                <div className="shrink-0 font-semibold">{o ? fmtMoney(o.price, trip.currency) : ""}</div>
              </li>
            );
          })}
          {picked
            .filter((o) => o.kind === "activity")
            .map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted">Activity</div>
                  <div className="truncate">{o.title}</div>
                </div>
                <div className="shrink-0 font-semibold">{o.price != null ? fmtMoney(o.price, trip.currency) : "–"}</div>
              </li>
            ))}
        </ul>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Cheapest flight + stay combinations</h2>
        {best.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            Save at least one flight and one stay with a price and they&apos;ll be paired up here.
          </p>
        ) : (
          <ol className="mt-2 divide-y divide-line">
            {best.map((c, i) => {
              const isPlan = c.flight.chosen && c.hotel.chosen;
              return (
                <li key={c.flight.id + c.hotel.id} className="flex items-center gap-3 py-2.5">
                  <span className="w-5 text-sm font-bold text-muted">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">
                      ✈ {c.flight.title}
                      {c.flight.flight && <span className="text-muted"> · {fmtDay(c.flight.flight.departDate)}</span>}
                    </div>
                    <div className="truncate text-sm">⌂ {c.hotel.title}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">{fmtMoney(c.total, trip.currency)}</div>
                    {i > 0 && (
                      <div className="text-xs text-muted">+{fmtMoney(c.total - best[0].total, trip.currency)}</div>
                    )}
                  </div>
                  <Button
                    variant={isPlan ? "primary" : "soft"}
                    disabled={isPlan}
                    onClick={() => {
                      if (!c.flight.chosen) a.chooseOption(c.flight.id);
                      if (!c.hotel.chosen) a.chooseOption(c.hotel.id);
                    }}
                  >
                    {isPlan ? "✓" : "Pick"}
                  </Button>
                </li>
              );
            })}
          </ol>
        )}
        <p className="mt-2 text-xs text-muted">Stay prices are for the whole {nights}-night stay.</p>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["flight", "hotel", "activity", "car"] as const).map((k) => {
          const tabFor: Record<OptionKind, TabId> = { flight: "flights", hotel: "stays", activity: "explore", car: "explore" };
          const names = { flight: "Flights", hotel: "Stays", activity: "Activities", car: "Car hire" };
          return (
            <button key={k} onClick={() => a.onGo(tabFor[k])} className="text-left">
              <Card className="hover:border-brand">
                <div className="text-2xl font-bold">{byKind(trip, k).length}</div>
                <div className="text-sm text-muted">{names[k]} saved</div>
              </Card>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button variant="ghost" onClick={a.onDelete}>Delete trip</Button>
      </div>
    </div>
  );
}

/* ---------------- Stays (entered by hand) ---------------- */

function StaysTab(a: TripActions) {
  const nights = nightsBetween(a.trip.startDate, a.trip.endDate);
  const blank = { title: "", link: "", price: "", perNight: false, rating: "", notes: "" };
  const [f, setF] = useState(blank);
  const [open, setOpen] = useState(byKind(a.trip, "hotel").length === 0);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const raw = parseFloat(f.price.replace(/[^0-9.]/g, ""));
    const price = Number.isFinite(raw) ? (f.perNight ? raw * nights : raw) : undefined;
    const rating = parseFloat(f.rating);
    let title = f.title.trim();
    if (!title && f.link) {
      try {
        title = new URL(f.link).hostname.replace(/^www\./, "");
      } catch {}
    }
    a.addOption({
      kind: "hotel",
      title: title || "Untitled stay",
      link: f.link.trim() || undefined,
      price,
      rating: Number.isFinite(rating) ? rating : undefined,
      notes: f.notes.trim() || undefined,
    });
    setF(blank);
    setOpen(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Stays</h2>
          {!open && <Button onClick={() => setOpen(true)}>+ Add a stay</Button>}
        </div>
        {open && (
          <form onSubmit={submit} className="mt-3 grid grid-cols-2 gap-3">
            <Field className="col-span-2" label="Link (Booking, Airbnb…)" type="url" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://" />
            <Field className="col-span-2" label="Name" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Casa do Bairro" />
            <Field label={`Price (${a.trip.currency})`} inputMode="decimal" required value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
            <label className="flex flex-col gap-1 text-xs font-medium text-muted">
              Price is
              <select
                value={f.perNight ? "night" : "total"}
                onChange={(e) => setF({ ...f, perNight: e.target.value === "night" })}
                className="min-h-10 rounded-xl border border-line bg-bg px-3 text-ink"
              >
                <option value="total">Total for {nights} nights</option>
                <option value="night">Per night</option>
              </select>
            </label>
            <Field label="Rating (optional)" inputMode="decimal" value={f.rating} onChange={(e) => setF({ ...f, rating: e.target.value })} placeholder="9.1 or 4.8" />
            <Field label="Notes" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Free cancellation, pool" />
            <div className="col-span-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Save stay</Button>
            </div>
          </form>
        )}
      </Card>
      <OptionList {...a} kind="hotel" empty="No stays saved yet." />
    </div>
  );
}

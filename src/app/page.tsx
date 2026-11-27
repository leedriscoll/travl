"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, Field, Pill } from "@/components/ui";
import { listTrips, newId, saveTrip, subscribe } from "@/lib/store";
import { addDays, fmtDay, fmtMoney, nightsBetween } from "@/lib/dates";
import { planTotal } from "@/lib/plan";
import type { Trip } from "@/lib/types";
import { useRouter } from "next/navigation";

export default function Home() {
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(() => listTrips().then(setTrips).catch((e) => setError(e.message)), []);

  useEffect(() => {
    load();
    return subscribe(load);
  }, [load]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Your trips</h1>
          <p className="text-sm text-muted">Shared between the two of you</p>
        </div>
        {!creating && <Button onClick={() => setCreating(true)}>+ New trip</Button>}
      </div>

      {creating && <NewTrip onCancel={() => setCreating(false)} />}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {trips?.length === 0 && !creating && (
        <Card className="text-center">
          <p className="text-muted">No trips yet. Start one and add flights, stays and things to do as you find them.</p>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {trips?.map((t) => {
          const total = planTotal(t);
          return (
            <Link key={t.id} href={`/trip/${t.id}`}>
              <Card className="h-full transition hover:border-brand">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold">{t.name}</h2>
                    <p className="text-sm text-muted">
                      {t.origin} → {t.destination} · {fmtDay(t.startDate)} – {fmtDay(t.endDate)}
                    </p>
                  </div>
                  <Pill>{nightsBetween(t.startDate, t.endDate)} nights</Pill>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-muted">{t.options.length} options saved</span>
                  {total > 0 && <span className="font-semibold">Plan: {fmtMoney(total, t.currency)}</span>}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function NewTrip({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const start = addDays(new Date().toISOString().slice(0, 10), 60);
  const [f, setF] = useState({
    name: "",
    destination: "",
    origin: "LHR",
    destAirport: "",
    startDate: start,
    endDate: addDays(start, 4),
    travellers: 2,
    currency: "GBP",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: k === "travellers" ? Number(e.target.value) : e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date().toISOString();
    const trip: Trip = {
      id: newId(),
      ...f,
      name: f.name || f.destination,
      origin: f.origin.toUpperCase(),
      destAirport: f.destAirport.toUpperCase(),
      options: [],
      createdAt: now,
      updatedAt: now,
    };
    await saveTrip(trip);
    router.push(`/trip/${trip.id}`);
  }

  return (
    <Card>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field className="col-span-2" label="Destination city" required value={f.destination} onChange={set("destination")} placeholder="Lisbon" />
        <Field className="col-span-2" label="Trip name (optional)" value={f.name} onChange={set("name")} placeholder="Anniversary in Lisbon" />
        <Field label="Flying from (airport code)" required maxLength={3} value={f.origin} onChange={set("origin")} placeholder="LHR" />
        <Field label="Flying to (airport code)" required maxLength={3} value={f.destAirport} onChange={set("destAirport")} placeholder="LIS" />
        <Field label="Leave" type="date" required value={f.startDate} onChange={set("startDate")} />
        <Field label="Return" type="date" required min={f.startDate} value={f.endDate} onChange={set("endDate")} />
        <Field label="Travellers" type="number" min={1} max={9} value={f.travellers} onChange={set("travellers")} />
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          Currency
          <select value={f.currency} onChange={set("currency")} className="min-h-10 rounded-xl border border-line bg-bg px-3 text-ink">
            {["GBP", "EUR", "USD"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <div className="col-span-2 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button type="submit">Create trip</Button>
        </div>
      </form>
    </Card>
  );
}

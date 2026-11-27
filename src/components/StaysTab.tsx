"use client";

import { useState } from "react";
import { newId } from "@/lib/store";
import { fmtMoney, fmtShort } from "@/lib/dates";
import { tripDates } from "@/lib/plan";
import { sceneFor, STAY_SCENES } from "@/lib/scene";
import type { Stay } from "@/lib/types";
import type { TripActions } from "./TripView";
import { Field, Photo } from "./ui";

export function StaysTab(a: TripActions) {
  const { trip } = a;
  const [adding, setAdding] = useState(trip.stays.length === 0);
  const [editing, setEditing] = useState<string | null>(null);
  const dates = tripDates(trip);
  const cheap = new Map(dates.map((d) => [d, Math.min(...trip.stays.map((s) => s.prices[d] ?? Infinity))]));

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <span className="muted">
          {trip.stays.length} {trip.stays.length === 1 ? "place" : "places"} · price for all {trip.nights} nights, by the day you arrive
        </span>
        <button className={`btn sm ${adding ? "alt" : ""}`} onClick={() => setAdding(!adding)}>
          {adding ? "Cancel" : "+ Add a stay"}
        </button>
      </div>

      {adding && (
        <StayForm
          {...a}
          onSave={(s) => {
            a.mutate((t) => {
              t.stays.push(s);
            });
            setAdding(false);
          }}
        />
      )}

      <div className="stays2">
        {trip.stays.map((s) =>
          editing === s.id ? (
            <StayForm
              key={s.id}
              {...a}
              stay={s}
              onSave={(next) => {
                a.mutate((t) => {
                  const i = t.stays.findIndex((x) => x.id === s.id);
                  if (i >= 0) t.stays[i] = next;
                });
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
              onDelete={() => {
                if (!confirm(`Remove ${s.name}?`)) return;
                a.mutate((t) => {
                  t.stays = t.stays.filter((x) => x.id !== s.id);
                  t.shortlist = t.shortlist.filter((x) => !x.key.endsWith(`|${s.id}`));
                });
                setEditing(null);
              }}
            />
          ) : (
            <div className="card stay" key={s.id}>
              <Photo kind={sceneFor(s.name, STAY_SCENES)} src={s.image} w={700} />
              <div className="in">
                <div className="hd">
                  <div>
                    <h4>{s.name}</h4>
                    {s.notes && <span className="muted">{s.notes}</span>}
                  </div>
                  {s.url && (
                    <a className="tag" href={s.url} target="_blank" rel="noreferrer">
                      Open ↗
                    </a>
                  )}
                </div>
                <div className="dates" style={{ "--n": dates.length } as React.CSSProperties}>
                  {dates.map((d) => {
                    const p = s.prices[d];
                    return p == null ? (
                      <div key={d} className="na">
                        {fmtShort(d, { weekday: "short" })}
                        <b>–</b>
                      </div>
                    ) : (
                      <div key={d} className={p === cheap.get(d) && trip.stays.length > 1 ? "cheap" : ""}>
                        {fmtShort(d, { weekday: "short", day: "numeric" })}
                        <b>{fmtMoney(p, trip.currency)}</b>
                      </div>
                    );
                  })}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span className="muted">{s.addedBy ? `Added by ${s.addedBy}` : ""}</span>
                  <button className="btn alt sm" onClick={() => setEditing(s.id)}>Edit</button>
                </div>
              </div>
            </div>
          ),
        )}
      </div>
      {trip.stays.length > 0 && !adding && (
        <p>
          <button className="btn" onClick={() => a.go("combos")}>See trip totals</button>
        </p>
      )}
    </>
  );
}

function StayForm(
  a: TripActions & { stay?: Stay; onSave: (s: Stay) => void; onCancel?: () => void; onDelete?: () => void },
) {
  const { trip, stay } = a;
  const dates = tripDates(trip);
  const [url, setUrl] = useState(stay?.url ?? "");
  const [name, setName] = useState(stay?.name ?? "");
  const [notes, setNotes] = useState(stay?.notes ?? "");
  const [image, setImage] = useState(stay?.image ?? "");
  const [prices, setPrices] = useState<Record<string, string>>(
    Object.fromEntries(dates.map((d) => [d, stay?.prices[d] != null ? String(stay.prices[d]) : ""])),
  );
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  async function readLink() {
    if (!/^https?:\/\//i.test(url.trim())) return;
    setReading(true);
    try {
      const res = await fetch(`/api/preview?url=${encodeURIComponent(url.trim())}`);
      if (res.ok) {
        const p: { title?: string; image?: string } = await res.json();
        if (p.title && !name) setName(p.title.split(/ [|–-] /)[0].trim());
        if (p.image) setImage(p.image);
      }
    } catch {}
    setReading(false);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed: Record<string, number> = {};
    for (const [d, v] of Object.entries(prices)) {
      if (!v.trim()) continue;
      const n = Number(v.replace(/[£,\s]/g, ""));
      if (!(n > 0)) return setError(`"${v}" isn't a price.`);
      parsed[d] = Math.round(n);
    }
    // Keep prices for arrival days outside the current dates, in case the dates move back.
    for (const [d, p] of Object.entries(stay?.prices ?? {})) if (!dates.includes(d)) parsed[d] = p;
    if (!Object.keys(parsed).some((d) => dates.includes(d))) return setError("Add a price for at least one arrival day.");
    a.onSave({
      id: stay?.id ?? newId(),
      name: name.trim() || "Unnamed stay",
      url: url.trim() || undefined,
      image: image || undefined,
      notes: notes.trim() || undefined,
      prices: parsed,
      addedBy: stay?.addedBy ?? (a.user || undefined),
      addedAt: stay?.addedAt ?? new Date().toISOString(),
    });
  }

  return (
    <form className="card form" onSubmit={submit} style={{ marginBottom: 14 }}>
      <Field label={reading ? "Link (reading the page…)" : "Link"} type="url" placeholder="Paste the park or hotel page" value={url} onChange={(e) => setUrl(e.target.value)} onBlur={readLink} />
      <Field label="Name" placeholder="Camping L'Océane" value={name} onChange={(e) => setName(e.target.value)} />
      <Field label="Notes" placeholder="2-bed mobile home · pool · Saturday changeover" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div>
        <div className="muted" style={{ fontWeight: 600, fontSize: 12, marginBottom: 6 }}>
          Price for {trip.nights} nights, arriving on… (leave blank if you can&apos;t arrive that day)
        </div>
        <div className="dates" style={{ "--n": dates.length } as React.CSSProperties}>
          {dates.map((d) => (
            <label key={d}>
              {fmtShort(d, { weekday: "short", day: "numeric" })}
              <input inputMode="numeric" placeholder="£" value={prices[d]} onChange={(e) => setPrices({ ...prices, [d]: e.target.value })} aria-label={`Price arriving ${fmtShort(d, { weekday: "long", day: "numeric", month: "long" })}`} />
            </label>
          ))}
        </div>
      </div>
      {error && <p className="err">{error}</p>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" type="submit">Save stay</button>
          {a.onCancel && (
            <button className="btn alt" type="button" onClick={a.onCancel}>Cancel</button>
          )}
        </div>
        {a.onDelete && (
          <button className="btn ghost" type="button" onClick={a.onDelete} style={{ color: "var(--bad)" }}>Remove</button>
        )}
      </div>
    </form>
  );
}

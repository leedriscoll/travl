"use client";

import { useState } from "react";
import type { Trip, TripOption } from "@/lib/types";
import { fmtDay, fmtDuration, fmtMoney } from "@/lib/dates";
import { displayName } from "@/lib/user";
import { Button, Card, Pill, Stars } from "./ui";

interface Props {
  trip: Trip;
  option: TripOption;
  user: string;
  onChange: (change: (o: TripOption) => void) => void;
  onRemove: () => void;
  onChoose: () => void;
  extra?: React.ReactNode;
}

export function OptionCard({ trip, option: o, user, onChange, onRemove, onChoose, extra }: Props) {
  const [editing, setEditing] = useState(false);
  const [price, setPrice] = useState(o.price?.toString() ?? "");
  const [notes, setNotes] = useState(o.notes ?? "");
  const liked = o.likes?.includes(user);

  return (
    <Card className={o.chosen ? "border-brand ring-1 ring-brand" : ""}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{o.title}</h3>
            {o.chosen && <Pill>In the plan</Pill>}
          </div>
          {o.flight && (
            <p className="text-sm text-muted">
              {fmtDay(o.flight.departDate)}
              {o.flight.returnDate && ` – ${fmtDay(o.flight.returnDate)}`}
              {o.flight.outbound && (
                <>
                  {" "}· {o.flight.outbound} ·{" "}
                  {o.flight.stops === 0 ? "direct" : `${o.flight.stops} stop${o.flight.stops > 1 ? "s" : ""}`} ·{" "}
                  {fmtDuration(o.flight.durationMins)}
                </>
              )}
              {o.flight.departDate !== trip.startDate && (
                <span className="ml-1">
                  <Pill tone="warn">different dates</Pill>
                </span>
              )}
            </p>
          )}
          <Stars rating={o.rating} count={o.ratingCount} />
          {o.address && !o.flight && <p className="truncate text-sm text-muted">{o.address}</p>}
        </div>
        <div className="shrink-0 text-right">
          <div className="text-lg font-bold">{o.price != null ? fmtMoney(o.price, trip.currency) : "–"}</div>
          {extra}
        </div>
      </div>

      {o.notes && !editing && <p className="mt-2 whitespace-pre-wrap text-sm">{o.notes}</p>}

      {editing && (
        <div className="mt-3 flex flex-col gap-2">
          <label className="text-xs font-medium text-muted">
            Total price ({trip.currency})
            <input
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-line bg-bg px-3 text-ink"
            />
          </label>
          <label className="text-xs font-medium text-muted">
            Notes
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2 text-ink"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
            <Button
              onClick={() => {
                const p = parseFloat(price.replace(/[^0-9.]/g, ""));
                onChange((x) => {
                  x.price = Number.isFinite(p) ? p : undefined;
                  x.notes = notes.trim() || undefined;
                });
                setEditing(false);
              }}
            >
              Save
            </Button>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1">
        <Button variant={o.chosen ? "primary" : "soft"} onClick={onChoose}>
          {o.chosen ? "✓ Chosen" : "Choose"}
        </Button>
        <Button
          variant="ghost"
          onClick={() =>
            onChange((x) => {
              const s = new Set(x.likes ?? []);
              if (s.has(user)) s.delete(user);
              else s.add(user);
              x.likes = [...s];
            })
          }
          aria-pressed={liked}
        >
          {liked ? "♥" : "♡"} {o.likes?.length ? o.likes.map(displayName).join(" & ") : "Like"}
        </Button>
        {!editing && <Button variant="ghost" onClick={() => setEditing(true)}>Edit</Button>}
        {o.link && (
          <a href={o.link} target="_blank" rel="noreferrer" className="px-2 text-sm font-semibold text-brand">
            Open ↗
          </a>
        )}
        <Button variant="ghost" className="ml-auto" onClick={() => confirm(`Remove ${o.title}?`) && onRemove()}>
          Remove
        </Button>
      </div>
      {o.addedBy && <p className="mt-1 text-xs text-muted">Added by {displayName(o.addedBy)}</p>}
    </Card>
  );
}

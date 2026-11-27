"use client";

import { useEffect, useState } from "react";
import type { PlaceResult, PlacesResponse } from "@/lib/types";
import type { TripActions } from "./TripView";
import { OptionList } from "./TripView";
import { Button, Card, Stars } from "./ui";

type Cat = "activities" | "car";

function usePlaces(destination: string, category: Cat) {
  const [data, setData] = useState<PlacesResponse | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    fetch(`/api/places?${new URLSearchParams({ destination, category })}`)
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body.error);
        if (live) setData(body);
      })
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [destination, category]);
  return { data, error };
}

export function ExploreTab(a: TripActions) {
  const [cat, setCat] = useState<Cat>("activities");
  const { data, error } = usePlaces(a.trip.destination, cat);
  const kind = cat === "car" ? "car" : "activity";
  const [showAll, setShowAll] = useState(false);

  function save(p: PlaceResult) {
    a.addOption({
      kind,
      title: p.name,
      rating: p.rating,
      ratingCount: p.ratingCount,
      address: p.address,
      link: p.website ?? p.mapsUrl,
    });
  }

  const list = data?.results ?? [];
  const shown = showAll ? list : list.slice(0, 8);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 rounded-2xl border border-line bg-surface p-1">
        {(["activities", "car"] as const).map((c) => (
          <button
            key={c}
            onClick={() => {
              setCat(c);
              setShowAll(false);
            }}
            className={`flex-1 rounded-xl py-2 text-sm font-semibold ${cat === c ? "bg-brand text-brand-ink" : "text-muted"}`}
          >
            {c === "car" ? "Car hire" : "Things to do"}
          </button>
        ))}
      </div>

      <Card>
        <h2 className="text-lg font-bold">
          {cat === "car" ? `Best-rated car hire in ${a.trip.destination}` : `Top-rated in ${a.trip.destination}`}
        </h2>
        {data?.demo && (
          <p className="mt-2 rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
            Sample places: real ratings switch on once the Google Places key is added.
          </p>
        )}
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        {!data && !error && <p className="mt-2 text-sm text-muted">Loading…</p>}
        <ul className="mt-2 divide-y divide-line">
          {shown.map((p) => {
            const saved = a.trip.options.some((o) => o.kind === kind && o.title === p.name);
            return (
              <li key={p.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <a href={p.mapsUrl} target="_blank" rel="noreferrer" className="block truncate font-medium hover:text-brand">
                    {p.name}
                  </a>
                  <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                    <Stars rating={p.rating} count={p.ratingCount} />
                    {p.category && <span>· {p.category}</span>}
                  </div>
                </div>
                <Button variant={saved ? "ghost" : "soft"} disabled={saved} onClick={() => save(p)}>
                  {saved ? "Saved" : "Save"}
                </Button>
              </li>
            );
          })}
        </ul>
        {list.length > 8 && !showAll && (
          <Button variant="ghost" onClick={() => setShowAll(true)}>Show {list.length - 8} more</Button>
        )}
        <p className="mt-2 text-xs text-muted">Ranked by rating, weighted by how many people reviewed.</p>
      </Card>

      <h2 className="text-lg font-bold">{cat === "car" ? "Saved car hire" : "Saved activities"}</h2>
      <OptionList
        {...a}
        kind={kind}
        empty={cat === "car" ? "Save a company above, then add its quote with Edit." : "Save things you'd like to do; add prices with Edit."}
      />
    </div>
  );
}

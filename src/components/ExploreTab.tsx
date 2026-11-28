"use client";

import { useEffect, useState } from "react";
import type { PlacesResponse } from "@/lib/types";
import { sceneFor } from "@/lib/scene";
import type { TripActions } from "./TripView";
import { Photo, Stars } from "./ui";

const ACT_SCENES = ["puy", "marsh", "sables", "chateau", "rochelle", "girona", "bordeaux", "city", "harbour", "tuscany", "lake", "cliffs", "canal"];

function usePlaces(destination: string, category: "activities" | "car") {
  const [data, setData] = useState<PlacesResponse | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    setData(null);
    setError("");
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

export function ExploreTab({ trip }: TripActions) {
  const where = trip.destination.replace(" · ", ", ");
  const acts = usePlaces(where, "activities");
  const carWhere = trip.destAirport ? `${trip.destAirport} airport` : where;
  const cars = usePlaces(carWhere, "car");
  const [more, setMore] = useState(false);
  const list = acts.data?.results ?? [];
  const shown = more ? list : list.slice(0, 8);

  return (
    <div className="exg">
      <div>
        <h3 style={{ marginTop: 0 }}>Things to do</h3>
        {(acts.data?.demo || cars.data?.demo) && <p className="note">Sample places: real ratings and photos switch on once the Google Places key is added.</p>}
        {acts.error && <p className="err">{acts.error}</p>}
        {!acts.data && !acts.error && <p className="muted">Loading…</p>}
        <div className="acts">
          {shown.map((p) => (
            <a key={p.id} className="act-c" href={p.mapsUrl ?? p.website} target="_blank" rel="noreferrer">
              <Photo kind={sceneFor(p.name, ACT_SCENES)} name={p.photo} w={500} />
              <div className="in">
                <b>{p.name}</b>
                <span className="muted">
                  {p.category ? `${p.category} · ` : ""}
                  <Stars rating={p.rating} count={p.ratingCount} />
                </span>
              </div>
            </a>
          ))}
        </div>
        {list.length > 8 && !more && (
          <p>
            <button className="btn alt sm" onClick={() => setMore(true)}>Show {list.length - 8} more</button>
          </p>
        )}
        <p className="muted">Ranked by rating, weighted by how many people reviewed.</p>
      </div>
      <div>
        <h3 style={{ marginTop: 0 }}>Car hire · {trip.destAirport ? `${trip.destAirport} airport` : trip.name}</h3>
        {cars.error && <p className="err">{cars.error}</p>}
        {!cars.data && !cars.error && <p className="muted">Loading…</p>}
        {cars.data?.results.slice(0, 6).map((p) => (
          <a key={p.id} className="ex" href={p.website ?? p.mapsUrl} target="_blank" rel="noreferrer">
            <span className="ic">{p.name.charAt(0)}</span>
            <span>
              <b>{p.name}</b>
              <br />
              <span className="muted">
                <Stars rating={p.rating} count={p.ratingCount} />
              </span>
            </span>
            <span className="muted">↗</span>
          </a>
        ))}
        <p className="muted">Best-rated desks nearby. Prices come from each company&apos;s own site.</p>
      </div>
    </div>
  );
}

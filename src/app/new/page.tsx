"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, Icon, Photo, Shell } from "@/components/ui";
import { useCurrentUser } from "@/lib/user";
import { newId, saveTrip } from "@/lib/store";
import { addDays, fmtDay, fmtMoney, todayIso } from "@/lib/dates";
import { ALL_HOME, DEST_SUGGESTIONS, HOME_AIRPORTS, SURPRISE_PLACES, airportName } from "@/lib/airports";
import type { SurpriseResponse, Trip } from "@/lib/types";

type Mode = "know" | "surprise";

export default function NewTrip() {
  const router = useRouter();
  const { user } = useCurrentUser();
  const [mode, setMode] = useState<Mode>("know");
  const [f, setF] = useState({
    destination: "",
    destAirport: "",
    centerDate: addDays(todayIso(), 60),
    flex: 2,
    nights: 7,
    travellers: 2,
  });
  const [origins, setOrigins] = useState<string[]>(ALL_HOME);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [surprise, setSurprise] = useState<SurpriseResponse | null>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const v = e.target.value;
    setF((old) => ({ ...old, [k]: ["flex", "nights", "travellers"].includes(k) ? Number(v) : v }));
  };
  const onDestination = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    const hit = DEST_SUGGESTIONS.find((d) => d.label.toLowerCase() === v.toLowerCase());
    setF((old) => ({ ...old, destination: v, destAirport: hit ? hit.iata : old.destAirport }));
  };
  const toggle = (code: string) =>
    setOrigins((o) => (o.includes(code) ? (o.length > 1 ? o.filter((c) => c !== code) : o) : [...o, code]));

  async function create(destination: string, destAirport: string) {
    setBusy(true);
    const now = new Date().toISOString();
    const trip: Trip = {
      id: newId(),
      name: destination.split(/[,·]/)[0].trim(),
      destination,
      destAirport: destAirport.toUpperCase(),
      centerDate: f.centerDate,
      flex: f.flex,
      nights: f.nights,
      travellers: f.travellers,
      currency: "GBP",
      origins: ALL_HOME.filter((c) => origins.includes(c)),
      stays: [],
      shortlist: [],
      favourites: {},
      createdAt: now,
      updatedAt: now,
    };
    try {
      await saveTrip(trip);
      router.push(`/trip/${trip.id}#flights`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (f.centerDate < todayIso()) return setError("Pick a date from today on.");
    if (mode === "know") {
      if (!/^[A-Za-z]{3}$/.test(f.destAirport)) return setError("Add the 3-letter code of the airport you'd fly into, like NTE for Nantes.");
      return create(f.destination || f.destAirport.toUpperCase(), f.destAirport);
    }
    setBusy(true);
    setSurprise(null);
    try {
      const res = await fetch(
        `/api/surprise?${new URLSearchParams({ date: f.centerDate, nights: String(f.nights), adults: String(f.travellers), origins: origins.join(",") })}`,
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setSurprise(body);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  const cheapest = surprise?.results.find((r) => r.price != null)?.price;

  return (
    <Shell
      people={user ? [user] : []}
      side={
        <>
          <Link href="/">
            <Icon k="trips" />
            <span>Trips</span>
          </Link>
          <Link href="/new" aria-current="true">
            <Icon k="start" />
            <span>New trip</span>
          </Link>
        </>
      }
    >
      <div className="hero tall">
        <Photo kind={mode === "know" ? "faro" : "malaga"} />
        <div className="tb">
          <Link href="/" className="glass">‹ Trips</Link>
        </div>
        <div className="hc">
          <h1>{surprise ? "Surprise me" : "Where next?"}</h1>
          <p>
            {surprise
              ? `${fmtDay(f.centerDate)} – ${fmtDay(addDays(f.centerDate, f.nights))} · ${f.nights} nights · any home airport`
              : user
                ? `Plan it together, ${user}`
                : "Plan it together"}
          </p>
        </div>
      </div>
      <div className="sheet">
        {surprise ? (
          <>
            <p className="muted" style={{ margin: "0 0 12px" }}>
              Cheapest return for {f.travellers === 2 ? "both of you" : `all ${f.travellers}`}, leaving {fmtDay(f.centerDate)}. Tap a place to start
              that trip; the next screen checks {f.flex ? `${f.flex} day${f.flex > 1 ? "s" : ""} either side` : "your date"}.
            </p>
            {surprise.demo && <p className="note">Sample prices: real fares switch on once the flight search key is added.</p>}
            <div className="dgrid">
              {surprise.results.map((r) => {
                const scene = SURPRISE_PLACES.find((p) => p.iata === r.iata)?.scene ?? "generic";
                return (
                  <button key={r.iata} className="dtile" disabled={busy || r.price == null} onClick={() => create(`${r.region} · ${r.city}`, r.iata)}>
                    <Photo kind={scene} q={`${r.region}, ${r.city}`} w={600} />
                    <span className={`pp ${r.price != null && r.price === cheapest ? "g" : ""}`}>
                      {r.price != null ? fmtMoney(r.price, surprise.currency) : "No flights"}
                    </span>
                    <span className="t">
                      <b>{r.city}</b>
                      <span>
                        {r.region}
                        {r.origin ? ` · from ${airportName(r.origin)}` : ""}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p style={{ marginTop: 16 }}>
              <button className="btn alt" onClick={() => setSurprise(null)}>Change dates</button>
            </p>
          </>
        ) : (
          <>
            <div className="mode">
              <button type="button" aria-pressed={mode === "know"} onClick={() => setMode("know")}>
                <b>I know where</b>
                <span>Pick a place, flex the dates</span>
              </button>
              <button type="button" aria-pressed={mode === "surprise"} onClick={() => setMode("surprise")}>
                <b>Surprise me</b>
                <span>Cheapest places for our dates</span>
              </button>
            </div>
            <form className="form start" onSubmit={submit}>
              {mode === "know" && (
                <div className="row2" style={{ gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)" }}>
                  <Field label="Where to" list="dest-list" placeholder="Vendée, France" value={f.destination} onChange={onDestination} />
                  <Field
                    label="Fly into (code)"
                    placeholder="NTE"
                    maxLength={3}
                    autoCapitalize="characters"
                    value={f.destAirport}
                    onChange={(e) => setF({ ...f, destAirport: e.target.value.toUpperCase() })}
                  />
                  <datalist id="dest-list">
                    {DEST_SUGGESTIONS.map((d) => (
                      <option key={d.label} value={d.label} />
                    ))}
                  </datalist>
                </div>
              )}
              <div className="row2">
                <Field label="Leave around" type="date" required min={todayIso()} value={f.centerDate} onChange={set("centerDate")} />
                <label className="f">
                  Flexible by
                  <select value={f.flex} onChange={set("flex")}>
                    <option value={2}>±2 days</option>
                    <option value={1}>±1 day</option>
                    <option value={0}>Exact date</option>
                  </select>
                </label>
              </div>
              <div className="row2">
                <Field label="Nights" type="number" min={1} max={30} required value={f.nights} onChange={set("nights")} />
                <Field label="Travellers" type="number" min={1} max={9} required value={f.travellers} onChange={set("travellers")} />
              </div>
              <div>
                <div className="muted" style={{ fontWeight: 600, fontSize: 12, marginBottom: 6 }}>From</div>
                <div className="chips">
                  {HOME_AIRPORTS.map((a) => (
                    <button type="button" key={a.code} className="chip" aria-pressed={origins.includes(a.code)} onClick={() => toggle(a.code)}>
                      {a.name}
                    </button>
                  ))}
                </div>
              </div>
              {error && <p className="err">{error}</p>}
              <button className="btn" type="submit" disabled={busy} style={{ justifySelf: "start" }}>
                {busy ? "Looking…" : mode === "know" ? "Find flights" : "Show me cheap places"}
              </button>
              {mode === "surprise" && (
                <p className="muted" style={{ margin: 0 }}>
                  Checks {SURPRISE_PLACES.length} holiday spots with parks nearby: {SURPRISE_PLACES.map((p) => p.region).join(", ")}.
                </p>
              )}
            </form>
          </>
        )}
      </div>
    </Shell>
  );
}

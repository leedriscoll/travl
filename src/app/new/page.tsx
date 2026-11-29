"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Field, Icon, Photo, Shell } from "@/components/ui";
import { useCurrentUser } from "@/lib/user";
import { newId, saveTrip } from "@/lib/store";
import { addDays, fmtDay, fmtMoney, todayIso } from "@/lib/dates";
import { ALL_HOME, HOME_AIRPORTS, airportName } from "@/lib/airports";
import { destinationScene } from "@/lib/scene";
import type { Destination, DestinationsResponse, NearbyResponse, RouteFrom, Trip } from "@/lib/types";

const PAGE = 24;
const label = (d: { city: string; country: string }) => (d.country ? `${d.city}, ${d.country}` : d.city);
const fromList = (from: RouteFrom[]) => {
  const names = from.map((f) => airportName(f.origin));
  return names.length > 3 ? `${names.slice(0, 3).join(", ")} +${names.length - 3}` : names.join(", ");
};
const cheapest = (d: Destination) => Math.min(...d.from.map((f) => f.price ?? Infinity));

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
  const [routes, setRoutes] = useState<DestinationsResponse | null>(null);
  const [surprise, setSurprise] = useState<DestinationsResponse | null>(null);
  const [country, setCountry] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [nearby, setNearby] = useState<NearbyResponse | null>(null);
  const [looking, setLooking] = useState(false);

  // The weekly route list: what the home airports fly to. Cached on the server, so this is free.
  useEffect(() => {
    fetch("/api/surprise")
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => b && setRoutes(b))
      .catch(() => {});
  }, []);
  // Destinations served directly from the selected home airports only.
  const known = useMemo(() => {
    const m = new Map<string, Destination>();
    for (const d of routes?.destinations ?? []) {
      const from = d.from.filter((r) => origins.includes(r.origin));
      if (from.length) m.set(label(d).toLowerCase(), { ...d, from });
    }
    return m;
  }, [routes, origins]);
  const lookup = useRef(0); // id of the latest nearby lookup; older answers are ignored
  const codeTouched = useRef(false); // the airport code was typed or picked by hand

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const v = e.target.value;
    setF((old) => ({ ...old, [k]: ["flex", "nights", "travellers"].includes(k) ? Number(v) : v }));
  };
  const onDestination = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    const hit = known.get(v.toLowerCase());
    setNearby(null);
    codeTouched.current = false;
    lookup.current++;
    setLooking(false);
    // A new place clears the old airport; the lookup or a hand-typed code sets the next one.
    setF((old) => ({ ...old, destination: v, destAirport: hit ? hit.iata : "" }));
  };

  // Any place (a town, region, holiday park): find the airports near it that home airports fly to.
  async function findAirports(q = f.destination) {
    if (q.trim().length < 2 || known.has(q.toLowerCase())) return;
    const id = ++lookup.current;
    setLooking(true);
    setError("");
    try {
      const res = await fetch(`/api/nearby?${new URLSearchParams({ q, origins: origins.join(",") })}`);
      const body = await res.json();
      if (id !== lookup.current) return;
      if (!res.ok) throw new Error(body.error);
      setNearby(body);
      const first = (body as NearbyResponse).airports[0];
      if (first?.from.length && !codeTouched.current) setF((old) => (old.destination === q ? { ...old, destAirport: first.iata } : old));
    } catch (err) {
      if (id === lookup.current) setError((err as Error).message);
    }
    if (id === lookup.current) setLooking(false);
  }
  useEffect(() => {
    if (mode !== "know" || f.destination.trim().length < 3 || known.has(f.destination.toLowerCase())) return;
    const t = setTimeout(() => findAirports(f.destination), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.destination, mode, origins, known]);
  const toggle = (code: string) => {
    // Answers for the old set of home airports no longer apply.
    lookup.current++;
    setLooking(false);
    setNearby(null);
    if (!codeTouched.current && !known.has(f.destination.toLowerCase())) setF((old) => ({ ...old, destAirport: "" }));
    setOrigins((o) => (o.includes(code) ? (o.length > 1 ? o.filter((c) => c !== code) : o) : [...o, code]));
  };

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
      if (!/^[A-Za-z]{3}$/.test(f.destAirport)) return setError("Pick an airport above, or add the 3-letter code of the airport you'd fly into, like NTE for Nantes.");
      return create(f.destination || f.destAirport.toUpperCase(), f.destAirport);
    }
    return loadSurprise(false);
  }

  /** Everywhere the chosen airports fly to. `exact` also prices the trip's dates (one search). */
  const pricing = useRef(0); // id of the latest Surprise me request
  async function loadSurprise(exact: boolean) {
    const id = ++pricing.current;
    setBusy(true);
    setError("");
    try {
      const q = new URLSearchParams({ origins: origins.join(",") });
      if (exact) Object.entries({ exact: "1", date: f.centerDate, nights: String(f.nights), adults: String(f.travellers) }).forEach(([k, v]) => q.set(k, v));
      const res = await fetch(`/api/surprise?${q}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      if (id !== pricing.current) return;
      setSurprise(body);
      if (!exact) {
        setShown(PAGE);
        setCountry("");
      }
    } catch (err) {
      if (id === pricing.current) setError((err as Error).message);
    }
    if (id === pricing.current) setBusy(false);
  }
  const leaveResults = () => {
    pricing.current++; // drop any pricing still on its way
    setBusy(false);
    setSurprise(null);
  };

  const exact = surprise?.exact;
  const priceOf = (d: Destination) => (exact ? (exact.prices[d.iata]?.price ?? Infinity) : cheapest(d) * f.travellers);
  const countries = useMemo(() => [...new Set((surprise?.destinations ?? []).map((d) => d.country).filter(Boolean))].sort(), [surprise]);
  const list = useMemo(() => {
    const all = (surprise?.destinations ?? []).filter((d) => !country || d.country === country);
    return exact ? [...all].sort((a, b) => priceOf(a) - priceOf(b)) : all;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surprise, country, exact]);
  const lowest = list.length ? priceOf(list[0]) : Infinity;
  const checked = surprise?.checkedAt ? fmtDay(surprise.checkedAt.slice(0, 10)) : "";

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
              {list.length} places {origins.length === ALL_HOME.length ? "your airports" : "these airports"} fly to directly.{" "}
              {exact
                ? `Prices are returns for ${f.travellers === 2 ? "both of you" : `all ${f.travellers}`}, leaving ${fmtDay(exact.date)}.`
                : `"From" prices are the cheapest week in the next six months, for ${f.travellers === 2 ? "both of you" : `all ${f.travellers}`}; routes checked ${checked}, refreshed weekly.`}{" "}
              Tap a place to start that trip; the next screen checks your dates
              {f.flex ? ` ±${f.flex} day${f.flex > 1 ? "s" : ""}` : ""}.
            </p>
            {surprise.demo && <p className="note">Sample routes and prices: real ones switch on once the flight search key is added.</p>}
            {!surprise.durable && !surprise.demo && (
              <p className="note">The route list couldn&apos;t be saved, so it may refresh more than weekly. Run supabase/schema.sql in Supabase to fix this.</p>
            )}
            <div className="chips" style={{ marginBottom: 12, alignItems: "center" }}>
              <label className="f" style={{ margin: 0 }}>
                <select value={country} onChange={(e) => (setCountry(e.target.value), setShown(PAGE))} aria-label="Country">
                  <option value="">All countries</option>
                  {countries.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              {!exact && (
                <button className="chip" disabled={busy} onClick={() => loadSurprise(true)}>
                  {busy ? "Pricing…" : `Price ${fmtDay(f.centerDate)} exactly`}
                </button>
              )}
            </div>
            <div className="dgrid">
              {list.slice(0, shown).map((d) => {
                const price = priceOf(d);
                const has = Number.isFinite(price);
                return (
                  <button key={d.iata} className="dtile" disabled={busy} onClick={() => create(label(d), d.iata)}>
                    <Photo kind={destinationScene(label(d), d.iata)} src={d.thumbnail} w={600} />
                    <span className={`pp ${has && price === lowest ? "g" : ""}`}>
                      {has ? `${exact ? "" : "from "}${fmtMoney(price, surprise.currency)}` : exact ? "Not that day" : "Direct"}
                    </span>
                    <span className="t">
                      <b>{d.city}</b>
                      <span>
                        {d.country} · from {fromList(d.from)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {!list.length && <p className="muted">No direct routes found for those airports.</p>}
            {error && <p className="err">{error}</p>}
            <p style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
              {shown < list.length && (
                <button className="btn" onClick={() => setShown((n) => n + PAGE * 2)}>
                  Show more ({list.length - shown})
                </button>
              )}
              <button className="btn alt" onClick={leaveResults}>Change dates</button>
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
                <span>Everywhere we fly direct, cheapest first</span>
              </button>
            </div>
            <form className="form start" onSubmit={submit}>
              {mode === "know" && (
                <div className="row2" style={{ gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)" }}>
                  <Field
                    label="Where to (any town, region or park)"
                    list="dest-list"
                    placeholder="Le Pin Parasol, Vendée"
                    value={f.destination}
                    onChange={onDestination}
                    onBlur={() => findAirports()}
                  />
                  <Field
                    label="Fly into (code)"
                    placeholder="NTE"
                    maxLength={3}
                    autoCapitalize="characters"
                    value={f.destAirport}
                    onChange={(e) => {
                      codeTouched.current = true;
                      setF({ ...f, destAirport: e.target.value.toUpperCase() });
                    }}
                  />
                  <datalist id="dest-list">
                    {routes?.destinations.map((d) => <option key={d.iata} value={label(d)} />)}
                  </datalist>
                </div>
              )}
              {mode === "know" && (looking || nearby || known.get(f.destination.toLowerCase())) && (
                <div>
                  {looking && <p className="muted" style={{ margin: 0 }}>Finding airports nearby…</p>}
                  {!looking && known.get(f.destination.toLowerCase()) && (
                    <p className="muted" style={{ margin: 0 }}>
                      Direct from {fromList(known.get(f.destination.toLowerCase())!.from)}.
                    </p>
                  )}
                  {!looking && nearby && (
                    <>
                      <div className="muted" style={{ fontWeight: 600, fontSize: 12, marginBottom: 6 }}>
                        {nearby.place
                          ? nearby.airports.some((a) => a.from.length)
                            ? "Airports nearby that you fly to"
                            : "No direct flights to airports nearby; the closest are"
                          : "Couldn't find that place. Try adding the town or region, or type the airport code."}
                      </div>
                      <div className="chips">
                        {nearby.airports.map((a) => (
                          <button
                            type="button"
                            key={a.iata}
                            className="chip"
                            aria-pressed={f.destAirport === a.iata}
                            onClick={() => {
                              codeTouched.current = true;
                              setF({ ...f, destAirport: a.iata });
                            }}
                            title={a.name}
                          >
                            {a.name} {a.iata} · {a.km} km{a.from.length ? ` · ${fromList(a.from)}` : ""}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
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
                {busy ? "Looking…" : mode === "know" ? "Find flights" : "Show me everywhere"}
              </button>
              {mode === "surprise" && (
                <p className="muted" style={{ margin: 0 }}>
                  Shows everywhere your airports fly to directly
                  {routes ? ` (${routes.destinations.length} places)` : ""}, cheapest first. The route list refreshes once a week.
                </p>
              )}
            </form>
          </>
        )}
      </div>
    </Shell>
  );
}

"use client";

import type { Trip } from "./types";
import { normalizeTrip } from "./plan";

/** Client side of trip storage. Trips live on the server so both of you see the same ones. */

type Listener = () => void;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((l) => l());

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init });
  if (res.status === 401) {
    window.location.href = "/login";
    throw new Error("Please sign in again.");
  }
  if (res.status === 404) return null as T;
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body as T;
}

export const listTrips = () => api<Trip[]>("/api/trips").then((l) => (l ?? []).map(normalizeTrip));
export const getTrip = (id: string) =>
  api<Trip | null>(`/api/trips/${encodeURIComponent(id)}`).then((t) => (t ? normalizeTrip(t) : null));

export async function saveTrip(trip: Trip): Promise<void> {
  trip.updatedAt = new Date().toISOString();
  await api("/api/trips", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(trip) });
  notify();
}

let queue: Promise<unknown> = Promise.resolve();
/** Read the latest copy, apply a change, save. Runs one at a time so quick taps don't overwrite each other. */
export function updateTrip(id: string, change: (t: Trip) => void): Promise<Trip | null> {
  const run = queue.then(async () => {
    const t = await getTrip(id);
    if (!t) return null;
    change(t);
    await saveTrip(t);
    return t;
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function deleteTrip(id: string): Promise<void> {
  await api(`/api/trips/${encodeURIComponent(id)}`, { method: "DELETE" });
  notify();
}

/** Calls back on local changes, when the app comes back to the foreground, and every 20s while open. */
export function subscribe(cb: Listener): () => void {
  listeners.add(cb);
  const onFocus = () => document.visibilityState === "visible" && cb();
  document.addEventListener("visibilitychange", onFocus);
  const timer = setInterval(() => document.visibilityState === "visible" && cb(), 20_000);
  return () => {
    listeners.delete(cb);
    document.removeEventListener("visibilitychange", onFocus);
    clearInterval(timer);
  };
}

export function newId() {
  return crypto.randomUUID();
}

import { promises as fs } from "fs";
import path from "path";
import type { Trip } from "../types";

/**
 * Server-side trip storage, one JSON document per trip.
 * - Supabase (hosted): SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY, table from supabase/schema.sql.
 * - Otherwise a JSON file in .data/ (local development only).
 */
const SB_URL = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const useSupabase = Boolean(SB_URL && SB_KEY);

async function sb(pathAndQuery: string, init: RequestInit = {}) {
  const res = await fetch(`${SB_URL}/rest/v1/${pathAndQuery}`, {
    ...init,
    headers: {
      apikey: SB_KEY!,
      Authorization: `Bearer ${SB_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Storage error (${res.status}): ${(await res.text()).slice(0, 200)}`);
  return res.status === 204 ? null : res.json();
}

const FILE = path.join(process.cwd(), ".data", "trips.json");
async function fileRead(): Promise<Record<string, Trip>> {
  if (process.env.VERCEL) throw new Error("Trip storage isn't set up yet: connect Supabase in Vercel and run supabase/schema.sql.");
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return {};
  }
}
async function fileWrite(all: Record<string, Trip>) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(all, null, 2));
}

export async function listTrips(): Promise<Trip[]> {
  if (useSupabase) {
    const rows: { data: Trip }[] = await sb("trips?select=data&order=updated_at.desc");
    return rows.map((r) => r.data);
  }
  return Object.values(await fileRead()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getTrip(id: string): Promise<Trip | null> {
  if (useSupabase) {
    const rows: { data: Trip }[] = await sb(`trips?select=data&id=eq.${encodeURIComponent(id)}`);
    return rows[0]?.data ?? null;
  }
  return (await fileRead())[id] ?? null;
}

export async function saveTrip(trip: Trip): Promise<void> {
  if (useSupabase) {
    await sb("trips?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ id: trip.id, data: trip, updated_at: trip.updatedAt }),
    });
    return;
  }
  const all = await fileRead();
  all[trip.id] = trip;
  await fileWrite(all);
}

export async function deleteTrip(id: string): Promise<void> {
  if (useSupabase) {
    await sb(`trips?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
    return;
  }
  const all = await fileRead();
  delete all[id];
  await fileWrite(all);
}

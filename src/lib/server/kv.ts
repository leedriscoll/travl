import { promises as fs } from "fs";
import path from "path";

/**
 * A small key/value store for data that should outlive a server instance, such as the weekly
 * route list. Supabase table `kv` when hosted (supabase/schema.sql), a JSON file locally.
 * If the table hasn't been created yet it falls back to memory, so the app still works,
 * just refreshing more often than once a week.
 */
const SB_URL = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const useSupabase = Boolean(SB_URL && SB_KEY);
const memory = new Map<string, { value: unknown; at: string }>();

export interface Stored<T> {
  value: T;
  at: string; // ISO time it was saved
}

/** Whether the last read or write could reach durable storage. */
export let kvDurable = true;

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
  return res.status === 204 || res.status === 201 ? null : res.json();
}

const FILE = path.join(process.cwd(), ".data", "kv.json");
async function fileAll(): Promise<Record<string, Stored<unknown>>> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return {};
  }
}

export async function kvGet<T>(key: string): Promise<Stored<T> | null> {
  const mem = memory.get(key) as Stored<T> | undefined;
  try {
    if (useSupabase) {
      const rows: { value: T; updated_at: string }[] = await sb(`kv?select=value,updated_at&key=eq.${encodeURIComponent(key)}`);
      const row = rows[0] ? { value: rows[0].value, at: rows[0].updated_at } : null;
      // Prefer whichever copy is newer, in case a write to the table failed earlier.
      // Durable only if what we return is the stored copy, not a memory-only one.
      const useRow = Boolean(row && (!mem || row.at >= mem.at));
      kvDurable = useRow || !mem;
      return useRow ? row : (mem ?? null);
    }
    if (process.env.VERCEL) {
      kvDurable = false;
      return mem ?? null;
    }
    const file = (await fileAll())[key] as Stored<T> | undefined;
    return file && (!mem || file.at >= mem.at) ? file : (mem ?? null);
  } catch (e) {
    console.warn(`kv read failed for ${key}: ${(e as Error).message}`);
    kvDurable = false;
    return mem ?? null;
  }
}

export async function kvSet<T>(key: string, value: T): Promise<void> {
  const at = new Date().toISOString();
  memory.set(key, { value, at });
  try {
    if (useSupabase) {
      await sb("kv?on_conflict=key", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ key, value, updated_at: at }),
      });
      kvDurable = true;
      return;
    }
    if (process.env.VERCEL) {
      kvDurable = false;
      return;
    }
    const all = await fileAll();
    all[key] = { value, at };
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(all));
  } catch (e) {
    console.warn(`kv write failed for ${key}: ${(e as Error).message}`);
    kvDurable = false;
  }
}

const leases = new Map<string, number>();
const owner = Math.random().toString(36).slice(2) + Date.now().toString(36); // this server instance

// PostgREST answers like this when the kv table hasn't been created yet.
const missingTable = (status: number, body: string) => status === 404 || /PGRST205|42P01|does not exist/i.test(body);

/**
 * Try to take a short lease on `key`, so only one server instance does a job (like the paid route
 * refresh) at a time. Atomic in Supabase: an expired lease is cleared, then an insert that ignores
 * duplicates either creates the row (we hold it) or returns nothing (someone else does).
 * Without the kv table it falls back to a lease within this instance; on any other storage error
 * it says no, so the caller reuses what it has rather than risk a second paid refresh.
 */
export async function kvClaim(key: string, ttlMs: number): Promise<boolean> {
  const now = Date.now();
  if ((leases.get(key) ?? 0) > now) return false;
  if (!useSupabase) {
    leases.set(key, now + ttlMs);
    return true;
  }
  const headers = { apikey: SB_KEY!, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" };
  try {
    const cutoff = new Date(now - ttlMs).toISOString();
    const del = await fetch(`${SB_URL}/rest/v1/kv?key=eq.${encodeURIComponent(key)}&updated_at=lt.${encodeURIComponent(cutoff)}`, {
      method: "DELETE",
      headers: { ...headers, Prefer: "return=minimal" },
      cache: "no-store",
    });
    if (!del.ok) {
      const body = await del.text();
      if (missingTable(del.status, body)) {
        leases.set(key, now + ttlMs);
        return true;
      }
      throw new Error(`Storage error (${del.status})`);
    }
    const res = await fetch(`${SB_URL}/rest/v1/kv?on_conflict=key`, {
      method: "POST",
      headers: { ...headers, Prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify({ key, value: { owner }, updated_at: new Date(now).toISOString() }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Storage error (${res.status})`);
    const rows = await res.json();
    const won = Array.isArray(rows) && rows.length > 0;
    if (won) leases.set(key, now + ttlMs);
    return won;
  } catch (e) {
    console.warn(`kv lease failed for ${key}: ${(e as Error).message}`);
    return false;
  }
}

/** Give a lease back early, once the job is done. Only removes it if this instance holds it. */
export async function kvRelease(key: string): Promise<void> {
  leases.delete(key);
  if (!useSupabase) return;
  try {
    await sb(`kv?key=eq.${encodeURIComponent(key)}&value->>owner=eq.${owner}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
  } catch {}
}

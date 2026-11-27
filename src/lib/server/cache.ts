// Tiny in-memory cache so repeated searches don't burn API quota.
// On serverless hosting this lives per warm instance, which is fine for two users.
const store = new Map<string, { at: number; value: unknown }>();
const TTL_MS = 6 * 60 * 60 * 1000;

export async function cached<T>(key: string, fn: () => Promise<T>, ttl = TTL_MS): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.value as T;
  const value = await fn();
  store.set(key, { at: Date.now(), value });
  return value;
}

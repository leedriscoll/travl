export const IATA = /^[A-Z]{3}$/;
export const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function intParam(v: string | null, def: number, min: number, max: number) {
  const n = Number(v ?? def);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : def;
}

export function originsParam(v: string | null): string[] | null {
  const list = (v ?? "").toUpperCase().split(",").filter(Boolean);
  if (!list.length || list.length > 10 || !list.every((c) => IATA.test(c))) return null;
  return [...new Set(list)];
}

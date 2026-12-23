export function parseFiniteNumber(raw: string): number | null {
  const n = Number(raw.trim());
  return raw.trim() === "" || !Number.isFinite(n) ? null : n;
}
export function parseBoundedNumber(
  raw: string,
  min: number,
  max: number,
  fallback: number,
): number {
  const p = parseFiniteNumber(raw);
  return p === null ? fallback : Math.min(max, Math.max(min, p));
}

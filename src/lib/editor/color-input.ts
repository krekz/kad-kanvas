const HEX_RE =
  /^#?([A-Fa-f0-9]{3}|[A-Fa-f0-9]{4}|[A-Fa-f0-9]{6}|[A-Fa-f0-9]{8})$/;
export function normalizeHexColor(raw: string): string | null {
  return HEX_RE.test(raw) ? `#${raw.replace(/^#/, "")}` : null;
}

const SWATCH_RE = /^#[0-9a-f]{6}$/i;
const SHORT_HEX_RE = /^#([0-9a-f]{3})$/i;

export function toSwatchValue(raw: string): string {
  if (SWATCH_RE.test(raw)) return raw;
  const expanded = SHORT_HEX_RE.exec(raw)?.[1]
    ?.split("")
    .map((c) => c + c)
    .join("");
  return expanded ? `#${expanded}` : "#000000";
}

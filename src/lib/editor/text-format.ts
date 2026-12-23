import type { TextObjectProps } from "../canvas/object-types";
import { FONT_STYLES } from "../canvas/object-types";

export type TextStyleKey = "b" | "i" | "u";

export function isBoldFontWeight(weight: string): boolean {
  if (weight === "bold") return true;
  const numeric = Number(weight);
  return Number.isFinite(numeric) && numeric >= 700;
}

export function unifyTextFormat(
  key: TextStyleKey,
  texts: TextObjectProps[],
): Partial<TextObjectProps> {
  const has = (p: TextObjectProps) =>
    key === "b"
      ? isBoldFontWeight(p.fontWeight)
      : key === "i"
        ? (p.fontStyle ?? FONT_STYLES.normal) === FONT_STYLES.italic
        : !!p.underline;
  const allHaveIt = texts.length > 0 && texts.every(has);
  switch (key) {
    case "b":
      return { fontWeight: allHaveIt ? "normal" : "bold" };
    case "i":
      return { fontStyle: allHaveIt ? FONT_STYLES.normal : FONT_STYLES.italic };
    case "u":
      return { underline: !allHaveIt };
  }
}

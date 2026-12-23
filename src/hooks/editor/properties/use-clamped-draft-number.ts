import { useState } from "react";
import {
  parseBoundedNumber,
  parseFiniteNumber,
} from "@/lib/editor/number-input";

export function useClampedDraftNumber(
  value: number,
  min: number,
  max: number,
  onChange: (next: number) => void,
  onCommit: () => void,
) {
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return {
    display: draft ?? String(value),
    editing: draft !== null,
    handleBlur: () => {
      if (draft === null) {
        onCommit();
        return;
      }
      setDraft(null);
      const committed = parseBoundedNumber(draft, min, max, value);
      if (committed !== value) onChange(committed);
      onCommit();
    },
    handleChange: (raw: string) => {
      setDraft(raw);
      if (raw === "") return;
      const parsed = parseFiniteNumber(raw);
      if (parsed !== null) onChange(clamp(parsed));
    },
  };
}

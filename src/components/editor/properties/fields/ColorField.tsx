import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { normalizeHexColor, toSwatchValue } from "@/lib/editor/color-input";
import { cn } from "@/lib/utils";
import Row from "./Row";

export default function ColorField({
  label,
  value,
  onUpdate,
  onCommit,
  ariaLabel,
  mixed = false,
  original = false,
  placeholder,
}: {
  label: string;
  value: string;
  onUpdate: (color: string) => void;
  onCommit: () => void;
  ariaLabel?: string;
  mixed?: boolean;
  original?: boolean;
  placeholder?: string | undefined;
}) {
  const id = useId();
  const [draft, setDraft] = useState(mixed ? "" : value);
  const [synced, setSynced] = useState({ mixed, value });

  if (value !== synced.value || mixed !== synced.mixed) {
    setSynced({ mixed, value });
    setDraft(mixed ? "" : value);
  }

  const invalid = draft !== "" && normalizeHexColor(draft) === null;

  const handleTextChange = (raw: string) => {
    setDraft(raw);
    const normalized = normalizeHexColor(raw);
    if (normalized !== null) onUpdate(normalized);
  };

  return (
    <Row htmlFor={id} label={label}>
      {original ? (
        <div
          className="relative h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-sidebar-border"
          style={{
            backgroundImage:
              "repeating-conic-gradient(#d4d4d4 0% 25%, #ffffff 0% 50%)",
            backgroundSize: "8px 8px",
          }}
        >
          <input
            aria-label={`${label} color picker`}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            onBlur={onCommit}
            onChange={(e) => onUpdate(toSwatchValue(e.target.value))}
            type="color"
            value={toSwatchValue(value)}
          />
        </div>
      ) : (
        <Input
          className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-sidebar-border p-0.5"
          id={id}
          onBlur={onCommit}
          onChange={(e) => handleTextChange(e.target.value)}
          type="color"
          value={toSwatchValue(value)}
        />
      )}
      <Input
        aria-invalid={invalid}
        aria-label={ariaLabel ?? `${label} hex value`}
        className={cn(
          "h-11 flex-1 px-2 text-sm uppercase tracking-wider",
          invalid && "border-destructive",
        )}
        onBlur={() => {
          setDraft(mixed ? "" : value);
          onCommit();
        }}
        onChange={(e) => handleTextChange(e.target.value)}
        placeholder={placeholder ?? (mixed ? "Mixed" : "#000000")}
        type="text"
        value={draft}
      />
    </Row>
  );
}

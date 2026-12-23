import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useClampedDraftNumber } from "../../../../hooks/editor/properties/use-clamped-draft-number";

export default function NumberSliderField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  onCommit,
  numberInput = true,
  formatValue = String,
  mixed = false,
  mixedLabel = "Mixed",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  onCommit: () => void;
  numberInput?: boolean;
  formatValue?: (value: number) => string;
  mixed?: boolean;
  mixedLabel?: string;
}) {
  const id = useId();
  const clamped = Math.min(max, Math.max(min, value));
  const draft = useClampedDraftNumber(value, min, max, onChange, onCommit);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-1">
        <Label
          className="text-[9px] text-muted-foreground uppercase tracking-[0.1em]"
          htmlFor={numberInput ? id : undefined}
        >
          {label}
        </Label>
        {numberInput ? (
          <Input
            className="h-7 w-16 px-1.5 text-right text-sm"
            id={id}
            max={max}
            min={min}
            onBlur={draft.handleBlur}
            onChange={(e) => draft.handleChange(e.target.value)}
            placeholder={mixed ? mixedLabel : undefined}
            step={step}
            type="number"
            value={mixed && !draft.editing ? "" : draft.display}
          />
        ) : (
          <span className="text-[10px] text-muted-foreground">
            {mixed ? mixedLabel : formatValue(clamped)}
          </span>
        )}
      </div>
      <Slider
        aria-label={label}
        max={max}
        min={min}
        onValueChange={([v]) => onChange(v)}
        onValueCommit={onCommit}
        step={step}
        value={[clamped]}
      />
    </div>
  );
}

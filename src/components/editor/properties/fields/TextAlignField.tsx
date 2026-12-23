import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { TextAlignment } from "@/lib/canvas/object-types";

export function TextAlignField({
  onChange,
  value,
}: {
  onChange: (align: TextAlignment) => void;
  value?: TextAlignment | undefined;
}) {
  return (
    <ToggleGroup
      {...(value === undefined ? {} : { value })}
      onValueChange={(next) => {
        if (next === "left" || next === "center" || next === "right")
          onChange(next);
      }}
      type="single"
    >
      <ToggleGroupItem aria-label="Align left" value="left">
        <AlignLeft size={16} />
      </ToggleGroupItem>
      <ToggleGroupItem aria-label="Align center" value="center">
        <AlignCenter size={16} />
      </ToggleGroupItem>
      <ToggleGroupItem aria-label="Align right" value="right">
        <AlignRight size={16} />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

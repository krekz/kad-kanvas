import { Button } from "@/components/ui/button";
import type { ElementObjectProps } from "@/lib/canvas/object-types";
import { isSvgElementSource } from "@/lib/canvas/canvas.zod";
import ColorField from "../fields/ColorField";
import PropertySection from "../fields/PropertySection";
export default function ElementProperties({
  props,
  onUpdate,
  onCommit,
}: {
  props: ElementObjectProps;
  onUpdate: (updates: Partial<ElementObjectProps>) => void;
  onCommit: () => void;
}) {
  if (!isSvgElementSource(props.src)) return null;

  return (
    <PropertySection title="Element">
      <div className="space-y-2">
        <ColorField
          label="Color"
          onCommit={onCommit}
          onUpdate={(fill) => onUpdate({ fill })}
          placeholder="Original"
          value={props.fill ?? ""}
        />
        {props.fill ? (
          <Button
            className="w-full"
            onClick={() => {
              onUpdate({ fill: null });
              onCommit();
            }}
            size="sm"
            variant="outline"
          >
            Reset to original
          </Button>
        ) : (
          <p className="text-muted-foreground text-xs">Original colors</p>
        )}
      </div>
    </PropertySection>
  );
}

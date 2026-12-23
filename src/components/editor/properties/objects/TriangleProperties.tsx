import type { TriangleObjectProps } from "@/lib/canvas/object-types";
import { CANVAS_WIDTH } from "@/lib/canvas/layout";
import ColorField from "../fields/ColorField";
import NumberSliderField from "../fields/NumberSliderField";
import PropertySection from "../fields/PropertySection";

export default function TriangleProperties({
  props,
  onUpdate,
  onCommit,
  maxHeight,
}: {
  onCommit: () => void;
  onUpdate: (u: Partial<TriangleObjectProps>) => void;
  props: TriangleObjectProps;
  maxHeight: number;
}) {
  return (
    <PropertySection title="Triangle">
      <ColorField
        label="Fill"
        onCommit={onCommit}
        onUpdate={(fill) => onUpdate({ fill })}
        value={props.fill}
      />

      <NumberSliderField
        label="Width"
        max={CANVAS_WIDTH}
        min={0}
        onChange={(width) => onUpdate({ width })}
        onCommit={onCommit}
        value={props.width ?? 0}
      />

      <NumberSliderField
        label="Height"
        max={maxHeight}
        min={0}
        onChange={(height) => onUpdate({ height })}
        onCommit={onCommit}
        value={props.height ?? 0}
      />
    </PropertySection>
  );
}

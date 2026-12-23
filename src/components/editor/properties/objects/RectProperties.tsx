import type { RectObjectProps } from "@/lib/canvas/object-types";
import { CANVAS_WIDTH } from "@/lib/canvas/layout";
import ColorField from "../fields/ColorField";
import NumberSliderField from "../fields/NumberSliderField";
import PropertySection from "../fields/PropertySection";

export default function RectProperties({
  props,
  onUpdate,
  onCommit,
  maxHeight,
}: {
  onCommit: () => void;
  onUpdate: (u: Partial<RectObjectProps>) => void;
  props: RectObjectProps;
  maxHeight: number;
}) {
  const maxRadius = Math.floor(
    Math.min(props.width ?? 200, props.height ?? 100) / 2,
  );
  return (
    <PropertySection title="Rectangle">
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

      <NumberSliderField
        label="Radius"
        max={maxRadius}
        min={0}
        onChange={(rx) => onUpdate({ rx })}
        onCommit={onCommit}
        value={Math.min(props.rx ?? 0, maxRadius)}
      />
    </PropertySection>
  );
}

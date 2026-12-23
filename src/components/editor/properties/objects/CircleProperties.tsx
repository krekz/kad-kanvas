import type { CircleObjectProps } from "@/lib/canvas/object-types";
import ColorField from "../fields/ColorField";
import NumberSliderField from "../fields/NumberSliderField";
import PropertySection from "../fields/PropertySection";

export default function CircleProperties({
  props,
  onUpdate,
  onCommit,
}: {
  onCommit: () => void;
  onUpdate: (u: Partial<CircleObjectProps>) => void;
  props: CircleObjectProps;
}) {
  return (
    <PropertySection title="Circle">
      <ColorField
        label="Fill"
        onCommit={onCommit}
        onUpdate={(fill) => onUpdate({ fill })}
        value={props.fill}
      />

      <NumberSliderField
        label="Radius"
        max={400}
        min={0}
        onChange={(radius) => onUpdate({ radius })}
        onCommit={onCommit}
        value={props.radius}
      />
    </PropertySection>
  );
}

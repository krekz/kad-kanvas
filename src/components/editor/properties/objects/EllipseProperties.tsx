import type { EllipseObjectProps } from "@/lib/canvas/object-types";
import ColorField from "../fields/ColorField";
import NumberSliderField from "../fields/NumberSliderField";
import PropertySection from "../fields/PropertySection";

export default function EllipseProperties({
  props,
  onUpdate,
  onCommit,
}: {
  onCommit: () => void;
  onUpdate: (u: Partial<EllipseObjectProps>) => void;
  props: EllipseObjectProps;
}) {
  return (
    <PropertySection title="Ellipse">
      <ColorField
        label="Fill"
        onCommit={onCommit}
        onUpdate={(fill) => onUpdate({ fill })}
        value={props.fill}
      />

      <NumberSliderField
        label="Radius X"
        max={400}
        min={0}
        onChange={(rx) => onUpdate({ rx })}
        onCommit={onCommit}
        value={props.rx}
      />

      <NumberSliderField
        label="Radius Y"
        max={400}
        min={0}
        onChange={(ry) => onUpdate({ ry })}
        onCommit={onCommit}
        value={props.ry}
      />
    </PropertySection>
  );
}

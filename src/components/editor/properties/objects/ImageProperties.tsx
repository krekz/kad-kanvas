import type { ImageObjectProps } from "@/lib/canvas/object-types";
import type { ObjectProps } from "@/lib/canvas/canvas.zod";
import NumberSliderField from "../fields/NumberSliderField";
import PropertySection from "../fields/PropertySection";

const FALLBACK_RADIUS_MAX = 200;

export default function ImageProperties({
  props,
  onUpdate,
  onCommit,
}: {
  onUpdate: (u: Partial<ObjectProps>) => void;
  onCommit: () => void;
  props: ImageObjectProps;
}) {
  const shortestSide = Math.min(
    props.width ?? props.naturalWidth ?? 0,
    props.height ?? props.naturalHeight ?? 0,
  );
  const maxRadius =
    shortestSide > 0 ? Math.floor(shortestSide / 2) : FALLBACK_RADIUS_MAX;
  return (
    <PropertySection defaultOpen={false} title="Image">
      <NumberSliderField
        label="Radius"
        max={maxRadius}
        min={0}
        onChange={(borderRadius) => onUpdate({ borderRadius })}
        onCommit={onCommit}
        value={props.borderRadius ?? 0}
      />
    </PropertySection>
  );
}

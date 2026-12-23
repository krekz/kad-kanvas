import {
  DEFAULT_BORDER_COLOR,
  MAX_BORDER_WIDTH,
} from "@/lib/canvas/canvas.zod";

import ColorField from "../fields/ColorField";
import NumberSliderField from "../fields/NumberSliderField";
import PropertySection from "../fields/PropertySection";

type BorderProps = {
  stroke?: string | undefined;
  strokeWidth?: number | undefined;
};

export default function BorderProperties({
  props,
  onUpdate,
  onCommit,
}: {
  props: BorderProps;
  onUpdate: (updates: Partial<BorderProps>) => void;
  onCommit: () => void;
}) {
  return (
    <PropertySection defaultOpen={false} title="Border">
      <ColorField
        label="Border color"
        onCommit={onCommit}
        onUpdate={(stroke) => onUpdate({ stroke })}
        value={props.stroke ?? DEFAULT_BORDER_COLOR}
      />
      <NumberSliderField
        label="Border thickness"
        max={MAX_BORDER_WIDTH}
        min={0}
        onChange={(strokeWidth) => onUpdate({ strokeWidth })}
        onCommit={onCommit}
        value={props.strokeWidth ?? 0}
      />
    </PropertySection>
  );
}

import type { LineObjectProps } from "@/lib/canvas/object-types";
import type { StrokeObjectProps } from "@/lib/canvas/canvas.zod";
import {
  DEFAULT_STROKE_HARDNESS,
  MAX_STROKE_WIDTH,
} from "@/lib/canvas/canvas.zod";
import ColorField from "../fields/ColorField";
import NumberSliderField from "../fields/NumberSliderField";
import PropertySection from "../fields/PropertySection";

export default function LineProperties({
  props,
  onUpdate,
  onCommit,
}: {
  onCommit: () => void;
  onUpdate: (
    u: Partial<Pick<StrokeObjectProps, "hardness" | "stroke" | "strokeWidth">>,
  ) => void;
  props: LineObjectProps | StrokeObjectProps;
}) {
  return (
    <PropertySection title={props.type === "stroke" ? "Drawing" : "Line"}>
      <ColorField
        label="Stroke"
        onCommit={onCommit}
        onUpdate={(stroke) => onUpdate({ stroke })}
        value={props.stroke}
      />

      <NumberSliderField
        label="Width"
        max={MAX_STROKE_WIDTH}
        min={props.type === "stroke" ? 1 : 0}
        onChange={(strokeWidth) => onUpdate({ strokeWidth })}
        onCommit={onCommit}
        value={props.strokeWidth}
      />
      {props.type === "stroke" && (
        <NumberSliderField
          formatValue={(value) => `${value}%`}
          label="Hardness"
          max={100}
          min={0}
          onChange={(hardness) => onUpdate({ hardness })}
          onCommit={onCommit}
          value={props.hardness ?? DEFAULT_STROKE_HARDNESS}
        />
      )}
    </PropertySection>
  );
}

import {
  opacityPercent,
  supportsBorder,
} from "@/lib/editor/properties/property-panel-values";
import type { ObjectProps, SerializedObject } from "@/lib/canvas/canvas.zod";
import BorderProperties from "./appearance/BorderProperties";
import NumberSliderField from "./fields/NumberSliderField";
import PropertySection from "./fields/PropertySection";
import SingleObjectSections from "./SingleObjectSections";

export function SingleObjectBlock({
  elements,
  fontOptions,
  onCommit,
  onUpdateFor,
  object,
  sizeCapHeight,
}: {
  elements: boolean;
  fontOptions?: readonly string[] | undefined;
  onCommit: () => void;
  onUpdateFor: (id: string | null, updates: Partial<ObjectProps>) => void;
  object: SerializedObject;
  sizeCapHeight: number;
}) {
  return (
    <>
      <SingleObjectSections
        elements={elements}
        fontOptions={fontOptions}
        maxHeight={sizeCapHeight}
        object={object}
        onCommit={onCommit}
        onUpdate={(updates) => onUpdateFor(object.id, updates)}
      />
      {supportsBorder(object.props) && (
        <BorderProperties
          onCommit={onCommit}
          onUpdate={(updates) => onUpdateFor(object.id, updates)}
          props={object.props}
        />
      )}
      <PropertySection defaultOpen={false} title="Visibility">
        <NumberSliderField
          formatValue={(value) => `${value}%`}
          label={object.props.type === "group" ? "Group opacity" : "Opacity"}
          max={100}
          min={0}
          onChange={(opacity) =>
            onUpdateFor(object.id, { opacity: opacity / 100 })
          }
          onCommit={onCommit}
          value={opacityPercent(object.props.opacity)}
        />
      </PropertySection>
    </>
  );
}

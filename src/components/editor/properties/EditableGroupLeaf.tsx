import {
  opacityPercent,
  supportsBorder,
} from "@/lib/editor/properties/property-panel-values";
import type { ObjectProps, SerializedObject } from "@/lib/canvas/canvas.zod";
import BorderProperties from "./appearance/BorderProperties";
import ShadowProperties from "./appearance/ShadowProperties";
import NumberSliderField from "./fields/NumberSliderField";
import PropertySection from "./fields/PropertySection";
import SingleObjectSections from "./SingleObjectSections";

export function EditableGroupLeaf({
  elements,
  fontOptions,
  groupLeaf,
  groupLeafHeight,
  groupLockedContents,
  onUpdateFor,
  shadow,
  shadowCaption,
  singleCommit,
}: {
  elements: boolean;
  fontOptions?: readonly string[] | undefined;
  groupLeaf: SerializedObject;
  groupLeafHeight: number;
  groupLockedContents: number;
  onUpdateFor: (id: string | null, updates: Partial<ObjectProps>) => void;
  shadow: ObjectProps["shadow"];
  shadowCaption: string | undefined;
  singleCommit: () => void;
}) {
  return (
    <>
      <p className="text-muted-foreground text-xs">
        1 editable content
        {groupLockedContents > 0 ? ` · ${groupLockedContents} locked` : ""}
      </p>
      <SingleObjectSections
        elements={elements}
        fontOptions={fontOptions}
        maxHeight={groupLeafHeight}
        object={groupLeaf}
        onCommit={singleCommit}
        onUpdate={(updates) => onUpdateFor(groupLeaf.id, updates)}
      />
      {supportsBorder(groupLeaf.props) && (
        <BorderProperties
          onCommit={singleCommit}
          onUpdate={(updates) => onUpdateFor(groupLeaf.id, updates)}
          props={groupLeaf.props}
        />
      )}
      <PropertySection defaultOpen={false} title="Visibility">
        <NumberSliderField
          formatValue={(value) => `${value}%`}
          label="Opacity"
          max={100}
          min={0}
          onChange={(opacity) =>
            onUpdateFor(groupLeaf.id, { opacity: opacity / 100 })
          }
          onCommit={singleCommit}
          value={opacityPercent(groupLeaf.props.opacity)}
        />
      </PropertySection>
      <ShadowProperties
        caption={shadowCaption}
        label="Shadow"
        onCommit={singleCommit}
        onUpdate={(updates) => onUpdateFor(groupLeaf.id, updates)}
        shadow={shadow}
      />
    </>
  );
}

import { opacityPercent } from "@/lib/editor/properties/property-panel-values";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";
import { useBatchedCommit } from "../../../hooks/editor/properties/use-batched-commit";
import NumberSliderField from "./fields/NumberSliderField";
import PropertySection from "./fields/PropertySection";
import MultiShadowProperties from "./multi/MultiShadowProperties";

export default function GroupContainerSection({
  group,
}: {
  group: SerializedObject;
}) {
  const updateObjects = useEditorCanvasStore((state) => state.updateObjects);
  const batch = useBatchedCommit(group.id);
  return (
    <PropertySection title="Group">
      <NumberSliderField
        formatValue={(value) => `${value}%`}
        label="Group opacity"
        max={100}
        min={0}
        onChange={(value) =>
          batch.run(() =>
            updateObjects([
              { id: group.id, updates: { opacity: value / 100 } },
            ]),
          )
        }
        onCommit={batch.commit}
        value={opacityPercent(group.props.opacity)}
      />
      <MultiShadowProperties batch={batch} units={[group]} variant="group" />
    </PropertySection>
  );
}

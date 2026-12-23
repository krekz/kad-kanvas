import { commonValue } from "@/lib/editor/properties/multi/multi-selection-values";
import { opacityPercent } from "@/lib/editor/properties/property-panel-values";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { ObjectProps, SerializedObject } from "@/lib/canvas/canvas.zod";
import type { BatchedCommit } from "../../../../hooks/editor/properties/use-batched-commit";
import NumberSliderField from "../fields/NumberSliderField";
import MultiShadowProperties from "./MultiShadowProperties";

export default function MultiOpacityShadowControls({
  batch,
  units,
}: {
  batch: BatchedCommit;
  units: SerializedObject[];
}) {
  const updateObjects = useEditorCanvasStore((state) => state.updateObjects);
  const opacity = commonValue(
    units.map((unit) => opacityPercent(unit.props.opacity)),
  );
  return (
    <>
      <NumberSliderField
        formatValue={(value) => `${value}%`}
        label="Selection opacity"
        max={100}
        min={0}
        mixed={opacity.mixed}
        onChange={(value) =>
          batch.run(() =>
            updateObjects(
              units.map((unit) => ({
                id: unit.id,
                updates: {
                  opacity: value / 100,
                } satisfies Partial<ObjectProps>,
              })),
            ),
          )
        }
        onCommit={batch.commit}
        value={opacity.value}
      />
      <MultiShadowProperties batch={batch} units={units} />
    </>
  );
}

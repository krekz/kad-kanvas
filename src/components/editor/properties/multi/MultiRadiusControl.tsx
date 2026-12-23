import { maxCornerRadius } from "@/lib/editor/multi-edit";
import {
  commonValue,
  radiusValue,
} from "@/lib/editor/properties/multi/multi-selection-values";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";
import type { BatchedCommit } from "../../../../hooks/editor/properties/use-batched-commit";
import NumberSliderField from "../fields/NumberSliderField";

export default function MultiRadiusControl({
  batch,
  leaves,
}: {
  batch: BatchedCommit;
  leaves: SerializedObject[];
}) {
  const updateObjects = useEditorCanvasStore((state) => state.updateObjects);
  const radius = commonValue(leaves.map(radiusValue));
  const max = Math.min(...leaves.map((leaf) => maxCornerRadius(leaf.props)));
  const update = (value: number) =>
    batch.run(() =>
      updateObjects(
        leaves.map((leaf) => ({
          id: leaf.id,
          updates:
            leaf.props.type === "rect"
              ? { rx: value }
              : { borderRadius: value },
        })),
      ),
    );
  return (
    <NumberSliderField
      label="Corner radius"
      max={max}
      min={0}
      mixed={radius.mixed}
      onChange={update}
      onCommit={batch.commit}
      value={radius.value}
    />
  );
}

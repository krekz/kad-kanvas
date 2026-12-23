import {
  commonValue,
  strokeColor,
  strokeWidth,
} from "@/lib/editor/properties/multi/multi-selection-values";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { MAX_BORDER_WIDTH } from "@/lib/canvas/canvas.zod";
import type { ObjectProps, SerializedObject } from "@/lib/canvas/canvas.zod";
import type { BatchedCommit } from "../../../../hooks/editor/properties/use-batched-commit";
import ColorField from "../fields/ColorField";
import NumberSliderField from "../fields/NumberSliderField";

export default function MultiStrokeControls({
  batch,
  leaves,
}: {
  batch: BatchedCommit;
  leaves: SerializedObject[];
}) {
  const updateObjects = useEditorCanvasStore((state) => state.updateObjects);
  const stroke = commonValue(leaves.map(strokeColor));
  const widths = commonValue(leaves.map(strokeWidth));
  const update = (updates: Partial<ObjectProps>) =>
    batch.run(() =>
      updateObjects(leaves.map((leaf) => ({ id: leaf.id, updates }))),
    );
  return (
    <>
      <ColorField
        label="Stroke"
        mixed={stroke.mixed}
        onCommit={batch.commit}
        onUpdate={(value) => update({ stroke: value })}
        value={stroke.value}
      />
      <NumberSliderField
        label="Stroke width"
        max={MAX_BORDER_WIDTH}
        min={0}
        mixed={widths.mixed}
        onChange={(value) => update({ strokeWidth: value })}
        onCommit={batch.commit}
        value={widths.value}
      />
    </>
  );
}

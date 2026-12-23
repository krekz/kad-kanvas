import { Button } from "@/components/ui/button";
import {
  commonValue,
  fillValue,
  isElementObject,
} from "@/lib/editor/properties/multi/multi-selection-values";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { ObjectProps, SerializedObject } from "@/lib/canvas/canvas.zod";
import { isSvgElementSource } from "@/lib/canvas/canvas.zod";
import type { BatchedCommit } from "../../../../hooks/editor/properties/use-batched-commit";
import ColorField from "../fields/ColorField";

export default function MultiFillControls({
  batch,
  leaves,
}: {
  batch: BatchedCommit;
  leaves: SerializedObject[];
}) {
  const updateObjects = useEditorCanvasStore((state) => state.updateObjects);
  const fillValues = leaves.map(fillValue);
  const allOriginal = fillValues.every((value) => value === null);
  const fill = commonValue(fillValues.map((value) => value ?? "original"));
  const everyTargetIsSvg = leaves.every(
    (leaf) => isElementObject(leaf) && isSvgElementSource(leaf.props.src),
  );
  const update = (updates: Partial<ObjectProps>) =>
    batch.run(() =>
      updateObjects(leaves.map((leaf) => ({ id: leaf.id, updates }))),
    );
  return (
    <>
      <ColorField
        label="Fill"
        mixed={fill.mixed && !allOriginal}
        onCommit={batch.commit}
        onUpdate={(value) => update({ fill: value })}
        original={allOriginal}
        placeholder={allOriginal ? "Original colors" : undefined}
        value={allOriginal ? "" : (fillValues.find((value) => value) ?? "")}
      />
      {everyTargetIsSvg && !allOriginal && (
        <Button
          className="w-full"
          onClick={() => {
            update({ fill: null });
            batch.commit();
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          Reset to original
        </Button>
      )}
    </>
  );
}

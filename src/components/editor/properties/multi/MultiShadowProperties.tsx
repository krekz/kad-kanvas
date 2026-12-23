import { Button } from "@/components/ui/button";
import type { ShadowProps } from "@/lib/canvas/object-types";
import { DEFAULT_SHADOW } from "@/lib/editor/properties/appearance/shadow-defaults";
import { commonValue } from "@/lib/editor/properties/multi/multi-selection-values";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";
import type { BatchedCommit } from "../../../../hooks/editor/properties/use-batched-commit";
import ColorField from "../fields/ColorField";
import NumberSliderField from "../fields/NumberSliderField";

export default function MultiShadowProperties({
  batch,
  units,
  variant = "selection",
}: {
  batch: BatchedCommit;
  units: SerializedObject[];
  variant?: "group" | "selection";
}) {
  const group = variant === "group";
  const labels = group
    ? {
        add: "Add group shadow",
        blur: "Group shadow blur",
        color: "Group shadow color",
        offsetX: "Group shadow offset X",
        offsetY: "Group shadow offset Y",
        remove: "Remove group shadow",
      }
    : {
        add: "Add shadow",
        blur: "Blur",
        color: "Shadow color",
        offsetX: "Offset X",
        offsetY: "Offset Y",
        remove: "Remove shadow",
      };
  const updateObjects = useEditorCanvasStore((state) => state.updateObjects);
  const shadows = units.flatMap((unit) =>
    unit.props.shadow ? [unit.props.shadow] : [],
  );
  const allShadows = shadows.length === units.length;
  const noShadows = shadows.length === 0;
  const mixedShadows = !allShadows && !noShadows;
  const blur = commonValue(shadows.map((shadow) => shadow.blur));
  const offsetX = commonValue(shadows.map((shadow) => shadow.offsetX));
  const offsetY = commonValue(shadows.map((shadow) => shadow.offsetY));
  const color = commonValue(shadows.map((shadow) => shadow.color));

  const updateShadow = (changed: Partial<ShadowProps>) => {
    batch.run(() =>
      updateObjects(
        units.map((unit) => ({
          id: unit.id,
          updates: {
            shadow: { ...(unit.props.shadow ?? DEFAULT_SHADOW), ...changed },
          },
        })),
      ),
    );
  };

  const toggle = () => {
    batch.run(() =>
      updateObjects(
        units.map((unit) => ({
          id: unit.id,
          updates: {
            shadow: allShadows
              ? undefined
              : (unit.props.shadow ?? DEFAULT_SHADOW),
          },
        })),
      ),
    );
    batch.commit();
  };

  return (
    <>
      {allShadows && (
        <>
          <NumberSliderField
            label={labels.blur}
            max={100}
            min={0}
            mixed={blur.mixed}
            onChange={(value) => updateShadow({ blur: value })}
            onCommit={batch.commit}
            value={blur.value}
          />
          <NumberSliderField
            label={labels.offsetX}
            max={100}
            min={-100}
            mixed={offsetX.mixed}
            onChange={(value) => updateShadow({ offsetX: value })}
            onCommit={batch.commit}
            value={offsetX.value}
          />
          <NumberSliderField
            label={labels.offsetY}
            max={100}
            min={-100}
            mixed={offsetY.mixed}
            onChange={(value) => updateShadow({ offsetY: value })}
            onCommit={batch.commit}
            value={offsetY.value}
          />
          <ColorField
            ariaLabel={`${labels.color} hex value`}
            label={labels.color}
            mixed={color.mixed}
            onCommit={batch.commit}
            onUpdate={(value) => updateShadow({ color: value })}
            value={color.value}
          />
        </>
      )}
      <Button
        className="w-full border-dashed"
        onClick={toggle}
        size="sm"
        type="button"
        variant="outline"
      >
        {allShadows
          ? labels.remove
          : mixedShadows
            ? "Enable shadow for all"
            : labels.add}
      </Button>
    </>
  );
}

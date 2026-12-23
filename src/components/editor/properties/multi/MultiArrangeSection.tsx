import { Button } from "@/components/ui/button";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import PropertySection from "../fields/PropertySection";

const ALIGNMENTS = [
  ["left", "Left", "Align left edges"],
  ["center", "Middle", "Align to the middle of the canvas"],
  ["right", "Right", "Align right edges"],
] as const;

export default function MultiArrangeSection() {
  const alignObjects = useEditorCanvasStore((state) => state.alignObjects);
  return (
    <PropertySection title="Arrange">
      <div className="grid grid-cols-3 gap-1">
        {ALIGNMENTS.map(([axis, label, description]) => (
          <Button
            aria-label={description}
            key={axis}
            onClick={() => alignObjects(axis, "canvas")}
            size="sm"
            title={description}
            type="button"
            variant="ghost"
          >
            {label}
          </Button>
        ))}
      </div>
    </PropertySection>
  );
}

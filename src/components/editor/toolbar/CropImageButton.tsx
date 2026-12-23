import { Crop } from "lucide-react";
import TooltipButton from "@/components/editor/toolbar/TooltipButton";
import { useCropTarget } from "@/hooks/editor/toolbar/use-crop-target";
import { startCropTarget } from "@/lib/canvas/gallery-crop";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

function CropImageButton() {
  const { kind, selectedId } = useCropTarget();
  return (
    <TooltipButton
      disabled={!kind}
      label="Crop"
      onClick={() => {
        if (!selectedId || !kind) return;
        const store = useEditorCanvasStore.getState();
        startCropTarget(selectedId, kind, (crop) => {
          store.pushHistory();
          store.updateObject(selectedId, crop);
        });
      }}
    >
      <Crop size={16} />
    </TooltipButton>
  );
}

export default CropImageButton;

import { RotateCcw } from "lucide-react";
import TooltipButton from "@/components/editor/toolbar/TooltipButton";
import { useCropTarget } from "@/hooks/editor/toolbar/use-crop-target";
import { resetCropTarget } from "@/lib/canvas/gallery-crop";

function ResetCropButton() {
  const { kind, selectedId } = useCropTarget();
  return (
    <TooltipButton
      disabled={!kind}
      label="Reset crop"
      onClick={() => {
        if (!selectedId || !kind) return;
        resetCropTarget(selectedId, kind);
      }}
    >
      <RotateCcw size={16} />
    </TooltipButton>
  );
}

export default ResetCropButton;

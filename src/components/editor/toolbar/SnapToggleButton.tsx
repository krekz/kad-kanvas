import { Magnet } from "lucide-react";
import TooltipButton from "@/components/editor/toolbar/TooltipButton";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";

function SnapToggleButton() {
  const snapEnabled = useEditorCanvasRuntimeStore((s) => s.snapEnabled);
  const setSnapEnabled = useEditorCanvasRuntimeStore((s) => s.setSnapEnabled);
  return (
    <TooltipButton
      aria-pressed={snapEnabled}
      label={snapEnabled ? "Disable snapping" : "Enable snapping"}
      onClick={() => setSnapEnabled(!snapEnabled)}
      variant={snapEnabled ? "secondary" : "ghost"}
    >
      <Magnet size={16} />
    </TooltipButton>
  );
}

export default SnapToggleButton;

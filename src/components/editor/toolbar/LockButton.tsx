import { LockKeyhole } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import TooltipButton from "@/components/editor/toolbar/TooltipButton";
import { selectionIds } from "@/lib/canvas/group-tree";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

function LockButton({ disabled = false }: { disabled?: boolean } = {}) {
  const selection = useEditorCanvasStore(
    useShallow((s) => ({
      multiSelectedIds: s.multiSelectedIds,
      selectedObjectId: s.selectedObjectId,
    })),
  );
  const toggleLock = useEditorCanvasStore((s) => s.toggleLock);
  return (
    <TooltipButton
      disabled={disabled}
      label="Toggle lock"
      onClick={() => {
        const ids = selectionIds(selection);
        if (ids.length > 0) toggleLock(ids);
      }}
    >
      <LockKeyhole size={16} />
    </TooltipButton>
  );
}

export default LockButton;

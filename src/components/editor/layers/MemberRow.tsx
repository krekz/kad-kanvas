import { ActiveSelection } from "fabric";
import { LayerActions } from "@/components/editor/layers/LayerActions";
import { useLayerLabel } from "@/hooks/editor/use-layer-label";
import { getFabricCanvas } from "@/lib/canvas/gallery-crop";
import { isObjectLocked } from "@/lib/canvas/group-tree";
import {
  focusEditorViewport,
  revealEditorSelection,
} from "@/lib/editor/editor-viewport";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";

export function MemberRow({ child }: { child: SerializedObject }) {
  const selectedObjectId = useEditorCanvasStore((s) => s.selectedObjectId);
  const multiSelectedIds = useEditorCanvasStore((s) => s.multiSelectedIds);
  const selectObject = useEditorCanvasStore((s) => s.selectObject);
  const toggleLock = useEditorCanvasStore((s) => s.toggleLock);
  const removeObject = useEditorCanvasStore((s) => s.removeObject);

  const isSelected =
    child.id === selectedObjectId || multiSelectedIds.includes(child.id);
  const isLocked = child.props.locked === true;

  const label = useLayerLabel(child);
  const truncated = label.length > 13 ? `${label.slice(0, 13)}..` : label;

  return (
    <div
      className={`mx-2 my-1 flex min-w-0 items-center gap-1 rounded-xl border py-1 pr-2 pl-4 text-sm  ${
        isSelected
          ? "border-primary/30 bg-sidebar-accent shadow-xs"
          : isLocked
            ? "border-transparent bg-muted/50"
            : "border-transparent hover:border-sidebar-border hover:bg-sidebar-accent"
      }`}
    >
      <button
        aria-label={label}
        aria-pressed={isSelected}
        className="min-h-11 min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => {
          const store = useEditorCanvasStore.getState();
          if (isObjectLocked(store.objects, child.id)) return;
          const canvas = getFabricCanvas();
          if (canvas?.getActiveObject() instanceof ActiveSelection)
            canvas.discardActiveObject();
          selectObject(child.id);
          if (useEditorCanvasStore.getState().selectedObjectId !== child.id)
            return;
          revealEditorSelection(child.id);
          focusEditorViewport();
        }}
        title={label}
        type="button"
      >
        {truncated}
      </button>
      <LayerActions
        isLocked={isLocked}
        onDelete={() => removeObject(child.id)}
        onToggleLock={() => toggleLock([child.id])}
      />
    </div>
  );
}

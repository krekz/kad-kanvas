import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { LayerActions } from "@/components/editor/layers/LayerActions";
import { Button } from "@/components/ui/button";
import { useLayerLabel } from "@/hooks/editor/use-layer-label";
import {
  focusEditorViewport,
  revealEditorSelection,
} from "@/lib/editor/editor-viewport";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";

export function SortableLayerItem({ obj }: { obj: SerializedObject }) {
  const selectedObjectId = useEditorCanvasStore((s) => s.selectedObjectId);
  const multiSelectedIds = useEditorCanvasStore((s) => s.multiSelectedIds);
  const selectObject = useEditorCanvasStore((s) => s.selectObject);
  const toggleLock = useEditorCanvasStore((s) => s.toggleLock);
  const removeObject = useEditorCanvasStore((s) => s.removeObject);

  const isSelected =
    obj.id === selectedObjectId || multiSelectedIds.includes(obj.id);

  const onSelect = () => {
    selectObject(obj.id);
    if (useEditorCanvasStore.getState().selectedObjectId !== obj.id) return;
    revealEditorSelection(obj.id);
    focusEditorViewport();
  };
  const onToggleLock = () => toggleLock([obj.id]);
  const onDelete = () => removeObject(obj.id);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: obj.id });

  const style = {
    opacity: isDragging ? 0.5 : 1,
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const rawLabel = useLayerLabel(obj);
  const truncated =
    rawLabel.length > 13 ? `${rawLabel.slice(0, 13)}..` : rawLabel;

  const isLocked = obj.props.locked === true;

  return (
    <div
      className={`mx-2 my-1 flex min-w-0 items-center gap-1 rounded-xl border px-2 py-1.5 text-sm  ${
        isSelected
          ? "border-primary/30 bg-sidebar-accent shadow-xs"
          : isLocked
            ? "border-transparent bg-muted/50"
            : "border-transparent hover:border-sidebar-border hover:bg-sidebar-accent"
      } ${isDragging ? "bg-sidebar-accent shadow-md" : ""}`}
      data-layer-item=""
      ref={setNodeRef}
      style={style}
    >
      <Button
        aria-label={`Reorder ${rawLabel}`}
        className="relative cursor-grab after:absolute after:-inset-2 after:content-['']"
        size="icon-sm"
        variant="ghost"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={14} />
      </Button>
      <button
        aria-label={rawLabel}
        aria-pressed={isSelected}
        className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={onSelect}
        title={rawLabel}
        type="button"
      >
        {truncated}
      </button>
      <LayerActions
        isLocked={isLocked}
        onDelete={onDelete}
        onToggleLock={onToggleLock}
      />
    </div>
  );
}

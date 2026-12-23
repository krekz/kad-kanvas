import { Copy, Redo2, Trash2, Undo2 } from "lucide-react";
import { CanvasZoomControls } from "@/components/editor/toolbar/CanvasZoomControls";
import CropImageButton from "@/components/editor/toolbar/CropImageButton";
import Divider from "@/components/editor/toolbar/Divider";
import GroupButtons from "@/components/editor/toolbar/GroupButtons";
import LockButton from "@/components/editor/toolbar/LockButton";
import ResetCropButton from "@/components/editor/toolbar/ResetCropButton";
import SnapToggleButton from "@/components/editor/toolbar/SnapToggleButton";
import TooltipButton from "@/components/editor/toolbar/TooltipButton";
import { ToolbarHeader } from "@/components/editor/toolbar/ToolbarHeader";
import { editingGroupOf, findObject } from "@/lib/canvas/group-tree";
import { CARD_SECTIONS } from "@/lib/editor/editor-canvas-schema";
import { objectName } from "@/lib/editor/layers/layer-label";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { elementDisplayNames } from "@/lib/editor/layers/layer-label";

export function Toolbar({
  cardTitle,
  headerActions,
  publishBar,
}: {
  cardTitle: string;
  headerActions?: React.ReactNode;
  publishBar?: React.ReactNode;
}) {
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const removeObject = useEditorCanvasStore((s) => s.removeObject);
  const removeObjects = useEditorCanvasStore((s) => s.removeObjects);
  const duplicateSelected = useEditorCanvasStore((s) => s.duplicateSelected);
  const undo = useEditorCanvasStore((s) => s.undo);
  const redo = useEditorCanvasStore((s) => s.redo);
  const selectedObjectId = useEditorCanvasStore((s) => s.selectedObjectId);
  const zoom = useEditorCanvasRuntimeStore((s) => s.zoom);
  const triggerZoom = useEditorCanvasRuntimeStore((s) => s.triggerZoom);
  const multiSelectedIds = useEditorCanvasStore((s) => s.multiSelectedIds);
  const history = useEditorCanvasStore((s) => s.history);
  const activeSection = useEditorCanvasStore((s) => s.activeSection);
  const objects = useEditorCanvasStore((s) => s.objects);
  const editingGroupId = useEditorCanvasStore((s) => s.editingGroupId);
  const editingGroup = editingGroupOf(objects, editingGroupId);

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  const hasSelection = !!selectedObjectId || multiSelectedIds.length > 0;
  const selectedObj = selectedObjectId
    ? findObject(objects, selectedObjectId)
    : null;
  const elementNames = elementDisplayNames(objects);
  const selectedLabel = selectedObj
    ? objectName(selectedObj, elementNames)
    : "";
  let selectionLabel = "Select an object to edit";
  if (editingGroup) {
    selectionLabel = `Editing ${editingGroup.name}${selectedLabel ? ` · ${selectedLabel}` : ""}`;
  } else if (selectedObj) {
    selectionLabel = selectedLabel;
  } else if (multiSelectedIds.length > 1) {
    selectionLabel = `${multiSelectedIds.length} selected`;
  }

  return (
    <header
      className="relative z-35 shrink-0 border-b border-border bg-card font-sans"
      data-editor-toolbar=""
    >
      <div className="flex min-h-14 min-w-0 items-center gap-1 px-3 py-1.5 sm:px-4">
        <ToolbarHeader cardTitle={cardTitle} />
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-1">
          <TooltipButton
            disabled={readOnly || !selectedObjectId}
            label="Duplicate"
            onClick={() => duplicateSelected()}
          >
            <Copy size={16} />
          </TooltipButton>
          <TooltipButton
            disabled={readOnly || !hasSelection}
            label="Delete"
            onClick={() => {
              if (multiSelectedIds.length > 0) removeObjects(multiSelectedIds);
              else if (selectedObjectId) removeObject(selectedObjectId);
            }}
          >
            <Trash2 size={16} />
          </TooltipButton>
          <Divider />
          <GroupButtons />
          <LockButton disabled={!hasSelection} />
          <Divider />
          <CropImageButton />
          <ResetCropButton />
          <Divider />
          <div className="flex items-center gap-0.5">
            <TooltipButton
              disabled={readOnly || !canUndo}
              label="Undo"
              onClick={undo}
            >
              <Undo2 size={16} />
            </TooltipButton>
            <TooltipButton
              disabled={readOnly || !canRedo}
              label="Redo"
              onClick={redo}
            >
              <Redo2 size={16} />
            </TooltipButton>
          </div>
          <SnapToggleButton />
          <Divider />
          <div className="ml-auto hidden shrink-0 items-center gap-1 2xl:flex">
            <span
              aria-live="polite"
              className="font-semibold text-[10px] text-muted-foreground uppercase tracking-[0.14em]"
            >
              {activeSection === CARD_SECTIONS.front ? "Front" : "Content"} ·{" "}
              {selectionLabel}
            </span>
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${hasSelection ? "bg-primary" : "bg-muted-foreground/40"}`}
            />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {publishBar}
          {headerActions}
          <CanvasZoomControls
            className="hidden shrink-0 xl:flex"
            onChange={(next) => triggerZoom?.(next)}
            zoom={zoom}
          />
        </div>
      </div>
    </header>
  );
}

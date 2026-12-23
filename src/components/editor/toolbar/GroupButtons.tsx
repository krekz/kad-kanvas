import { Check, Group, Pencil, Ungroup } from "lucide-react";
import Divider from "@/components/editor/toolbar/Divider";
import TooltipButton from "@/components/editor/toolbar/TooltipButton";
import { Button } from "@/components/ui/button";
import { enterGroupEditing } from "@/lib/canvas/canvas-interaction";
import { getFabricCanvas } from "@/lib/canvas/gallery-crop";
import { findObject, isObjectLocked } from "@/lib/canvas/group-tree";
import { OBJECT_TYPES } from "@/lib/canvas/canvas.zod";
import { focusEditorViewport } from "@/lib/editor/editor-viewport";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

function GroupButtons() {
  const editingGroupId = useEditorCanvasStore((s) => s.editingGroupId);
  const groupSelected = useEditorCanvasStore((s) => s.groupSelected);
  const multiSelectedIds = useEditorCanvasStore((s) => s.multiSelectedIds);
  const objects = useEditorCanvasStore((s) => s.objects);
  const selectedObjectId = useEditorCanvasStore((s) => s.selectedObjectId);
  const ungroupSelected = useEditorCanvasStore((s) => s.ungroupSelected);
  const selected = selectedObjectId
    ? findObject(objects, selectedObjectId)
    : null;
  const selectedGroup =
    selected?.props.type === OBJECT_TYPES.group ? selected : null;
  const locked = selectedGroup
    ? isObjectLocked(objects, selectedGroup.id)
    : false;

  const isGroupSelected =
    !editingGroupId &&
    selectedGroup !== null &&
    !locked &&
    objects.some((object) => object.id === selectedGroup.id);

  return (
    <>
      <TooltipButton
        disabled={!!editingGroupId || multiSelectedIds.length < 2}
        label="Group (⌘G)"
        onClick={groupSelected}
      >
        <Group size={16} />
      </TooltipButton>
      <TooltipButton
        disabled={!isGroupSelected}
        label="Ungroup (⌘⇧G)"
        onClick={ungroupSelected}
      >
        <Ungroup size={16} />
      </TooltipButton>
      {selectedGroup && (
        <Button
          className="shrink-0 gap-1.5"
          disabled={locked}
          onClick={() => {
            enterGroupEditing(getFabricCanvas()?.getActiveObject());
            focusEditorViewport();
          }}
          size="sm"
          variant="outline"
        >
          <Pencil aria-hidden="true" size={14} />
          Edit group
        </Button>
      )}
      {editingGroupId && (
        <Button
          className="shrink-0 gap-1.5"
          onClick={() => {
            const store = useEditorCanvasStore.getState();
            store.setEditingGroup(null);
            store.selectObject(editingGroupId);
            focusEditorViewport();
          }}
          size="sm"
          variant="outline"
        >
          <Check aria-hidden="true" size={14} />
          Done
        </Button>
      )}
      <Divider />
    </>
  );
}

export default GroupButtons;

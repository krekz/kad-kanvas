import { Group, Ungroup } from "lucide-react";
import { ContextMenuCrop } from "@/components/editor/canvas/context-menu/ContextMenuCrop";
import { LockMenuItems } from "./LockMenuItems";
import { MenuItem } from "@/components/editor/canvas/context-menu/MenuItem";
import { useContextMenu } from "./context-menu-context";
import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export function ContextMenuObjectItems() {
  const { act, selection } = useContextMenu();
  const editingGroupId = useEditorCanvasStore((s) => s.editingGroupId);
  const { activeIds, editReason, single } = selection;
  const cropKind: "image" | null =
    single?.props.type === "image" ? "image" : null;

  const group = () => {
    const store = useEditorCanvasStore.getState();
    if (selection.groupReason) return;
    store.setMultiSelected(activeIds);
    store.groupSelected();
  };
  return (
    <>
      <DropdownMenuSeparator />
      <LockMenuItems />
      {selection.canGroup && (
        <MenuItem
          icon={<Group size={14} />}
          label="Group"
          onSelect={() => act(group)}
          reason={selection.groupReason}
          shortcut="⌘G"
        />
      )}
      {!editingGroupId && single?.props.type === "group" && (
        <MenuItem
          icon={<Ungroup size={14} />}
          label="Ungroup"
          onSelect={() =>
            act(() => {
              const store = useEditorCanvasStore.getState();
              store.selectObject(single.id);
              store.ungroupSelected();
            })
          }
          reason={editReason}
          shortcut="⌘G"
        />
      )}
      {cropKind && single && (
        <ContextMenuCrop
          act={act}
          editReason={editReason}
          kind={cropKind}
          objectId={single.id}
        />
      )}
    </>
  );
}

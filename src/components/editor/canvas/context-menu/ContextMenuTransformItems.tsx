import { FlipHorizontal2, FlipVertical2, Trash2 } from "lucide-react";
import { ContextMenuTextAlignment } from "@/components/editor/canvas/context-menu/ContextMenuTextAlignment";
import { LayerSubmenu } from "@/components/editor/canvas/context-menu/LayerSubmenu";
import { MenuItem } from "@/components/editor/canvas/context-menu/MenuItem";
import { SelectionLayoutSubmenu } from "@/components/editor/canvas/context-menu/SelectionLayoutSubmenu";
import { useContextMenu } from "./context-menu-context";
import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import type { TextObjectProps } from "@/lib/canvas/object-types";
import { moveContextMenuLayer } from "@/lib/editor/canvas/context-menu/context-menu-layer";
import { contextMenuSelection } from "@/lib/editor/canvas/context-menu/menu-selection";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export function ContextMenuTransformItems() {
  const { act, targetId, selection } = useContextMenu();
  const { activeIds, editableIds, editReason, isText } = selection;

  const alignText = (textAlign: TextObjectProps["textAlign"]) => {
    const store = useEditorCanvasStore.getState();
    const current = contextMenuSelection(
      store.objects,
      store.editingGroupId,
      store.multiSelectedIds,
      targetId,
    );
    if (!current.isText) return;
    store.runHistoryAction(() =>
      store.updateObjects(
        current.editableIds.map((id) => ({
          id,
          updates: { textAlign },
        })),
      ),
    );
  };
  return (
    <>
      <DropdownMenuSeparator />
      {isText && (
        <ContextMenuTextAlignment
          editReason={editReason}
          onAlign={(align) => act(() => alignText(align))}
        />
      )}
      <MenuItem
        icon={<FlipHorizontal2 size={14} />}
        label="Flip horizontal"
        onSelect={() =>
          act(() => {
            useEditorCanvasStore.getState().toggleFlip("x", editableIds);
          })
        }
        reason={editReason}
        shortcut="⇧H"
      />
      <MenuItem
        icon={<FlipVertical2 size={14} />}
        label="Flip vertical"
        onSelect={() =>
          act(() => {
            useEditorCanvasStore.getState().toggleFlip("y", editableIds);
          })
        }
        reason={editReason}
        shortcut="⇧V"
      />
      <LayerSubmenu
        activeIds={editableIds}
        onMove={(direction) =>
          act(() => moveContextMenuLayer(editableIds, direction))
        }
        reason={editReason}
      />
      {activeIds.length >= 2 && (
        <SelectionLayoutSubmenu
          count={editableIds.length}
          onAlign={(alignment) =>
            act(() => {
              useEditorCanvasStore.getState().alignObjects(alignment);
            })
          }
          onDistribute={(axis) =>
            act(() => {
              useEditorCanvasStore.getState().distributeObjects(axis);
            })
          }
        />
      )}
      <DropdownMenuSeparator />
      <MenuItem
        icon={<Trash2 size={14} />}
        label="Delete"
        onSelect={() =>
          act(() => {
            useEditorCanvasStore.getState().removeObjects(editableIds);
          })
        }
        reason={editReason}
        shortcut="⌫"
        variant="destructive"
      />
    </>
  );
}

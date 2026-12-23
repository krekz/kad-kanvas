import { MenuItem } from "@/components/editor/canvas/context-menu/MenuItem";
import {
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import type { ZOrderMove } from "@/lib/canvas/group-tree";
import { selectionLayerMoves } from "@/lib/editor/canvas/context-menu/menu-selection";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";

const actions: { label: string; shortcut: string; direction: ZOrderMove }[] = [
  { label: "Bring forward", shortcut: "⌘]", direction: "forward" },
  { label: "Send backward", shortcut: "⌘[", direction: "backward" },
  { label: "Bring to front", shortcut: "⌘⇧]", direction: "front" },
  { label: "Send to back", shortcut: "⌘⇧[", direction: "back" },
];

function layerMoveReason(
  objects: SerializedObject[],
  editingGroupId: string | null,
  activeIds: SerializedObject["id"][],
  direction: ZOrderMove,
): string | undefined {
  const moves = selectionLayerMoves(
    objects,
    editingGroupId,
    activeIds,
    direction,
  );
  if (moves.length > 0) return undefined;
  return direction === "front" || direction === "forward"
    ? "Already at the front"
    : "Already at the back";
}

export function LayerSubmenu({
  activeIds,
  reason,
  onMove,
}: {
  activeIds: SerializedObject["id"][];
  reason?: string | undefined;
  onMove: (direction: ZOrderMove) => void;
}) {
  const objects = useEditorCanvasStore((state) => state.objects);
  const editingGroupId = useEditorCanvasStore((state) => state.editingGroupId);
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Arrange</DropdownMenuSubTrigger>
      <DropdownMenuSubContent
        className="max-h-(--radix-dropdown-menu-content-available-height) w-64 overflow-y-auto"
        collisionPadding={8}
        data-editor-shortcuts-blocked
      >
        {actions.map(({ label, shortcut, direction }) => (
          <MenuItem
            key={direction}
            label={label}
            onSelect={() => onMove(direction)}
            reason={
              reason ??
              layerMoveReason(objects, editingGroupId, activeIds, direction)
            }
            shortcut={shortcut}
          />
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

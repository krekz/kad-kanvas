import type { ZOrderMove } from "@/lib/canvas/group-tree";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { selectionLayerMoves } from "./menu-selection";

export function moveContextMenuLayer(ids: string[], direction: ZOrderMove) {
  const store = useEditorCanvasStore.getState();
  const moves = selectionLayerMoves(
    store.objects,
    store.editingGroupId,
    ids,
    direction,
  );
  store.runHistoryAction(() => {
    for (const id of moves) store.moveZOrder(id, direction);
  });
}

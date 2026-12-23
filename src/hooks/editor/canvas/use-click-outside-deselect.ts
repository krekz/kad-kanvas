import type * as fabric from "fabric";
import { useEffect } from "react";
import { getFabricId } from "../../../lib/canvas/canvas-hook-helpers";
import { isAncestorLocked } from "../../../lib/canvas/group-tree";
import { useEditorCanvasStore } from "../../../stores/editor-canvas-store";

type Args = {
  containerRef: React.RefObject<HTMLElement | null>;
  fabricRef: React.RefObject<fabric.Canvas | null>;
  tapToSelect?: boolean;
};

export function useClickOutsideDeselect({
  containerRef,
  fabricRef,
  tapToSelect = false,
}: Args) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let startedOnOverflow = false;
    let pointerStart: { x: number; y: number } | null = null;
    const pointerDown = (event: PointerEvent) => {
      pointerStart = { x: event.clientX, y: event.clientY };
      startedOnOverflow =
        event.target instanceof Element &&
        !!event.target.closest("[data-editor-overflow-hit]");
    };

    const handler = (e: MouseEvent) => {
      const dragged =
        pointerStart !== null &&
        Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y) > 5;
      pointerStart = null;
      const ignoreClick = startedOnOverflow || dragged;
      startedOnOverflow = false;
      if (ignoreClick) return;
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      const store = useEditorCanvasStore.getState();
      if (target.closest("canvas")) {
        if (!tapToSelect) return;
        const canvas = fabricRef.current;
        if (
          !canvas ||
          (canvas.lowerCanvasEl !== target &&
            canvas.upperCanvasEl !== target) ||
          !canvas.skipTargetFind ||
          canvas.disposed ||
          canvas.destroyed
        )
          return;
        const object = canvas.searchPossibleTargets(
          canvas.getObjects(),
          canvas.getScenePoint(e),
        ).target;
        const id = object ? getFabricId(object) : null;
        if (object && id && !isAncestorLocked(store.objects, id)) {
          canvas.setActiveObject(object);
          canvas.requestRenderAll();
        } else {
          store.setEditingGroup(null);
          store.selectObject(null);
          canvas.discardActiveObject();
          canvas.requestRenderAll();
        }
        return;
      }
      const hasSelection = Boolean(
        store.selectedObjectId ||
        store.multiSelectedIds.length ||
        (tapToSelect && store.editingGroupId),
      );
      if (!hasSelection) return;
      if (tapToSelect) store.setEditingGroup(null);
      store.selectObject(null);
      fabricRef.current?.discardActiveObject();
      fabricRef.current?.renderAll();
    };

    container.addEventListener("pointerdown", pointerDown, true);
    container.addEventListener("click", handler);
    return () => {
      container.removeEventListener("pointerdown", pointerDown, true);
      container.removeEventListener("click", handler);
    };
  }, [containerRef, fabricRef, tapToSelect]);
}

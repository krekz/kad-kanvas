import type * as fabric from "fabric";
import { useEffect, useState } from "react";
import { getFabricId } from "../../../lib/canvas/canvas-hook-helpers";
import { canvasDisplayScale } from "../../../lib/canvas/document-scene";
import type { OverflowSelection } from "../../../types/editor/canvas/overflow-selection-types";

export function useOverflowSelection(canvas: fabric.Canvas | null) {
  const [selection, setSelection] = useState<OverflowSelection | null>(null);
  useEffect(() => {
    if (!canvas) return;
    const update = () => {
      const active = canvas.getActiveObject();
      if (active) {
        const scale = canvasDisplayScale(canvas);
        const cornerSize = 9 / scale;
        const touchCornerSize = 24 / scale;
        if (
          active.cornerSize !== cornerSize ||
          active.touchCornerSize !== touchCornerSize
        ) {
          active.set({ cornerSize, touchCornerSize });
          active.setCoords();
          canvas.requestRenderAll();
        }
      }
      const ids = canvas.getActiveObjects().map(getFabricId).filter(Boolean);
      const bounds = active?.getBoundingRect();
      setSelection((previous) => {
        if (!bounds || ids.length === 0) return previous ? null : previous;
        if (
          previous &&
          previous.canvas === canvas &&
          previous.ids.join() === ids.join() &&
          previous.bounds.left === bounds.left &&
          previous.bounds.top === bounds.top &&
          previous.bounds.width === bounds.width &&
          previous.bounds.height === bounds.height
        )
          return previous;
        return { canvas, ids, bounds };
      });
    };
    canvas.on("after:render", update);
    const resize = () => canvas.requestRenderAll();
    window.addEventListener("resize", resize);
    update();
    return () => {
      canvas.off("after:render", update);
      window.removeEventListener("resize", resize);
    };
  }, [canvas]);
  return selection?.canvas === canvas ? selection : null;
}

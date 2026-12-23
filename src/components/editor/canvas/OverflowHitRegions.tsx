import * as fabric from "fabric";
import { overflowHitRegions } from "@/lib/canvas/editor-overflow";
import type { OverflowSelection } from "@/types/editor/canvas/overflow-selection-types";

function forwardToSelection(
  canvas: fabric.Canvas,
  event: MouseEvent | TouchEvent,
) {
  const findTarget = canvas.findTarget.bind(canvas);
  canvas.findTarget = (e) => {
    const active = canvas.getActiveObject();
    if (!active) return { subTargets: [], currentSubTargets: [] };
    const point = canvas.getScenePoint(e);
    const found = canvas.searchPossibleTargets([active], point);
    const control = active.findControl(
      canvas.getViewportPoint(e),
      fabric.util.isTouchEvent(e),
    );
    return {
      ...found,
      currentSubTargets: found.subTargets,
      ...(found.container ? { currentContainer: found.container } : {}),
      ...(found.target ? { currentTarget: found.target } : {}),
      ...(control ? { target: active } : {}),
    };
  };
  try {
    if (event instanceof MouseEvent) canvas._onMouseDown(event);
    else canvas._onTouchStart(event);
  } finally {
    canvas.findTarget = findTarget;
  }
}

export function OverflowHitRegions({
  canvas,
  selection,
  sceneHeight,
  horizontal,
  top,
}: {
  canvas: fabric.Canvas | null;
  selection: OverflowSelection | null;
  sceneHeight: number;
  horizontal: number;
  top: number;
}) {
  if (!canvas || !selection || canvas.skipTargetFind) return null;
  return (
    <>
      {overflowHitRegions(selection.bounds, sceneHeight).map((region) => (
        <div
          aria-hidden="true"
          data-editor-overflow-hit=""
          key={region.edge}
          onClick={(event) => event.stopPropagation()}
          onMouseDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.stopPropagation();
            forwardToSelection(canvas, event.nativeEvent);
          }}
          onMouseMove={(event) => {
            const active = canvas.getActiveObject();
            const control = active?.findControl(
              canvas.getViewportPoint(event.nativeEvent),
              false,
            );
            event.currentTarget.style.cursor =
              active && control
                ? control.control.cursorStyleHandler(
                    event.nativeEvent,
                    control.control,
                    active,
                    control.coord,
                  )
                : "move";
          }}
          onTouchStart={(event) => {
            event.stopPropagation();
            forwardToSelection(canvas, event.nativeEvent);
          }}
          style={{
            position: "absolute",
            left: horizontal + region.left,
            top: top + region.top,
            width: region.width,
            height: region.height,
            cursor: "move",
            touchAction: "none",
            zIndex: 20,
          }}
        />
      ))}
    </>
  );
}

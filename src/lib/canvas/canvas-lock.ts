import * as fabric from "fabric";
import { COUNTDOWN_DATA_KEY } from "./countdown";

const multiSelectionCanvases = new WeakSet<fabric.StaticCanvas>();

export function setCanvasMultiSelection(
  canvas: fabric.Canvas,
  multiple: boolean,
): void {
  if (multiple) multiSelectionCanvases.add(canvas);
  else multiSelectionCanvases.delete(canvas);
}

export function applyObjectLock(
  object: fabric.FabricObject,
  locked: boolean,
): void {
  object.set({
    hasControls: !locked,
    borderColor: locked
      ? "#173a40"
      : fabric.FabricObject.ownDefaults.borderColor,
    hoverCursor: locked ? "pointer" : null,
    moveCursor: locked ? "pointer" : null,
    lockMovementX: locked,
    lockMovementY: locked,
    lockRotation: locked,
    lockScalingX: locked,
    lockScalingY: locked,
  });
  object.onSelect = (options) =>
    locked &&
    (options?.e?.shiftKey === true ||
      (!!object.canvas && multiSelectionCanvases.has(object.canvas)));
  if (object instanceof fabric.Textbox)
    object.editable = !locked && !object.get(COUNTDOWN_DATA_KEY);
}

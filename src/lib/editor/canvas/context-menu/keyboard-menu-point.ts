import { util } from "fabric";
import { getFabricCanvas } from "@/lib/canvas/gallery-crop";

export function keyboardMenuPoint(container: HTMLElement) {
  const bounds = container.getBoundingClientRect();
  let x = bounds.left + 16;
  let y = bounds.top + 16;
  const canvas = getFabricCanvas();
  const active = canvas?.getActiveObject();
  const upper = container.querySelector("canvas.upper-canvas");
  if (canvas && active && upper) {
    const rect = upper.getBoundingClientRect();
    const points = active
      .getCoords()
      .map((point) => util.transformPoint(point, canvas.viewportTransform));
    x =
      rect.left +
      (Math.max(...points.map((point) => point.x)) * rect.width) /
        canvas.getWidth();
    y =
      rect.top +
      (Math.min(...points.map((point) => point.y)) * rect.height) /
        canvas.getHeight();
  }
  const left = Math.max(0, bounds.left) + 8;
  const top = Math.max(0, bounds.top) + 8;
  return {
    x: Math.max(
      left,
      Math.min(x, Math.min(window.innerWidth, bounds.right) - 8),
    ),
    y: Math.max(
      top,
      Math.min(y, Math.min(window.innerHeight, bounds.bottom) - 8),
    ),
  };
}

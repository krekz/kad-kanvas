import * as fabric from "fabric";
import { CANVAS_WIDTH } from "./layout";
import { MAX_DOCUMENT_HEIGHT } from "./canvas.zod";

const MAX_CANVAS_BITMAP_PIXELS = 8_000_000;
const MAX_BITMAP_EDGE = 16_384;

declare module "fabric" {
  interface StaticCanvasEvents {
    "editor:render-limit": { requestedHeight: number };
  }
}

export function resizeCanvasBitmap(
  canvas: fabric.StaticCanvas,
  height: number,
  displayScale = 1,
): number {
  const bounded = Math.min(
    MAX_DOCUMENT_HEIGHT,
    Math.max(
      1,
      Math.ceil(Number.isFinite(height) ? height : MAX_DOCUMENT_HEIGHT),
    ),
  );
  const previousRatio = canvas.getRetinaScaling();
  canvas.enableRetinaScaling = true;
  const deviceRatio =
    fabric.StaticCanvas.prototype.getRetinaScaling.call(canvas) *
    Math.max(1, displayScale);
  const maximumRatio = Math.min(
    deviceRatio,
    Math.sqrt(MAX_CANVAS_BITMAP_PIXELS / (CANVAS_WIDTH * bounded)),
    MAX_BITMAP_EDGE / bounded,
  );
  const ratio =
    maximumRatio >= deviceRatio
      ? deviceRatio
      : Math.max(1, Math.floor(maximumRatio));
  canvas.getRetinaScaling = () => ratio;
  if (
    canvas.height !== bounded ||
    canvas.width !== CANVAS_WIDTH ||
    previousRatio !== ratio
  )
    canvas.setDimensions({ height: bounded, width: CANVAS_WIDTH });
  if (height > bounded)
    canvas.fire("editor:render-limit", { requestedHeight: height });
  return bounded;
}

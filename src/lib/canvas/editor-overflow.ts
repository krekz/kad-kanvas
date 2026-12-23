import type { estimateObjectBounds } from "./geometry";
import { CANVAS_WIDTH } from "./layout";

type Bounds = ReturnType<typeof estimateObjectBounds>;
const CONTROL_MARGIN = 64;

export function revealDelta(
  start: number,
  end: number,
  viewportStart: number,
  viewportEnd: number,
  margin: number,
): number {
  const first = viewportStart + margin;
  const last = viewportEnd - margin;
  if (end - start > last - first) {
    if (end < first) return end - last;
    if (start > last) return start - first;
    return 0;
  }
  if (start < first) return start - first;
  if (end > last) return end - last;
  return 0;
}

export function overflowWorkspace(bounds: Bounds | null, sceneHeight: number) {
  if (!bounds) return { horizontal: 0, top: 0, bottom: 0 };
  return {
    horizontal: Math.max(
      0,
      CONTROL_MARGIN - bounds.left,
      bounds.left + bounds.width + CONTROL_MARGIN - CANVAS_WIDTH,
    ),
    top: Math.max(0, CONTROL_MARGIN - bounds.top),
    bottom: Math.max(
      0,
      bounds.top + bounds.height + CONTROL_MARGIN - sceneHeight,
    ),
  };
}

export function overflowHitRegions(bounds: Bounds, sceneHeight: number) {
  const left = bounds.left - CONTROL_MARGIN;
  const right = bounds.left + bounds.width + CONTROL_MARGIN;
  const top = bounds.top - CONTROL_MARGIN;
  const bottom = bounds.top + bounds.height + CONTROL_MARGIN;
  const middleLeft = Math.max(0, left);
  const middleRight = Math.min(CANVAS_WIDTH, right);
  return [
    {
      edge: "left",
      left,
      top,
      width: Math.min(right, 0) - left,
      height: bottom - top,
    },
    {
      edge: "right",
      left: Math.max(left, CANVAS_WIDTH),
      top,
      width: right - Math.max(left, CANVAS_WIDTH),
      height: bottom - top,
    },
    {
      edge: "top",
      left: middleLeft,
      top,
      width: middleRight - middleLeft,
      height: Math.min(bottom, 0) - top,
    },
    {
      edge: "bottom",
      left: middleLeft,
      top: Math.max(top, sceneHeight),
      width: middleRight - middleLeft,
      height: bottom - Math.max(top, sceneHeight),
    },
  ].map((region) => ({
    ...region,
    width: Math.max(0, region.width),
    height: Math.max(0, region.height),
  }));
}

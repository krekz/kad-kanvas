import { CANVAS_WIDTH, FRONT_HEIGHT } from "../canvas/layout";
import { drawingSection } from "./drawing";
import type { CardSection } from "./editor-canvas-schema";

export interface ClientRectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function documentPointFromClient(args: {
  clientX: number;
  clientY: number;
  columnRect: ClientRectLike;
  sceneHeight: number;
}): { x: number; y: number } {
  const { clientX, clientY, columnRect, sceneHeight } = args;
  if (columnRect.width <= 0 || columnRect.height <= 0) {
    return { x: CANVAS_WIDTH / 2, y: FRONT_HEIGHT / 2 };
  }
  const x = ((clientX - columnRect.left) * CANVAS_WIDTH) / columnRect.width;
  const y = ((clientY - columnRect.top) * sceneHeight) / columnRect.height;
  return {
    x: clamp(x, 0, CANVAS_WIDTH),
    y: clamp(y, 0, sceneHeight),
  };
}

export function dropSection(y: number): CardSection {
  return drawingSection(y);
}

export function cascadeCenter(args: { x: number; y: number; index: number }): {
  x: number;
  y: number;
} {
  const offset = args.index * 24;
  return { x: args.x + offset, y: args.y + offset };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

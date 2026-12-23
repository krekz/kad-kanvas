import type { ObjectProps, SerializedObject } from "./canvas.zod";
import { estimateObjectBounds } from "./geometry";

type CanvasBounds = ReturnType<typeof estimateObjectBounds>;

const measured = new WeakMap<object, CanvasBounds>();
export function rememberObjectBounds(
  props: object,
  bounds: CanvasBounds,
): void {
  measured.set(props, bounds);
}
function measuredObjectBounds(props: object): CanvasBounds | undefined {
  return measured.get(props);
}

export type Box = { left: number; top: number; width: number; height: number };

export function objectBox(props: ObjectProps): Box {
  return measuredObjectBounds(props) ?? estimateObjectBounds(props);
}

export function bboxFromBoxes(boxes: Box[]): Box {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of boxes) {
    minX = Math.min(minX, b.left);
    minY = Math.min(minY, b.top);
    maxX = Math.max(maxX, b.left + b.width);
    maxY = Math.max(maxY, b.top + b.height);
  }
  if (!Number.isFinite(minX)) return { height: 0, left: 0, top: 0, width: 0 };
  return { height: maxY - minY, left: minX, top: minY, width: maxX - minX };
}

export function childrenBbox(children: SerializedObject[]): Box {
  return bboxFromBoxes(children.map((child) => objectBox(child.props)));
}

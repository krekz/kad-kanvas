import * as fabric from "fabric";
import { type Box, bboxFromBoxes } from "./group-geometry";
import type { GroupObjectProps } from "./object-types";
import type { SerializedObject } from "./canvas.zod";

declare module "fabric" {
  interface CanvasEvents {
    "editor:transform-start": { target: fabric.FabricObject };
  }
}

export function groupChildBounds(
  group: fabric.Group,
  moved?: { object: fabric.FabricObject; x: number; y: number },
  matrix?: ReturnType<fabric.Group["calcTransformMatrix"]>,
): Box {
  const inverse = fabric.util.invertTransform(
    matrix ?? group.calcTransformMatrix(),
  );
  return bboxFromBoxes(
    group.getObjects().map((object) => {
      const points = object
        .getCoords()
        .map((point) => point.transform(inverse));
      const x = moved?.object === object ? moved.x : 0;
      const y = moved?.object === object ? moved.y : 0;
      const left = Math.min(...points.map((point) => point.x)) + x;
      const top = Math.min(...points.map((point) => point.y)) + y;
      return {
        left,
        top,
        width: Math.max(...points.map((point) => point.x)) + x - left,
        height: Math.max(...points.map((point) => point.y)) + y - top,
      };
    }),
  );
}

function sameBox(a: Box, b: Box): boolean {
  const epsilon = 1e-6;
  return (
    Math.abs(a.left - b.left) < epsilon &&
    Math.abs(a.top - b.top) < epsilon &&
    Math.abs(a.width - b.width) < epsilon &&
    Math.abs(a.height - b.height) < epsilon
  );
}

export function groupChildPatch(
  group: fabric.Group,
  props: GroupObjectProps,
  children: SerializedObject[],
  before: Box,
  after: Box,
): Partial<GroupObjectProps> {
  if (props.preserveBounds || sameBox(before, after)) return { children };
  const delta = new fabric.Point(
    after.left - before.left,
    after.top - before.top,
  ).transform(group.calcOwnMatrix(), true);
  return {
    children,
    left: props.left + delta.x,
    top: props.top + delta.y,
    width: after.width,
    height: after.height,
  };
}

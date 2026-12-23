import { type Canvas, Group, Point, util } from "fabric";
import { toast } from "sonner";
import { getFabricId } from "../canvas/canvas-hook-helpers";
import { DrawingPolyline } from "../canvas/drawing-polyline";
import {
  findObject,
  isObjectLocked,
  mapObjects,
  removeObjectById,
} from "../canvas/group-tree";
import { createObject } from "../canvas/shape-registry";
import { useEditorCanvasStore } from "../../stores/editor-canvas-store";
import type { SerializedObject, StrokeObjectProps } from "../canvas/canvas.zod";
import {
  type DrawingCut,
  type DrawingEraserSettings,
  type DrawingPoint,
  drawingBounds,
  MAX_DRAWING_CUTS,
} from "../canvas/canvas.zod";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "../canvas/layout";
import { canvasStructureIssue } from "../canvas/canvas.zod";
import type { CardSection } from "./editor-canvas-schema";

export function drawingSection(y: number): CardSection {
  return y < FRONT_HEIGHT ? "front" : "content";
}

export function clampDrawingPoint(
  { x, y }: DrawingPoint,
  height: number,
  section: CardSection,
  radius: number,
): DrawingPoint {
  const top = section === "front" ? 0 : FRONT_HEIGHT;
  const bottom = section === "front" ? Math.min(height, FRONT_HEIGHT) : height;
  return {
    x:
      Math.round(Math.max(radius, Math.min(CANVAS_WIDTH - radius, x)) * 10) /
      10,
    y:
      Math.round(
        Math.max(top + radius, Math.min(bottom - radius - 0.1, y)) * 10,
      ) / 10,
  };
}

function drawingPointsRelativeTo(
  points: readonly DrawingPoint[],
  origin: DrawingPoint,
) {
  return points.map(({ x, y }) => ({
    x: Math.round((x - origin.x) * 10) / 10,
    y: Math.round((y - origin.y) * 10) / 10,
  }));
}

export function createDrawing(
  points: readonly DrawingPoint[],
  brush: { color: string; width: number; opacity: number; hardness: number },
) {
  const { left, top } = drawingBounds(points);
  const radius = brush.width / 2;
  const local = drawingPointsRelativeTo(points, { x: left, y: top });
  if (local.length === 1) local.push({ x: 0.01, y: 0 });
  return createObject("stroke", {
    hardness: brush.hardness,
    left: left - radius,
    top: top - radius,
    opacity: brush.opacity,
    points: local,
    stroke: brush.color,
    strokeWidth: brush.width,
  });
}

function distanceToSegment(
  point: DrawingPoint,
  start: DrawingPoint,
  end: DrawingPoint,
) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const progress = lengthSquared
    ? Math.max(
        0,
        Math.min(
          1,
          ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared,
        ),
      )
    : 0;
  return Math.hypot(
    point.x - start.x - dx * progress,
    point.y - start.y - dy * progress,
  );
}

function segmentsCross(
  a: DrawingPoint,
  b: DrawingPoint,
  c: DrawingPoint,
  d: DrawingPoint,
) {
  const side = (start: DrawingPoint, end: DrawingPoint, point: DrawingPoint) =>
    (end.x - start.x) * (point.y - start.y) -
    (end.y - start.y) * (point.x - start.x);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

function sweepTouchesStroke(
  stroke: readonly DrawingPoint[],
  sweep: readonly DrawingPoint[],
  tolerance: number,
) {
  return stroke.some((end, index) => {
    if (index === 0) return false;
    const start = stroke[index - 1];
    return sweep.some((point, sweepIndex) => {
      if (distanceToSegment(point, start, end) <= tolerance) return true;
      if (sweepIndex === 0) return false;
      const previous = sweep[sweepIndex - 1];
      return (
        distanceToSegment(start, previous, point) <= tolerance ||
        distanceToSegment(end, previous, point) <= tolerance ||
        segmentsCross(previous, point, start, end)
      );
    });
  });
}

function drawingCutsInSweep(
  canvas: Canvas,
  objects: SerializedObject[],
  points: readonly DrawingPoint[],
  eraser: DrawingEraserSettings,
) {
  if (points.length === 0) return [];
  const first = points[0];
  const radius = eraser.width / 2;
  let relativePoints: DrawingPoint[] | undefined;
  const targetsWithCuts: {
    id: string;
    target: DrawingPolyline;
    cut: DrawingCut;
    props: StrokeObjectProps;
  }[] = [];
  const sweep = drawingBounds(points);
  const targets = canvas.getObjects().slice();
  for (const target of targets) {
    if (!target.visible) continue;
    if (target instanceof Group) targets.push(...target.getObjects());
    if (!(target instanceof DrawingPolyline)) continue;
    const id = getFabricId(target);
    const object = findObject(objects, id);
    if (object?.props.type !== "stroke" || isObjectLocked(objects, id))
      continue;
    const box = target.getBoundingRect();
    if (
      Math.max(sweep.left - radius, box.left) >
        Math.min(sweep.left + sweep.width + radius, box.left + box.width) ||
      Math.max(sweep.top - radius, box.top) >
        Math.min(sweep.top + sweep.height + radius, box.top + box.height)
    )
      continue;
    const inverse = util.invertTransform(target.calcTransformMatrix());
    const scale = target.getObjectScaling();
    const tolerance =
      target.strokeWidth / 2 +
      radius / Math.max(0.01, Math.min(scale.x, scale.y));
    const path = points.map((point) =>
      new Point(point.x, point.y).transform(inverse).add(target.pathOffset),
    );
    if (!sweepTouchesStroke(target.points, path, tolerance)) continue;

    const origin = new Point(first.x, first.y).transform(inverse);
    const matrix: DrawingCut["matrix"] = [
      inverse[0],
      inverse[1],
      inverse[2],
      inverse[3],
      origin.x,
      origin.y,
    ];
    relativePoints ??= drawingPointsRelativeTo(points, first);
    targetsWithCuts.push({
      id,
      target,
      props: object.props,
      cut: { ...eraser, matrix, points: relativePoints },
    });
  }
  return targetsWithCuts;
}

export function previewDrawingErase(
  canvas: Canvas,
  points: readonly DrawingPoint[],
  eraser: DrawingEraserSettings,
) {
  const targets = drawingCutsInSweep(
    canvas,
    useEditorCanvasStore.getState().objects,
    points,
    eraser,
  );
  for (const { target, cut } of targets) target.setPreviewCut(cut);
  if (targets.length) canvas.requestRenderAll();

  return () => {
    for (const { target } of targets) target.setPreviewCut(null);
    if (targets.length) canvas.requestRenderAll();
  };
}

export function commitDrawingErase(
  canvas: Canvas,
  points: readonly DrawingPoint[],
  eraser: DrawingEraserSettings,
) {
  const store = useEditorCanvasStore.getState();
  const targets = drawingCutsInSweep(canvas, store.objects, points, eraser);
  const removed: string[] = [];
  const updates: {
    id: string;
    updates: { cuts: DrawingCut[] };
    target: DrawingPolyline;
  }[] = [];
  let objects = store.objects;

  for (const { id, target, cut, props } of targets) {
    target.setPreviewCut(cut);
    const empty = target.isCompletelyErased();
    target.setPreviewCut(null);
    if (empty) {
      removed.push(id);
      objects = removeObjectById(objects, id);
      continue;
    }
    const cuts = [...(props.cuts ?? []), cut];
    if (cuts.length > MAX_DRAWING_CUTS) {
      toast.error("This stroke has reached its eraser limit.");
      return;
    }
    if (
      cut.matrix.some(
        (value, index) => Math.abs(value) > (index < 4 ? 10000 : 100000),
      )
    ) {
      toast.error("Resize this drawing before erasing it.");
      return;
    }
    updates.push({ id, target, updates: { cuts } });
    objects = mapObjects(objects, id, (object) => ({
      ...object,
      props: { ...props, cuts },
    }));
  }
  const issue = canvasStructureIssue({ objects });
  if (issue) {
    toast.error(issue);
    return;
  }

  store.runHistoryAction(() => {
    store.updateObjects(updates);
    store.removeObjects(removed);
  });
  for (const {
    target,
    updates: { cuts },
  } of updates)
    target.setCuts(cuts);
  if (targets.length) canvas.requestRenderAll();
}

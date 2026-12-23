import { type PointerEvent, useEffect, useRef, useState } from "react";
import {
  clampDrawingPoint,
  commitDrawingErase,
  createDrawing,
  drawingSection,
} from "../../../lib/editor/drawing";
import type { CardSection } from "../../../lib/editor/editor-canvas-schema";
import {
  clampZoom,
  useEditorCanvasRuntimeStore,
} from "../../../stores/editor-canvas-runtime-store";
import { useEditorCanvasStore } from "../../../stores/editor-canvas-store";
import { useEditorDrawingStore } from "../../../stores/editor-drawing-store";
import {
  type DrawingPoint,
  MAX_STROKE_POINTS,
} from "../../../lib/canvas/canvas.zod";
import { CANVAS_WIDTH } from "../../../lib/canvas/layout";

type Stroke = {
  brush: ReturnType<typeof useEditorDrawingStore.getState>;
  points: DrawingPoint[];
  pointerId: number;
  section: CardSection;
};

function viewportPoint(event: PointerEvent) {
  return { x: event.clientX, y: event.clientY };
}

function pinchPosition(pointers: Map<number, DrawingPoint>) {
  const values = [...pointers.values()];
  if (values.length < 2) return null;
  const first = values[0];
  const second = values[1];
  return {
    distance: Math.hypot(first.x - second.x, first.y - second.y),
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
  };
}

function pointOnCard(event: PointerEvent<SVGSVGElement>, height: number) {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) * CANVAS_WIDTH) / rect.width,
    y: ((event.clientY - rect.top) * height) / rect.height,
  };
}

export function useDrawingGesture(height: number) {
  const stroke = useRef<Stroke | null>(null);
  const pointers = useRef(new Map<number, DrawingPoint>());
  const [cursorPoint, setCursorPoint] = useState<DrawingPoint | null>(null);
  const [trace, setTrace] = useState<{
    brush: Stroke["brush"];
    points: DrawingPoint[];
    section: CardSection;
  } | null>(null);

  const cancel = () => {
    stroke.current = null;
    setTrace(null);
  };

  useEffect(
    () =>
      useEditorCanvasStore.subscribe(({ activeSection }) => {
        if (stroke.current && stroke.current.section !== activeSection) {
          stroke.current = null;
          setTrace(null);
        }
      }),
    [],
  );

  function appendPoint(point: DrawingPoint, pointerId: number) {
    const current = stroke.current;
    if (!current || current.pointerId !== pointerId) return;
    point = clampDrawingPoint(
      point,
      height,
      current.section,
      current.brush.tool === "Eraser" ? 0 : current.brush.width / 2,
    );
    const previous = current.points.at(-1);
    const spacing = current.brush.tool === "Eraser" ? 5 : 1.5;
    if (
      previous &&
      Math.hypot(point.x - previous.x, point.y - previous.y) < spacing
    )
      return;
    if (current.points.length === MAX_STROKE_POINTS) {
      current.points = current.points.filter((_, index) => index % 2 === 0);
    }
    current.points.push(point);
    setTrace({
      brush: current.brush,
      points: [...current.points],
      section: current.section,
    });
  }

  function updateCursor(
    event: PointerEvent<SVGSVGElement>,
    point: DrawingPoint,
  ) {
    const onSurface = event.currentTarget.contains(
      document.elementFromPoint(event.clientX, event.clientY),
    );
    const hover = event.pointerType === "mouse" || event.pointerType === "pen";
    setCursorPoint(
      hover && onSurface && pointers.current.size < 2 ? point : null,
    );
  }

  function onPointerDown(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || useEditorCanvasRuntimeStore.getState().readOnly)
      return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, viewportPoint(event));
    if (pointers.current.size !== 1) {
      setCursorPoint(null);
      cancel();
      return;
    }
    const point = pointOnCard(event, height);
    const section = drawingSection(point.y);
    updateCursor(event, point);
    const store = useEditorCanvasStore.getState();
    store.setActiveSection(section);
    stroke.current = {
      brush: useEditorDrawingStore.getState(),
      points: [],
      pointerId: event.pointerId,
      section,
    };
    appendPoint(point, event.pointerId);
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const point = pointOnCard(event, height);
    updateCursor(event, point);
    if (!pointers.current.has(event.pointerId)) return;
    const before = pinchPosition(pointers.current);
    pointers.current.set(event.pointerId, viewportPoint(event));
    const after = pinchPosition(pointers.current);
    if (before && after) {
      const viewport = event.currentTarget.closest("#canvas-scroll-container");
      viewport?.scrollBy({ left: before.x - after.x, top: before.y - after.y });
      const { zoom, triggerZoom } = useEditorCanvasRuntimeStore.getState();
      if (before.distance > 0) {
        triggerZoom?.(clampZoom((zoom * after.distance) / before.distance));
      }
      return;
    }
    appendPoint(point, event.pointerId);
  }

  function onPointerUp(event: PointerEvent<SVGSVGElement>) {
    const current = stroke.current;
    pointers.current.delete(event.pointerId);
    if (!current || current.pointerId !== event.pointerId) return;
    const point = pointOnCard(event, height);
    appendPoint(point, event.pointerId);
    updateCursor(event, point);
    cancel();
    const { canvas, readOnly } = useEditorCanvasRuntimeStore.getState();
    const store = useEditorCanvasStore.getState();
    if (
      readOnly ||
      useEditorDrawingStore.getState().mode !== "drawing" ||
      store.activeSection !== current.section ||
      !current.points.length
    )
      return;
    if (current.brush.tool === "Eraser") {
      if (canvas)
        commitDrawingErase(canvas, current.points, current.brush.eraser);
      return;
    }
    store.addDrawing(createDrawing(current.points, current.brush));
  }

  function onPointerCancel(event: PointerEvent<SVGSVGElement>) {
    if (pointers.current.delete(event.pointerId)) setCursorPoint(null);
    if (stroke.current?.pointerId === event.pointerId) cancel();
  }

  return {
    cursorPoint,
    hideCursor: () => setCursorPoint(null),
    onPointerCancel,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    trace,
  };
}

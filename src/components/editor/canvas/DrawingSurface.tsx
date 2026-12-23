import { useLayoutEffect } from "react";
import { useDrawingGesture } from "@/hooks/editor/canvas/use-drawing-gesture";
import {
  clampDrawingPoint,
  drawingSection,
  previewDrawingErase,
} from "@/lib/editor/drawing";
import { cn } from "@/lib/utils";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { useEditorDrawingStore } from "@/stores/editor-drawing-store";
import { CANVAS_WIDTH } from "@/lib/canvas/layout";
import { DrawingCursor } from "./DrawingCursor";
import { DrawingStroke } from "./DrawingStroke";

export function DrawingSurface({ height }: { height: number }) {
  const {
    cursorPoint,
    hideCursor,
    trace,
    onPointerCancel,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  } = useDrawingGesture(height);
  const selectedBrush = useEditorDrawingStore();
  const brush = trace?.brush ?? selectedBrush;
  const cursor =
    cursorPoint &&
    clampDrawingPoint(
      cursorPoint,
      height,
      trace?.section ?? drawingSection(cursorPoint.y),
      brush.tool === "Eraser" ? 0 : brush.width / 2,
    );
  const first = trace?.points[0];
  const erasing = trace?.brush.tool === "Eraser";
  useLayoutEffect(() => {
    const canvas = useEditorCanvasRuntimeStore.getState().canvas;
    if (canvas && trace?.brush.tool === "Eraser")
      return previewDrawingErase(canvas, trace.points, trace.brush.eraser);
  }, [trace]);
  return (
    <svg
      aria-label="Freehand drawing area"
      className={cn(
        "absolute inset-0 z-20 size-full touch-none select-none",
        cursor && "cursor-none",
      )}
      onLostPointerCapture={onPointerCancel}
      onPointerCancel={onPointerCancel}
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerMove}
      onPointerLeave={hideCursor}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onWheel={hideCursor}
      viewBox={`0 0 ${CANVAS_WIDTH} ${height}`}
    >
      {trace && first && !erasing && (
        <DrawingStroke
          color={trace.brush.color}
          hardness={trace.brush.hardness}
          opacity={trace.brush.opacity}
          points={
            trace.points.length === 1
              ? `${first.x},${first.y} ${first.x + 0.01},${first.y}`
              : trace.points.map(({ x, y }) => `${x},${y}`).join(" ")
          }
          width={trace.brush.width}
        />
      )}
      {cursor && (
        <DrawingCursor
          point={cursor}
          tool={brush.tool}
          width={brush.tool === "Eraser" ? brush.eraser.width : brush.width}
        />
      )}
    </svg>
  );
}

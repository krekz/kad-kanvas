import type { DrawingTool } from "@/stores/editor-drawing-store";
import type { DrawingPoint } from "@/lib/canvas/canvas.zod";

export function DrawingCursor({
  point,
  tool,
  width,
}: {
  point: DrawingPoint;
  tool: DrawingTool;
  width: number;
}) {
  const erasing = tool === "Eraser";
  const radius = width / 2;
  const dash = erasing ? "3 2" : undefined;
  const tick = radius + 2;
  const detail = `M ${tick} 0 h 4 M ${-tick} 0 h -4 M 0 ${tick} v 4 M 0 ${-tick} v -4`;

  return (
    <g
      data-drawing-cursor={tool}
      pointerEvents="none"
      transform={`translate(${point.x} ${point.y})`}
    >
      <circle
        fill="none"
        r={radius}
        stroke="#fff"
        strokeDasharray={dash}
        strokeWidth={2.5}
        vectorEffect="non-scaling-stroke"
      />
      <circle
        fill="none"
        r={radius}
        stroke="#222"
        strokeDasharray={dash}
        vectorEffect="non-scaling-stroke"
      />
      {!erasing && (
        <path
          d={detail}
          fill="none"
          stroke="#222"
          strokeLinecap="round"
          style={{ filter: "drop-shadow(0 0 1px white)" }}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </g>
  );
}

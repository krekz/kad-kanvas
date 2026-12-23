import { drawingStrokeLayers } from "@/lib/canvas/canvas.zod";

export function DrawingStroke({
  color,
  hardness,
  opacity,
  points,
  width,
}: {
  color: string;
  hardness?: number;
  opacity: number;
  points: string;
  width: number;
}) {
  return (
    <g
      fill="none"
      opacity={opacity}
      pointerEvents="none"
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {drawingStrokeLayers(width, hardness).map((layer) => (
        <polyline
          key={layer.width}
          opacity={layer.opacity}
          points={points}
          strokeWidth={layer.width}
        />
      ))}
    </g>
  );
}

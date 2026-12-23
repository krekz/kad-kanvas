import { useId } from "react";
import { DrawingStroke } from "@/components/editor/canvas/DrawingStroke";
import type { DrawingEraserSettings } from "@/lib/canvas/canvas.zod";

export function EraserSample({ width, hardness }: DrawingEraserSettings) {
  const mask = useId();
  return (
    <svg aria-hidden="true" data-eraser-width-sample height={106} width={164}>
      <defs>
        <mask
          height={106}
          id={mask}
          maskUnits="userSpaceOnUse"
          width={164}
          x={0}
          y={0}
        >
          <rect fill="white" height={106} width={164} />
          <DrawingStroke
            color="#000"
            hardness={hardness}
            opacity={1}
            points="53,53 111,53"
            width={width}
          />
        </mask>
      </defs>
      <rect
        fill="#742f42"
        height={106}
        mask={`url(#${mask})`}
        rx={3}
        width={164}
      />
    </svg>
  );
}

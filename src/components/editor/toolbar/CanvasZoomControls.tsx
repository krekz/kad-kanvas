import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
} from "@/stores/editor-canvas-runtime-store";

export function CanvasZoomControls({
  onChange,
  zoom,
  className,
}: {
  onChange: (zoom: number) => void;
  zoom: number;
  className?: string;
}) {
  return (
    <fieldset
      aria-label="Canvas zoom"
      className={cn(
        "flex shrink-0 items-center rounded-full border bg-card p-0.5 shadow-xs",
        className,
      )}
    >
      <Button
        aria-label="Zoom out"
        disabled={zoom <= ZOOM_MIN}
        onClick={() => onChange(zoom - ZOOM_STEP)}
        size="icon-sm"
        type="button"
        variant="ghost"
      >
        <Minus aria-hidden="true" size={16} />
      </Button>
      <Button
        aria-label={`Reset zoom to fit, ${zoom * 100}%`}
        aria-live="polite"
        className="min-w-12 tabular-nums"
        onClick={() => onChange(1)}
        size="sm"
        type="button"
        variant="ghost"
      >
        {zoom * 100}%
      </Button>
      <Button
        aria-label="Zoom in"
        disabled={zoom >= ZOOM_MAX}
        onClick={() => onChange(zoom + ZOOM_STEP)}
        size="icon-sm"
        type="button"
        variant="ghost"
      >
        <Plus aria-hidden="true" size={16} />
      </Button>
    </fieldset>
  );
}

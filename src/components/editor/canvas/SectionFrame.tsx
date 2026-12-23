import { Bone } from "@/components/ui/bone";
import { Button } from "@/components/ui/button";
import type { CanvasLoadState } from "@/lib/canvas/canvas-interaction";
import { CANVAS_WIDTH } from "@/lib/canvas/layout";

export interface PendingBox {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

type SectionFrameProps = {
  loadState: CanvasLoadState;
  onRetry: () => void;
  active: boolean;
  ariaLabel: string;
  bg?: string | null;
  color?: string | undefined;
  height: number;
  sectionRef: React.RefObject<HTMLElement | null>;
  pendingBoxes?: PendingBox[];
  sectionTop?: number;
};

export function SectionFrame({
  active,
  loadState,
  onRetry,
  ariaLabel,
  bg,
  color,
  height,
  sectionRef,
  pendingBoxes = [],
  sectionTop = 0,
}: SectionFrameProps) {
  const visibleBoxes = pendingBoxes
    .map((box) => ({ ...box, top: box.top - sectionTop }))
    .filter((box) => box.top + box.height > 0 && box.top < height);
  return (
    <section
      aria-busy={loadState.phase === "loading"}
      aria-label={ariaLabel}
      className="relative mx-auto shrink-0"
      ref={sectionRef}
      style={{
        backgroundColor: color,
        backgroundImage: bg ? `url(${bg})` : undefined,
        backgroundPosition: "center",
        backgroundSize: "cover",
        border: `1px solid var(${active ? "--foreground" : "--border"})`,
        height,
        pointerEvents: "none",
        overflow: "hidden",
        position: "relative",
        width: CANVAS_WIDTH,
      }}
    >
      {loadState.phase === "loading" && (
        <div
          aria-busy="true"
          aria-label="Loading canvas"
          className="absolute inset-0 z-20"
          role="status"
        >
          {visibleBoxes.map((box) => (
            <Bone
              className="absolute"
              height={Math.max(1, box.height)}
              key={box.id}
              style={{ left: box.left, top: box.top }}
              width={Math.max(1, box.width)}
            />
          ))}
        </div>
      )}
      {loadState.phase === "error" && (
        <div
          className="absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-3 rounded-xl border bg-card px-3 py-2 text-foreground text-sm shadow-md"
          role="alert"
        >
          <span>{loadState.message}</span>
          {
            <Button
              className="pointer-events-auto min-h-11"
              onClick={onRetry}
              size="sm"
              type="button"
              variant="outline"
            >
              Retry
            </Button>
          }
        </div>
      )}
    </section>
  );
}

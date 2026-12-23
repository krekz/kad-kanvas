import { CANVAS_WIDTH } from "@/lib/canvas/layout";
import { DRAWER_BACKDROP_MOTION } from "@/lib/overlay-motion";
import { cn } from "@/lib/utils";

export function NavbarSheetOverlay({
  className,
  onClose,
  open,
}: {
  className?: string;
  onClose: () => void;
  open: boolean;
}) {
  return (
    <button
      aria-hidden={!open}
      aria-label="Close navigation menu"
      className={cn(
        "fixed inset-y-0 left-[calc(var(--card-canvas-center,50%)/var(--card-canvas-zoom,1))] block -translate-x-1/2 border-0 bg-foreground/20 p-0 text-left backdrop-blur-[1px]",
        DRAWER_BACKDROP_MOTION,
        open ? "pointer-events-auto cursor-pointer" : "pointer-events-none",
        className,
      )}
      data-card-navigation-overlay=""
      data-state={open ? "open" : "closed"}
      disabled={!open}
      onClick={onClose}
      style={{ width: `min(${CANVAS_WIDTH}px, 100%)` }}
      tabIndex={open ? 0 : -1}
      type="button"
    />
  );
}

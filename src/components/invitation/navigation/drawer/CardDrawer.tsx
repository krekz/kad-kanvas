import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useEffect, useEffectEvent, useRef } from "react";
import { useDrawerDrag } from "@/hooks/invitation/use-drawer-drag";
import { CANVAS_WIDTH } from "@/lib/canvas/layout";
import { DRAWER_MOTION, OVERLAY_EXIT_ANIMATION } from "@/lib/overlay-motion";
import { cn } from "@/lib/utils";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";

interface CardDrawerProps {
  children: React.ReactNode;
  onOpenChange: (open: boolean) => void;
  onExited?: () => void;
  open: boolean;
  keepMounted?: boolean;
  scrollable?: boolean | undefined;
}

export function CardDrawer({
  open,
  onOpenChange,
  onExited,
  keepMounted = false,
  scrollable = false,
  children,
}: CardDrawerProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const closeDrawer = useEffectEvent(() => onOpenChange(false));
  const { background, secondaryFont } = useNavbarStyleStore();
  const dragHandlers = useDrawerDrag({
    contentRef,
    onClose: () => onOpenChange(false),
    open,
  });
  const drawerStyle: React.CSSProperties = {
    backgroundColor: background,
    fontFamily: secondaryFont,
    /* Inside CSS-zoomed workspace; dividing by zoom cancels ancestor scale. */
    left: "calc(var(--card-canvas-center, 50%) / var(--card-canvas-zoom, 1))",
    transform: "translateX(-50%)",
    touchAction: scrollable ? "pan-y" : "none",
    width: `min(${CANVAS_WIDTH}px, 100%)`,
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && contentRef.current?.contains(e.target))
        return;
      const rect = contentRef.current?.getBoundingClientRect();
      if (rect && e.clientX >= rect.left && e.clientX <= rect.right)
        closeDrawer();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open]);

  return (
    <DialogPrimitive.Root modal={false} onOpenChange={onOpenChange} open={open}>
      <DialogPrimitive.Content
        aria-describedby={undefined}
        aria-hidden={!open}
        className={cn(
          "pointer-events-auto bottom-0 z-50 flex flex-col overflow-hidden rounded-t-3xl shadow-2xl will-change-[opacity,translate]",
          "fixed max-h-[80vh]",
          DRAWER_MOTION,
          "data-[state=closed]:pointer-events-none",
        )}
        {...dragHandlers}
        {...(keepMounted ? { forceMount: true as const } : {})}
        inert={!open}
        onAnimationEnd={(event) => {
          if (
            !open &&
            event.target === event.currentTarget &&
            event.animationName === OVERLAY_EXIT_ANIMATION
          )
            onExited?.();
        }}
        onInteractOutside={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        ref={contentRef}
        style={drawerStyle}
      >
        <div aria-hidden="true" className="flex justify-center pt-2.5 pb-1">
          <span className="h-1.5 w-12 rounded-full bg-current opacity-25" />
        </div>
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col break-words",
            scrollable && "overflow-y-auto overscroll-contain",
          )}
        >
          {children}
        </div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Root>
  );
}

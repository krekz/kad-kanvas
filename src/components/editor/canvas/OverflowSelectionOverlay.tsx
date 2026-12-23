import * as fabric from "fabric";
import { useEffect, useRef } from "react";
import { drawLockBadge, getFabricId } from "@/lib/canvas/canvas-hook-helpers";
import { displayScaleForWidth } from "@/lib/canvas/display-scale";
import { overflowHitRegions } from "@/lib/canvas/editor-overflow";
import { isObjectLocked } from "@/lib/canvas/group-tree";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export function OverflowSelectionOverlay({
  canvas,
  viewport,
}: {
  canvas: fabric.Canvas | null;
  viewport: React.RefObject<HTMLElement | null>;
}) {
  const overlay = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = overlay.current;
    const scroll = viewport.current;
    if (!element || !scroll || !canvas) return;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const ctx = element.getContext("2d");
      if (!ctx) return;
      const active = canvas.getActiveObject();
      if (
        !active ||
        !overflowHitRegions(active.getBoundingRect(), canvas.height).some(
          (region) => region.width > 0 && region.height > 0,
        )
      ) {
        if (element.width || element.height) {
          element.width = 0;
          element.height = 0;
        }
        return;
      }
      const box = element.getBoundingClientRect();
      const card = canvas.getElement().getBoundingClientRect();
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        Math.sqrt(8_000_000 / (box.width * box.height || 1)),
        16_384 / (box.width || 1),
        16_384 / (box.height || 1),
      );
      const width = Math.ceil(box.width * ratio),
        height = Math.ceil(box.height * ratio);
      if (element.width !== width || element.height !== height) {
        element.width = width;
        element.height = height;
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, box.width, box.height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, box.width, box.height);
      ctx.rect(
        card.left - box.left,
        card.top - box.top,
        card.width,
        card.height,
      );
      ctx.clip("evenodd");
      ctx.translate(card.left - box.left, card.top - box.top);
      ctx.scale(
        displayScaleForWidth(card.width),
        displayScaleForWidth(card.width),
      );
      active._renderControls(ctx, { hasControls: false });
      if (active.hasControls) {
        ctx.fillStyle = active.cornerColor;
        ctx.strokeStyle = active.transparentCorners
          ? active.cornerColor
          : active.cornerStrokeColor;
        ctx.setLineDash(active.cornerDashArray ?? []);
        active.forEachControl((control, key) => {
          const point = active.oCoords[key];
          if (control.getVisibility(active, key))
            control.render(ctx, point.x, point.y, {}, active);
        });
      }
      if (
        !(active instanceof fabric.ActiveSelection) &&
        isObjectLocked(
          useEditorCanvasStore.getState().objects,
          getFabricId(active),
        )
      ) {
        const bounds = active.getBoundingRect();
        drawLockBadge(ctx, bounds.left + bounds.width - 12, bounds.top - 26);
      }
      ctx.restore();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const stop = canvas.on("after:render", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    scroll.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      stop();
      observer.disconnect();
      cancelAnimationFrame(frame);
      scroll.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [canvas, viewport]);
  return (
    <canvas
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      data-overflow-selection=""
      ref={overlay}
    />
  );
}

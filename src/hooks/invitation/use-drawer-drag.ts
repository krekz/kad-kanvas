import type { RefObject } from "react";
import { useRef } from "react";

interface DragState {
  pointerId: number;
  scale: number;
  startY: number;
  height: number;
  ty: number;
}

export function useDrawerDrag({
  contentRef,
  onClose,
  open,
}: {
  contentRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  open: boolean;
}) {
  const dragRef = useRef<DragState | null>(null);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const el = contentRef.current;
    if (!el || !open) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const height = el.getBoundingClientRect().height;
    dragRef.current = {
      height,
      scale: height / (el.offsetHeight || 1) || 1,
      pointerId: e.pointerId,
      startY: e.clientY,
      ty: 0,
    };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const s = dragRef.current;
    const el = contentRef.current;
    if (!s || !el || e.pointerId !== s.pointerId) return;
    const delta = e.clientY - s.startY;
    if (delta <= 4) return;
    const ty = delta;
    s.ty = ty;
    el.style.transitionProperty = "none";
    el.style.setProperty("--drawer-drag-offset", `${ty / s.scale}px`);
  }

  const onPointerCancel = () => {
    const el = contentRef.current;
    if (!el) return;
    dragRef.current = null;
    el.style.removeProperty("transition-property");
    el.style.removeProperty("--drawer-drag-offset");
  };

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const s = dragRef.current;
    const el = contentRef.current;
    if (!s || !el || e.pointerId !== s.pointerId) return;
    onPointerCancel();
    if (s.ty > s.height * 0.3) onClose();
  }

  return { onPointerCancel, onPointerDown, onPointerMove, onPointerUp };
}

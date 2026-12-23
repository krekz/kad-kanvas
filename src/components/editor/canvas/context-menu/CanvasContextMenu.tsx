import { useEffect, useRef, useState } from "react";
import { ContextMenuPanel } from "@/components/editor/canvas/context-menu/ContextMenuPanel";
import { Button } from "@/components/ui/button";
import {
  canvasAtPoint,
  findFabricTarget,
  nativeTextContext,
  selectContextTarget,
  targetIdFromResult,
} from "@/lib/editor/canvas/context-menu/canvas-context-target";
import { keyboardMenuPoint } from "@/lib/editor/canvas/context-menu/keyboard-menu-point";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export function CanvasContextMenu({
  children,
  readOnly = false,
}: {
  children: React.ReactNode;
  readOnly?: boolean;
}) {
  const returnFocus = useRef<HTMLElement | null>(null);
  const selectedId = useEditorCanvasStore(
    (state) => state.selectedObjectId ?? state.multiSelectedIds[0],
  );
  const [menu, setMenu] = useState<{
    returnFocus: HTMLElement | null;
    targetId: string;
    x: number;
    y: number;
  } | null>(null);
  useEffect(() => {
    const container = document.getElementById("canvas-scroll-container");
    if (!container) return;
    let rightClick: {
      id: string | null;
      timeStamp: number;
      x: number;
      y: number;
    } | null = null;
    const onDown = (e: MouseEvent) => {
      if (readOnly || nativeTextContext(e.target)) {
        rightClick = null;
        return;
      }
      if (e.button !== 2 && !(e.button === 0 && e.ctrlKey)) {
        rightClick = null;
        return;
      }
      const canvas = canvasAtPoint(e, container);
      if (!canvas) {
        rightClick = null;
        return;
      }
      try {
        const id = targetIdFromResult(canvas.findTarget(e));
        rightClick = { id, timeStamp: e.timeStamp, x: e.clientX, y: e.clientY };
        if (id) {
          e.stopImmediatePropagation();
          selectContextTarget(id, canvas);
        }
      } catch {
        rightClick = null;
      }
    };
    const onContext = (e: MouseEvent) => {
      if (readOnly || e.defaultPrevented || nativeTextContext(e.target)) {
        rightClick = null;
        setMenu(null);
        return;
      }
      const captured = Boolean(
        rightClick &&
        (e.button === 2 || e.ctrlKey) &&
        rightClick.x === e.clientX &&
        rightClick.y === e.clientY &&
        e.timeStamp - rightClick.timeStamp < 1000,
      );
      const id = captured
        ? (rightClick?.id ?? null)
        : findFabricTarget(e, container);
      rightClick = null;
      if (!id) {
        setMenu(null);
        return;
      }
      const canvas = canvasAtPoint(e, container);
      if (canvas) selectContextTarget(id, canvas);
      e.preventDefault();
      returnFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : container;
      setMenu({
        returnFocus: returnFocus.current,
        targetId: id,
        x: e.clientX,
        y: e.clientY,
      });
    };
    const onKey = (e: KeyboardEvent) => {
      rightClick = null;
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        readOnly
      )
        return;
      if (!(e.key === "ContextMenu" || (e.shiftKey && e.key === "F10"))) return;
      if (
        !(e.target instanceof Element) ||
        !e.target.closest("[data-editor-shortcuts]") ||
        e.target.closest("button") ||
        nativeTextContext(e.target)
      )
        return;
      const store = useEditorCanvasStore.getState();
      const id = store.selectedObjectId ?? store.multiSelectedIds[0];
      if (!id) return;
      e.preventDefault();
      returnFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : container;
      setMenu({
        returnFocus: returnFocus.current,
        targetId: id,
        ...keyboardMenuPoint(container),
      });
    };
    container.addEventListener("mousedown", onDown, { capture: true });
    container.addEventListener("contextmenu", onContext, { capture: true });
    window.addEventListener("keydown", onKey);
    return () => {
      container.removeEventListener("mousedown", onDown, { capture: true });
      container.removeEventListener("contextmenu", onContext, {
        capture: true,
      });
      window.removeEventListener("keydown", onKey);
    };
  }, [readOnly]);
  return (
    <>
      {children}
      {!readOnly && selectedId && (
        <Button
          aria-expanded={menu !== null}
          aria-haspopup="menu"
          className="absolute top-3 left-3 z-30 rounded-full shadow-md xl:top-auto xl:right-4 xl:bottom-4 xl:left-auto"
          onClick={(event) => {
            returnFocus.current = event.currentTarget;
            const rect = event.currentTarget.getBoundingClientRect();
            setMenu({
              returnFocus: returnFocus.current,
              targetId: selectedId,
              x: rect.left,
              y: rect.top,
            });
          }}
          variant="outline"
        >
          Element actions
        </Button>
      )}
      {!readOnly && menu && (
        <ContextMenuPanel
          onClose={() => setMenu(null)}
          returnFocus={menu.returnFocus}
          targetId={menu.targetId}
          x={menu.x}
          y={menu.y}
        />
      )}
    </>
  );
}

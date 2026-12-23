import type * as fabric from "fabric";
import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { displayScaleForWidth } from "../../../lib/canvas/display-scale";
import {
  overflowWorkspace,
  revealDelta,
} from "../../../lib/canvas/editor-overflow";
import { setEditorSelectionReveal } from "../../../lib/editor/editor-viewport";
import { useEditorCanvasRuntimeStore } from "../../../stores/editor-canvas-runtime-store";
import type { OverflowSelection } from "../../../types/editor/canvas/overflow-selection-types";
import { CANVAS_WIDTH } from "../../../lib/canvas/layout";

type ViewportRef = RefObject<HTMLElement | null>;
type Workspace = { horizontal: number; top: number; bottom: number };

function usePersistentWorkspace(
  selection: OverflowSelection | null,
  sceneHeight: number,
): Workspace {
  const desired = overflowWorkspace(selection?.bounds ?? null, sceneHeight);
  const [peak, setPeak] = useState({
    top: desired.top,
    bottom: desired.bottom,
  });
  if (desired.top > peak.top || desired.bottom > peak.bottom) {
    setPeak({
      top: Math.max(peak.top, desired.top),
      bottom: Math.max(peak.bottom, desired.bottom),
    });
  }
  return {
    horizontal: desired.horizontal,
    top: Math.max(peak.top, desired.top),
    bottom: Math.max(peak.bottom, desired.bottom),
  };
}

function useCanvasZoom(viewportRef: ViewportRef, canvas: fabric.Canvas | null) {
  const zoom = useEditorCanvasRuntimeStore((state) => state.zoom);
  const setZoom = useEditorCanvasRuntimeStore((state) => state.setZoom);
  const setTriggerZoom = useEditorCanvasRuntimeStore(
    (state) => state.setTriggerZoom,
  );
  const anchor = useRef<{ x: number; y: number } | null>(null);
  const changeZoom = useCallback(
    (next: number) => {
      const viewport = viewportRef.current;
      const column = viewport?.querySelector<HTMLElement>(
        "[data-editor-canvas-column]",
      );
      if (
        next === useEditorCanvasRuntimeStore.getState().zoom ||
        !viewport ||
        !column
      )
        return;
      const view = viewport.getBoundingClientRect();
      const card = column.getBoundingClientRect();
      const scale = displayScaleForWidth(card.width);
      anchor.current = {
        x: (view.left + viewport.clientWidth / 2 - card.left) / scale,
        y: (view.top + viewport.clientHeight / 2 - card.top) / scale,
      };
      setZoom(next);
    },
    [setZoom, viewportRef],
  );
  useEffect(() => {
    setTriggerZoom(changeZoom);
    return () => {
      setTriggerZoom(null);
    };
  }, [changeZoom, setTriggerZoom]);
  useLayoutEffect(() => {
    const current = anchor.current;
    const viewport = viewportRef.current;
    const column = viewport?.querySelector<HTMLElement>(
      "[data-editor-canvas-column]",
    );
    if (!current || !viewport || !column) return;
    anchor.current = null;
    const view = viewport.getBoundingClientRect();
    const card = column.getBoundingClientRect();
    const scale = displayScaleForWidth(card.width);
    viewport.scrollBy({
      left:
        card.left + current.x * scale - view.left - viewport.clientWidth / 2,
      top: card.top + current.y * scale - view.top - viewport.clientHeight / 2,
      behavior: "instant",
    });
    canvas?.requestRenderAll();
  }, [canvas, viewportRef, zoom]);
  return zoom;
}

function useSelectionReveal(
  viewportRef: ViewportRef,
  canvas: fabric.Canvas | null,
  selection: OverflowSelection | null,
  workspace: Workspace,
) {
  const pending = useRef<{
    id: string;
    target: { x: number; y: number } | undefined;
  } | null>(null);
  const [version, setVersion] = useState(0);
  const previousWorkspace = useRef({
    horizontal: workspace.horizontal,
    top: workspace.top,
  });
  const reveal = (id: string, target?: { x: number; y: number }) => {
    pending.current = { id, target };
    setVersion((current) => current + 1);
    canvas?.requestRenderAll();
  };
  useEffect(() => {
    setEditorSelectionReveal((id) => {
      pending.current = { id, target: undefined };
      setVersion((current) => current + 1);
      canvas?.requestRenderAll();
    });
    return () => setEditorSelectionReveal(null);
  }, [canvas]);
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const column = viewport?.querySelector<HTMLElement>(
      "[data-editor-canvas-column]",
    );
    if (!viewport || !column) return;
    const card = column.getBoundingClientRect();
    const scale = displayScaleForWidth(card.width);
    const previous = previousWorkspace.current;
    const offset = (horizontal: number) =>
      Math.max(
        0,
        (viewport.clientWidth - (CANVAS_WIDTH + horizontal * 2) * scale) / 2,
      ) +
      horizontal * scale;
    viewport.scrollLeft +=
      Math.round(offset(workspace.horizontal)) -
      Math.round(offset(previous.horizontal));
    viewport.scrollTop +=
      Math.round(workspace.top * scale) - Math.round(previous.top * scale);
    previousWorkspace.current = {
      horizontal: workspace.horizontal,
      top: workspace.top,
    };
    if (
      !selection ||
      !pending.current ||
      !selection.ids.includes(pending.current.id)
    )
      return;
    const target = pending.current.target;
    const centerX = selection.bounds.left + selection.bounds.width / 2;
    const centerY = selection.bounds.top + selection.bounds.height / 2;
    if (
      target &&
      (Math.abs(centerX - target.x) > 2 || Math.abs(centerY - target.y) > 2)
    )
      return;
    pending.current = null;
    const view = viewport.getBoundingClientRect();
    const actual = column.getBoundingClientRect();
    const bounds = selection.bounds;
    const left = actual.left + bounds.left * scale;
    const right = actual.left + (bounds.left + bounds.width) * scale;
    const top = actual.top + bounds.top * scale;
    const bottom = actual.top + (bounds.top + bounds.height) * scale;
    const margin = 32 * scale;
    const dx = revealDelta(left, right, view.left, view.right, margin);
    const dy = revealDelta(top, bottom, view.top, view.bottom, margin);
    viewport.scrollBy({ left: dx, top: dy, behavior: "instant" });
  }, [selection, version, viewportRef, workspace.horizontal, workspace.top]);
  return reveal;
}

export function useCanvasViewport({
  canvas,
  sceneHeight,
  selection,
  viewportRef,
}: {
  canvas: fabric.Canvas | null;
  sceneHeight: number;
  selection: OverflowSelection | null;
  viewportRef: ViewportRef;
}) {
  const workspace = usePersistentWorkspace(selection, sceneHeight);
  const zoom = useCanvasZoom(viewportRef, canvas);
  const reveal = useSelectionReveal(viewportRef, canvas, selection, workspace);
  return { reveal, workspace, zoom };
}

import { ActiveSelection, type Canvas } from "fabric";
import { getFabricCanvas } from "@/lib/canvas/gallery-crop";
import { selectionIds } from "@/lib/canvas/group-tree";
import { selectMultiEditSelection } from "@/lib/editor/multi-edit";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { contextMenuSelection } from "./menu-selection";

function pointerHit(result: object): unknown {
  if ("currentTarget" in result) return result.currentTarget;
  if ("target" in result) return result.target;
  return result;
}

export function targetIdFromResult(result: unknown): string | null {
  if (!result || typeof result !== "object") return null;
  const hit = pointerHit(result);
  if (hit instanceof ActiveSelection) {
    for (const child of hit.getObjects()) {
      const id = targetIdFromResult(child);
      if (id) return id;
    }
  }
  if (hit && typeof hit === "object" && "get" in hit) {
    const getter = hit.get;
    if (typeof getter === "function") {
      const id: unknown = getter.call(hit, "data-id");
      if (typeof id === "string" && id.length > 0) return id;
    }
  }
  return null;
}

export function canvasAtPoint(
  e: MouseEvent,
  container: HTMLElement,
): Canvas | null {
  const upper = container.querySelector("canvas.upper-canvas");
  if (!(upper instanceof HTMLCanvasElement)) return null;
  const canvas = getFabricCanvas();
  if (!canvas) return null;
  const bounds = upper.getBoundingClientRect();
  if (
    e.clientX < bounds.left ||
    e.clientX > bounds.right ||
    e.clientY < bounds.top ||
    e.clientY > bounds.bottom
  )
    return null;
  return canvas;
}

export function findFabricTarget(
  e: MouseEvent,
  container: HTMLElement,
): string | null {
  const canvas = canvasAtPoint(e, container);
  if (!canvas) return null;
  try {
    return targetIdFromResult(canvas.findTarget(e));
  } catch {
    return null;
  }
}

export function nativeTextContext(target: EventTarget | null): boolean {
  if (
    target instanceof Element &&
    target.closest("input, textarea, [contenteditable]")
  )
    return true;
  const active = getFabricCanvas()?.getActiveObject();
  return Boolean(active && "isEditing" in active && active.isEditing === true);
}

export function selectContextTarget(id: string, canvas: Canvas): void {
  const store = useEditorCanvasStore.getState();
  const { target } = contextMenuSelection(
    store.objects,
    store.editingGroupId,
    store.multiSelectedIds,
    id,
  );
  const selectedIds = selectionIds(store);
  const selected = selectMultiEditSelection(
    store.objects,
    store.editingGroupId,
    selectedIds,
  );
  if (selected.selectedUnits.some((unit) => unit.id === target.id)) return;
  const object = canvas
    .getObjects()
    .find((item) => item.get("data-id") === target.id);
  if (object) canvas.setActiveObject(object);
  store.selectObject(target.id);
}

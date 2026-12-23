import { childrenBbox } from "../canvas/group-geometry";
import { findObject, isObjectLocked } from "../canvas/group-tree";
import { getEditorViewportCenterY } from "./editor-viewport";
import { duplicateObject, moveObject } from "./object-factory";
import { useEditorCanvasStore } from "../../stores/editor-canvas-store";
import type { SerializedObject } from "../canvas/canvas.zod";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "../canvas/layout";
import { CARD_SECTIONS } from "./editor-canvas-schema";

interface EditorClipboard {
  objects: SerializedObject[];
  cut?: boolean;
}

let clipboard: EditorClipboard | null = null;
let pasteCount = 0;

function setEditorClipboard(data: EditorClipboard): void {
  clipboard = structuredClone(data);
  pasteCount = 0;
}

export function copyEditorObjects(ids: string[]): number {
  return transferEditorObjects(ids, false);
}

export function cutEditorObjects(ids: string[]): number {
  return transferEditorObjects(ids, true);
}

function transferEditorObjects(ids: string[], cut: boolean): number {
  const store = useEditorCanvasStore.getState();
  const targets = ids
    .map((id) => findObject(store.objects, id))
    .filter(
      (object): object is SerializedObject =>
        object !== null && (!cut || !isObjectLocked(store.objects, object.id)),
    );
  if (cut) store.removeObjects(targets.map((object) => object.id));
  const remaining = useEditorCanvasStore.getState().objects;
  const copied = cut
    ? targets.filter((object) => !findObject(remaining, object.id))
    : targets;
  setEditorClipboard({ objects: copied, cut });
  return copied.length;
}

export function getEditorClipboardPasteStatus() {
  if (!clipboard || clipboard.objects.length === 0) return "empty" as const;
  return "ready" as const;
}

export function pasteEditorClipboard(): "empty" | "pasted" {
  if (!clipboard || clipboard.objects.length === 0) return "empty";
  const store = useEditorCanvasStore.getState();
  const bounds = childrenBbox(clipboard.objects);
  const sectionTop =
    store.activeSection === CARD_SECTIONS.content ? FRONT_HEIGHT : 0;
  const centerY = Math.max(
    sectionTop + bounds.height / 2,
    getEditorViewportCenterY(sectionTop + FRONT_HEIGHT / 2),
  );
  const offset = (pasteCount++ % 10) * 20;
  const dx = CANVAS_WIDTH / 2 - (bounds.left + bounds.width / 2) + offset;
  const dy = centerY - (bounds.top + bounds.height / 2) + offset;
  store.addObjects(
    clipboard.objects.map((object) =>
      clipboard?.cut
        ? moveObject(object, dx, dy)
        : duplicateObject(object, dx, dy),
    ),
  );
  if (clipboard.cut) clipboard = { ...clipboard, cut: false };
  return "pasted";
}

import { useEffect } from "react";
import { toast } from "sonner";
import {
  collectSelectedTextObjects,
  findObject,
  isObjectLocked,
  selectionIds,
} from "../../lib/canvas/group-tree";
import { OBJECT_TYPES } from "../../lib/canvas/canvas.zod";
import type { TextObjectProps } from "../../lib/canvas/object-types";
import {
  copyEditorObjects,
  cutEditorObjects,
  pasteEditorClipboard,
} from "../../lib/editor/editor-clipboard";
import { shouldIgnoreEditorShortcut } from "../../lib/editor/keyboard-guard";
import {
  type TextStyleKey,
  unifyTextFormat,
} from "../../lib/editor/text-format";
import { useEditorCanvasStore } from "../../stores/editor-canvas-store";
import type { SerializedObject } from "../../lib/canvas/canvas.zod";

function isTextStyleKey(key: string): key is TextStyleKey {
  return key === "b" || key === "i" || key === "u";
}

export const useKeybind = ({ enabled = true }: { enabled?: boolean } = {}) => {
  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreEditorShortcut(e)) return;
      const key = e.key.toLowerCase();
      const isMod = e.metaKey || e.ctrlKey;

      if (isMod && key === "c" && !e.shiftKey) {
        const state = useEditorCanvasStore.getState();
        const ids = selectionIds(state);
        if (ids.length === 0) return;
        e.preventDefault();
        copyEditorObjects(ids);
      }

      if (isMod && key === "x" && !e.shiftKey) {
        const state = useEditorCanvasStore.getState();
        const ids = selectionIds(state);
        if (ids.length === 0) return;
        e.preventDefault();
        if (cutEditorObjects(ids) === 0) {
          toast.error(
            ids.length > 1
              ? "All selected elements are locked"
              : "This element is locked",
          );
        }
      }

      if (isMod && key === "v" && !e.shiftKey) {
        const result = pasteEditorClipboard();
        if (result === "empty") return;
        e.preventDefault();
      }

      if (e.shiftKey && !isMod && (key === "h" || key === "v")) {
        const axis = key === "h" ? "x" : "y";
        const state = useEditorCanvasStore.getState();
        const ids = selectionIds(state);
        if (ids.length === 0) return;
        e.preventDefault();
        state.toggleFlip(axis, ids);
      }

      if (isMod && e.shiftKey && key === "l") {
        const state = useEditorCanvasStore.getState();
        const ids = selectionIds(state);
        if (ids.length === 0) return;
        e.preventDefault();
        state.toggleLock(ids);
      }

      if (key === "delete" || key === "backspace") {
        const state = useEditorCanvasStore.getState();
        const ids = selectionIds(state);
        if (ids.length === 0) return;
        e.preventDefault();
        const targets = ids
          .map((id) => findObject(state.objects, id))
          .filter(
            (o): o is SerializedObject =>
              o != null && !isObjectLocked(state.objects, o.id),
          );
        if (state.multiSelectedIds.length > 0) {
          state.removeObjects(ids);
        } else if (state.selectedObjectId) {
          state.removeObject(state.selectedObjectId);
        }
        const remaining = useEditorCanvasStore.getState().objects;
        if (targets.every((o) => findObject(remaining, o.id))) {
          toast.error(
            ids.length > 1
              ? "All selected elements are locked"
              : "This element is locked",
          );
        }
      }

      if (isMod && key === "z" && !e.shiftKey) {
        e.preventDefault();
        useEditorCanvasStore.getState().undo();
      }

      if (isMod && key === "z" && e.shiftKey) {
        e.preventDefault();
        useEditorCanvasStore.getState().redo();
      }

      if (isMod && key === "d") {
        e.preventDefault();
        useEditorCanvasStore.getState().duplicateSelected();
      }

      if (isMod && ["b", "i", "u"].includes(key)) {
        const { multiSelectedIds, objects, selectedObjectId } =
          useEditorCanvasStore.getState();
        const ids =
          multiSelectedIds.length > 1
            ? multiSelectedIds
            : selectedObjectId
              ? [selectedObjectId]
              : [];
        const targets = collectSelectedTextObjects(objects, ids);
        if (targets.length === 0) return;
        e.preventDefault();
        const store = useEditorCanvasStore.getState();
        store.pushHistory();
        const rawKey = key;
        if (!isTextStyleKey(rawKey)) return;
        const textProps = targets
          .map((o) => o.props)
          .filter((p): p is TextObjectProps => p.type === OBJECT_TYPES.text);
        if (textProps.length === 0) return;
        const updates = unifyTextFormat(rawKey, textProps);
        for (const obj of targets) {
          store.updateObject(obj.id, updates);
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [enabled]);
};

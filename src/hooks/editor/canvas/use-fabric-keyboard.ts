import * as fabric from "fabric";
import { useEffect } from "react";
import {
  bakeGroupChildren,
  getFabricId,
} from "../../../lib/canvas/canvas-hook-helpers";
import { getCanvasCoordinateSection } from "../../../lib/canvas/document-scene";
import { childrenBbox } from "../../../lib/canvas/group-geometry";
import {
  findObject,
  isObjectLocked,
  selectionIds,
} from "../../../lib/canvas/group-tree";
import { nudgePosition } from "../../../lib/canvas/nudge";
import { OBJECT_TYPES } from "../../../lib/canvas/canvas.zod";
import { sectionOfObject, toStoreTop } from "../../../lib/editor/card-sections";
import type { CardSection } from "../../../lib/editor/editor-canvas-schema";
import { shouldIgnoreEditorShortcut } from "../../../lib/editor/keyboard-guard";
import { useEditorCanvasRuntimeStore } from "../../../stores/editor-canvas-runtime-store";
import { useEditorCanvasStore } from "../../../stores/editor-canvas-store";
import { MAX_OBJECT_SCALE } from "../../../lib/canvas/canvas.zod";

interface UseFabricKeyboardConfig {
  enabled?: boolean;
  fabricRef: React.RefObject<fabric.Canvas | null>;
}

export function useFabricKeyboard(config: UseFabricKeyboardConfig) {
  const { enabled = true, fabricRef } = config;

  useEffect(() => {
    if (!enabled) return;
    let pendingNudge: {
      canvas: fabric.Canvas;
      ids: string[];
      section: CardSection;
    } | null = null;

    const finalizeNudge = () => {
      pendingNudge = null;
    };

    const commitNudge = () => {
      if (!pendingNudge) return;
      for (const id of pendingNudge.ids) {
        const fo = pendingNudge.canvas
          .getObjects()
          .find((object) => getFabricId(object) === id);
        const storeObj = findObject(
          useEditorCanvasStore.getState().objects,
          id,
        );
        if (!fo || !storeObj) continue;
        if (
          storeObj.props.type === OBJECT_TYPES.group &&
          fo instanceof fabric.Group
        ) {
          const children = bakeGroupChildren(
            fo,
            pendingNudge.section,
            storeObj.props.children,
          );
          if (!children) continue;
          const bounds = childrenBbox(children);
          useEditorCanvasStore.getState().updateObject(id, {
            angle: 0,
            children,
            height: bounds.height,
            left: bounds.left,
            scaleX: 1,
            scaleY: 1,
            top: bounds.top,
            width: bounds.width,
          });
        } else {
          const xy = fo.getXY();
          useEditorCanvasStore.getState().updateObject(id, {
            left: xy.x,
            top: toStoreTop(xy.y, pendingNudge.section),
          });
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreEditorShortcut(e)) return;
      const key = e.key.toLowerCase();
      if (!e.metaKey && !e.ctrlKey && ["[", "]", "-", "=", "+"].includes(key)) {
        const canvas = fabricRef.current;
        const active = canvas?.getActiveObject();
        const state = useEditorCanvasStore.getState();
        const ids = selectionIds(state);
        if (
          !canvas ||
          !active ||
          !ids.length ||
          ids.some((id) => isObjectLocked(state.objects, id))
        )
          return;
        const rotate = key === "[" || key === "]";
        if (
          rotate
            ? active.lockRotation
            : active.lockScalingX || active.lockScalingY
        )
          return;
        e.preventDefault();
        canvas.fire("editor:transform-start", { target: active });
        const center = active.getRelativeCenterPoint();
        if (rotate) {
          active.set({
            angle: (active.angle + (key === "]" ? 5 : -5)) % 360,
          });
        } else {
          const factor = key === "-" ? 0.95 : 1.05;
          active.set({
            scaleX: Math.min(
              MAX_OBJECT_SCALE,
              Math.max(0.01, active.scaleX * factor),
            ),
            scaleY: Math.min(
              MAX_OBJECT_SCALE,
              Math.max(0.01, active.scaleY * factor),
            ),
          });
        }
        active.setPositionByOrigin(center, "center", "center");
        active.setCoords();
        const object =
          ids.length === 1 ? findObject(state.objects, ids[0]) : null;
        if (
          object?.props.type === "group" &&
          !active.group &&
          !(active instanceof fabric.ActiveSelection)
        ) {
          state.runHistoryAction(() =>
            state.updateObject(object.id, {
              left: active.left,
              top: active.top,
              angle: active.angle,
              scaleX: active.scaleX,
              scaleY: active.scaleY,
            }),
          );
        } else canvas.fire("object:modified", { target: active });
        const bounds = active.getBoundingRect();
        useEditorCanvasRuntimeStore
          .getState()
          .setTransformAnnouncement(
            rotate
              ? `Rotation ${Math.round(active.angle)} degrees`
              : `Size ${Math.round(bounds.width)} by ${Math.round(bounds.height)}`,
          );
        canvas.requestRenderAll();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && key === "a") {
        e.preventDefault();
        const canvas = fabricRef.current;
        if (!canvas) return;
        const store = useEditorCanvasStore.getState();
        const all = canvas.getObjects().filter((o) => {
          const id = getFabricId(o);
          if (!id) return false;
          const storeObj = findObject(store.objects, id);
          return (
            !!storeObj &&
            sectionOfObject(storeObj) === store.activeSection &&
            !isObjectLocked(store.objects, id)
          );
        });
        if (all.length === 0) {
          canvas.discardActiveObject();
          store.selectObject(null);
          store.setMultiSelected([]);
          canvas.renderAll();
          return;
        }
        const ids = all.flatMap((o) => {
          const id = getFabricId(o);
          return id ? [id] : [];
        });
        if (all.length === 1) {
          store.selectObject(ids[0]);
          canvas.setActiveObject(all[0]);
        } else {
          store.setMultiSelected(ids);
          canvas.setActiveObject(new fabric.ActiveSelection(all, { canvas }));
        }
        canvas.renderAll();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && key === "g") {
        e.preventDefault();
        const store = useEditorCanvasStore.getState();
        if (store.editingGroupId) {
          store.setEditingGroup(null);
        } else {
          const selected = store.selectedObjectId
            ? findObject(store.objects, store.selectedObjectId)
            : null;
          if (selected?.props.type === OBJECT_TYPES.group) {
            store.ungroupSelected();
          } else {
            store.groupSelected();
          }
        }
        return;
      }

      if (e.key === "Escape") {
        const store = useEditorCanvasStore.getState();
        store.selectObject(null);
        store.setMultiSelected([]);
        store.setEditingGroup(null);
        fabricRef.current?.discardActiveObject();
        fabricRef.current?.renderAll();
        return;
      }

      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        const canvas = pendingNudge?.canvas ?? fabricRef.current;
        if (!canvas) return;
        const active = canvas.getActiveObject();
        const state = useEditorCanvasStore.getState();
        const selectedIds = selectionIds(state);
        if (!active && selectedIds.length === 0) return;
        e.preventDefault();
        const delta = e.shiftKey ? 10 : 1;
        if (
          active?.group &&
          !(active.group instanceof fabric.ActiveSelection) &&
          selectedIds.length === 1 &&
          getFabricId(active) === selectedIds[0] &&
          !isObjectLocked(state.objects, selectedIds[0])
        ) {
          canvas.fire("editor:transform-start", { target: active });
          const xy = active.getXY();
          const next = nudgePosition(xy.x, xy.y, e.key, delta);
          active.setXY(new fabric.Point(next.left, next.top));
          active.setCoords();
          canvas.fire("object:modified", { target: active });
          canvas.requestRenderAll();
          return;
        }
        const liveSelection =
          active instanceof fabric.ActiveSelection
            ? active.getObjects()
            : active
              ? [active]
              : [];
        const selected = new Set(selectedIds);
        const matches =
          selectedIds.length === liveSelection.length &&
          liveSelection.every((object) => selected.has(getFabricId(object)));
        const objects =
          selectedIds.length > 0 && !matches
            ? canvas
                .getObjects()
                .filter((object) => selected.has(getFabricId(object)))
            : liveSelection;

        const storeObjects = useEditorCanvasStore.getState().objects;
        const unlocked = objects.filter((o) => {
          const id = getFabricId(o);
          if (!id) return false;
          const storeObj = findObject(storeObjects, id);
          return !!storeObj && !isObjectLocked(storeObjects, id);
        });
        if (unlocked.length === 0) return;

        if (!pendingNudge) {
          useEditorCanvasStore.getState().pushHistory();
          pendingNudge = {
            canvas,
            ids: unlocked.flatMap((o) => {
              const id = getFabricId(o);
              return id ? [id] : [];
            }),
            section:
              getCanvasCoordinateSection(canvas) ??
              useEditorCanvasStore.getState().activeSection,
          };
        }

        for (const obj of unlocked) {
          const xy = obj.getXY();
          const next = nudgePosition(xy.x, xy.y, e.key, delta);
          obj.setXY(new fabric.Point(next.left, next.top));
          obj.setCoords();
        }
        commitNudge();
        canvas.renderAll();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        finalizeNudge();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", finalizeNudge);
    const unsubscribe = useEditorCanvasStore.subscribe((state, prev) => {
      if (
        state.selectedObjectId !== prev.selectedObjectId ||
        state.multiSelectedIds !== prev.multiSelectedIds
      ) {
        finalizeNudge();
      }
    });
    return () => {
      finalizeNudge();
      unsubscribe();
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", finalizeNudge);
    };
  }, [enabled, fabricRef]);
}

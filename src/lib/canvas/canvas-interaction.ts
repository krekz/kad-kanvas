import * as fabric from "fabric";
import {
  bakeGroupChildren,
  buildObjectUpdate,
  createFabricObject,
  ensureFontsForObjects,
  getFabricId,
  isObjectProps,
  isTransformUnchanged,
} from "./canvas-hook-helpers";
import { applyObjectLock } from "./canvas-lock";
import { COUNTDOWN_DATA_KEY, isCountdownTextProps } from "./countdown";
import { updateGroupFromProps } from "./group-fabric";
import { childrenBbox } from "./group-geometry";
import {
  effectiveShadowOf,
  findObject,
  flattenEditingGroup,
  inheritedOpacityOf,
  isAncestorLocked,
  isObjectLocked,
} from "./group-tree";
import { enforceCanvasImageBudget } from "./image-resources";
import { OBJECT_TYPES } from "./canvas.zod";
import { fabricUpdate, toFabricShadow } from "./shape-registry";
import { toCanvasLocal } from "../editor/card-sections";
import type { CardSection } from "../editor/editor-canvas-schema";
import { CARD_SECTIONS } from "../editor/editor-canvas-schema";
import { useEditorCanvasRuntimeStore } from "../../stores/editor-canvas-runtime-store";
import { useEditorCanvasStore } from "../../stores/editor-canvas-store";
import type { SerializedObject } from "./canvas.zod";

import { renderableCanvasResourceIssue } from "./resource-issue";

function findFabricObject(
  objects: fabric.FabricObject[],
  id: string,
): fabric.FabricObject | undefined {
  for (const object of objects) {
    if (getFabricId(object) === id) return object;
    if (object instanceof fabric.Group) {
      const child = findFabricObject(object.getObjects(), id);
      if (child) return child;
    }
  }
  return undefined;
}

export function isCropSessionObject(id: string): boolean {
  return useEditorCanvasRuntimeStore.getState().cropSession?.objectId === id;
}

type SelectionResolution =
  | { dropped: boolean; kind: "none"; objects: fabric.FabricObject[] }
  | {
      dropped: boolean;
      id: string;
      kind: "single";
      objects: fabric.FabricObject[];
    }
  | {
      dropped: boolean;
      ids: string[];
      kind: "multi";
      objects: fabric.FabricObject[];
    };

function resolveSelection(
  selected: fabric.FabricObject[],
  storeObjects: SerializedObject[],
): SelectionResolution {
  const selectable = selected.filter((o) => {
    const id = getFabricId(o);
    if (!id) return false;
    const storeObj = findObject(storeObjects, id);
    return (
      storeObj != null && !isObjectLocked(storeObjects, id, selected.length > 1)
    );
  });
  const dropped = selectable.length !== selected.length;
  if (selectable.length === 0) return { dropped, kind: "none", objects: [] };
  if (selectable.length === 1) {
    const only = selectable[0];
    const id = getFabricId(only);
    if (!id) return { dropped: true, kind: "none", objects: [] };
    return { dropped, id, kind: "single", objects: [only] };
  }
  const ids = selectable.flatMap((o) => {
    const id = getFabricId(o);
    return id ? [id] : [];
  });
  return { dropped, ids, kind: "multi", objects: selectable };
}

export function isPersistableTarget(
  storeObj: SerializedObject | null | undefined,
  obj: fabric.FabricObject,
): boolean {
  if (!storeObj || storeObj.props.locked) return false;
  if (!Number.isFinite(obj.left) || !Number.isFinite(obj.top)) return false;
  return true;
}

export function enterGroupEditing(
  target: fabric.FabricObject | undefined,
): boolean {
  const store = useEditorCanvasStore.getState();
  if (
    useEditorCanvasRuntimeStore.getState().readOnly ||
    !(target instanceof fabric.Group) ||
    target instanceof fabric.ActiveSelection
  )
    return false;
  const id = getFabricId(target);
  const group = findObject(store.objects, id);
  if (
    group?.props.type !== OBJECT_TYPES.group ||
    isObjectLocked(store.objects, id)
  )
    return false;
  if (target.group instanceof fabric.ActiveSelection) return false;
  let root = target;
  while (root.group) root = root.group;
  const rootId = getFabricId(root);
  const rootObject = findObject(store.objects, rootId);
  if (rootObject?.props.type !== OBJECT_TYPES.group) return false;
  const children = bakeGroupChildren(
    root,
    CARD_SECTIONS.front,
    rootObject.props.children,
  );
  if (!children) return false;
  const bounds = rootObject.props.preserveBounds
    ? root.getBoundingRect()
    : childrenBbox(children);
  store.updateObject(rootId, {
    children,
    ...bounds,
    angle: 0,
    scaleX: 1,
    scaleY: 1,
  });
  store.setEditingGroup(id);
  return true;
}

export function persistableTransform(
  storeObj: SerializedObject | null | undefined,
  obj: fabric.FabricObject,
  section: CardSection,
): Record<string, unknown> | null {
  if (!storeObj || !isPersistableTarget(storeObj, obj)) return null;
  if (isTransformUnchanged(storeObj, obj, section)) return null;
  return {
    ...buildObjectUpdate(obj, section),
    opacity: storeObj.props.opacity,
  };
}

type ReconcileCanvasContext = {
  cropSessionId: string | null;
  editingGroupId: string | null;
  multiSelectedIds: string[];
  section: CardSection;
  selectedObjectId: string | null;
  storeObjects: SerializedObject[];
};

export type CanvasLoadState =
  | { phase: "loading" }
  | { phase: "ready"; objects: SerializedObject[] }
  | { phase: "error"; message: string };

export function sameLoadState(a: CanvasLoadState, b: CanvasLoadState): boolean {
  if (a.phase === "error" && b.phase === "error")
    return a.message === b.message;
  if (a.phase === "ready" && b.phase === "ready")
    return a.objects === b.objects;
  return a.phase === b.phase;
}

export type CanvasInteraction = {
  beginInteraction: () => void;
  endInteraction: () => void;
  beginTextEditing: () => void;
  endTextEditing: () => void;
  handleSelectionChanged: (canvas: fabric.Canvas | null) => void;
  handleSelectionCleared: () => void;
  reconcileCanvasSection: (
    canvas: fabric.Canvas | null,
    context: ReconcileCanvasContext,
  ) => string[];
  scheduleReconcile: (
    canvas: fabric.Canvas | null,
    context: ReconcileCanvasContext,
    fonts?: Promise<unknown>,
    onState?: (state: CanvasLoadState) => void,
  ) => () => void;
};

function hasSimpleSelection(context: ReconcileCanvasContext) {
  return (
    !context.editingGroupId &&
    !context.cropSessionId &&
    context.multiSelectedIds.length === 0
  );
}

type ReadyScene = {
  canvas: fabric.Canvas;
  context: ReconcileCanvasContext;
};

function changedSceneObjects(
  baseline: ReadyScene | undefined,
  canvas: fabric.Canvas,
  next: ReconcileCanvasContext,
  liveObjects: fabric.FabricObject[],
  fabricById: Map<string, fabric.FabricObject>,
): SerializedObject[] | null {
  if (baseline?.canvas !== canvas) return null;

  const previous = baseline.context;
  const objects = next.storeObjects;
  if (
    previous.section !== next.section ||
    previous.storeObjects === objects ||
    !hasSimpleSelection(previous) ||
    !hasSimpleSelection(next) ||
    previous.storeObjects.length !== objects.length ||
    liveObjects.length !== objects.length ||
    fabricById.size !== objects.length
  )
    return null;

  const changed: SerializedObject[] = [];
  for (const [index, object] of objects.entries()) {
    const prior = previous.storeObjects[index];
    const live = liveObjects[index];
    if (
      prior.id !== object.id ||
      prior.props.type !== object.props.type ||
      fabricById.get(object.id) !== live ||
      live.get("data-props") !== prior.props
    )
      return null;
    if (object !== prior) changed.push(object);
  }
  return changed;
}

export function createCanvasInteraction(): CanvasInteraction {
  const isInteracting = { current: false };
  const isUpdating = { current: false };
  const skipClear = { current: false };
  const skipSelection = { current: false };
  const textEditing = { current: false };
  let readyScene: ReadyScene | undefined;

  const beginInteraction = () => {
    isInteracting.current = true;
    useEditorCanvasStore.getState().setTransforming(true);
  };

  const endInteraction = () => {
    if (textEditing.current) return;
    isInteracting.current = false;
    useEditorCanvasStore.getState().setTransforming(false);
  };

  const beginTextEditing = () => {
    textEditing.current = true;
    isInteracting.current = true;
  };

  const endTextEditing = () => {
    textEditing.current = false;
    isInteracting.current = false;
  };

  const handleSelectionChanged = (canvas: fabric.Canvas | null) => {
    if (skipSelection.current) return;
    if (!canvas) return;

    const active = canvas.getActiveObject();
    const selected =
      !active || active instanceof fabric.ActiveSelection
        ? (active?.getObjects() ?? [])
        : [active];
    const resolution = resolveSelection(
      selected,
      useEditorCanvasStore.getState().objects,
    );

    if (resolution.kind === "none") {
      if (!active) {
        useEditorCanvasStore.getState().selectObject(null);
        useEditorCanvasStore.getState().setMultiSelected([]);
      } else {
        canvas.discardActiveObject();
        canvas.renderAll();
      }
      return;
    }

    if (resolution.dropped) {
      skipClear.current = true;
      canvas.discardActiveObject();
      skipClear.current = false;
      if (resolution.kind === "multi") {
        const sel = new fabric.ActiveSelection(resolution.objects, {
          canvas,
        });
        canvas.setActiveObject(sel);
      } else {
        canvas.setActiveObject(resolution.objects[0]);
      }
      canvas.renderAll();
    }

    if (resolution.kind === "single") {
      useEditorCanvasStore.getState().selectObject(resolution.id);
    } else {
      useEditorCanvasStore.getState().setMultiSelected(resolution.ids);
    }
  };

  const handleSelectionCleared = () => {
    if (skipClear.current || isUpdating.current) return;
    useEditorCanvasStore.getState().selectObject(null);
    useEditorCanvasStore.getState().setMultiSelected([]);
  };

  const canReconcile = (
    canvas: fabric.Canvas | null,
  ): canvas is fabric.Canvas =>
    !!canvas &&
    !canvas.disposed &&
    !canvas.destroyed &&
    !isInteracting.current &&
    !isUpdating.current;

  const syncSelection = (
    canvas: fabric.Canvas,
    next: ReconcileCanvasContext,
  ) => {
    if (readyScene?.canvas !== canvas || !canReconcile(canvas)) return false;

    const previous = readyScene.context;
    if (
      previous.storeObjects !== next.storeObjects ||
      previous.section !== next.section ||
      previous.selectedObjectId === next.selectedObjectId ||
      !hasSimpleSelection(previous) ||
      !hasSimpleSelection(next) ||
      canvas.getActiveObject() instanceof fabric.ActiveSelection
    )
      return false;

    const id = next.selectedObjectId;
    const target = id ? findFabricObject(canvas.getObjects(), id) : undefined;
    if (id && (!target || target.group || !findObject(next.storeObjects, id)))
      return false;
    if (target !== canvas.getActiveObject()) {
      skipSelection.current = true;
      skipClear.current = true;
      try {
        if (target) canvas.setActiveObject(target);
        else canvas.discardActiveObject();
        canvas.requestRenderAll();
      } finally {
        skipSelection.current = false;
        skipClear.current = false;
      }
    }
    readyScene.context = next;
    return true;
  };

  const reconcileCanvasSection = (
    canvas: fabric.Canvas | null,
    context: ReconcileCanvasContext,
    baseline = readyScene,
  ) => {
    const {
      cropSessionId,
      editingGroupId,
      multiSelectedIds,
      section,
      selectedObjectId,
      storeObjects,
    } = context;

    if (!canReconcile(canvas)) return [];

    readyScene = undefined;
    if (renderableCanvasResourceIssue(storeObjects))
      return storeObjects.map((object) => object.id);
    isUpdating.current = true;
    const failures: string[] = [];
    try {
      const renderObjects = flattenEditingGroup(storeObjects, editingGroupId);
      const fabricById = new Map<string, fabric.FabricObject>();
      const liveObjects = canvas.getObjects();
      for (const fo of liveObjects) {
        const id = getFabricId(fo);
        if (id) fabricById.set(id, fo);
      }
      const hasActiveSelection =
        canvas.getActiveObject() instanceof fabric.ActiveSelection;
      const changes = hasActiveSelection
        ? null
        : changedSceneObjects(
            baseline,
            canvas,
            context,
            liveObjects,
            fabricById,
          );
      const updates = changes ?? renderObjects;
      const fullSceneIds =
        changes === null
          ? new Set(renderObjects.map((object) => object.id))
          : undefined;

      if (hasActiveSelection) {
        skipClear.current = true;
        canvas.discardActiveObject();
        skipClear.current = false;
      }
      if (fullSceneIds) {
        for (const [id, fo] of fabricById) {
          if (fullSceneIds.has(id)) continue;
          canvas.remove(fo);
          fabricById.delete(id);
        }
      }
      for (const obj of updates) {
        if (obj.id === cropSessionId) continue;
        const opacity =
          (obj.props.opacity ?? 1) *
          (editingGroupId ? inheritedOpacityOf(storeObjects, obj.id) : 1);
        const fo = fabricById.get(obj.id);
        const serialized: unknown = fo ? fo.toObject() : null;
        const previous: Record<string, unknown> | null = fo
          ? Object.fromEntries(
              Object.keys(serialized ?? {}).map((key): [string, unknown] => {
                const value: unknown = fo.get(key);
                return [key, value];
              }),
            )
          : null;
        try {
          const isLocked = editingGroupId
            ? isObjectLocked(storeObjects, obj.id)
            : obj.props.locked === true;
          const previousProps: unknown = fo?.get("data-props");
          if (
            !fo ||
            (isObjectProps(previousProps) &&
              previousProps.type !== obj.props.type)
          ) {
            const created = createFabricObject(obj);
            if (!created) throw new Error("Object could not be constructed");
            created.set({
              opacity,
              shadow: toFabricShadow(
                effectiveShadowOf(
                  storeObjects,
                  editingGroupId,
                  obj.id,
                  obj.props.shadow,
                ),
              ),
              top: toCanvasLocal(created.top, section),
            });
            applyObjectLock(created, isLocked);
            created.setCoords();
            if (fo) {
              skipClear.current = true;
              canvas.remove(fo);
              skipClear.current = false;
            }
            canvas.add(created);
            fabricById.set(obj.id, created);
            continue;
          }
          const p = obj.props;
          fo.set({
            angle: p.angle,
            flipX: p.flipX === true,
            flipY: p.flipY === true,
            left: p.left,
            opacity,
            scaleX: p.scaleX,
            scaleY: p.scaleY,
            shadow: toFabricShadow(
              effectiveShadowOf(
                storeObjects,
                editingGroupId,
                obj.id,
                obj.props.shadow,
              ),
            ),
            snapThreshold: 8,
            top: toCanvasLocal(p.top, section),
          });
          if (p.type === OBJECT_TYPES.group) {
            if (fo instanceof fabric.Group) {
              if (!updateGroupFromProps(fo, p, createFabricObject, section))
                throw new Error("Group could not be updated");
              fo.set({
                angle: p.angle,
                scaleX: p.scaleX,
                scaleY: p.scaleY,
                left: p.left,
                top: toCanvasLocal(p.top, section),
              });
            }
          } else {
            fabricUpdate[p.type](fo, p);
          }
          fo.set("data-props", p);
          fo.set(COUNTDOWN_DATA_KEY, isCountdownTextProps(p));
          applyObjectLock(fo, isLocked);
          fo.setCoords();
        } catch {
          failures.push(obj.id);
          if (fo && previous) {
            fo.set(previous);
            fo.setCoords();
          }
        }
      }

      for (const [index, object] of updates.entries()) {
        const target = fabricById.get(object.id);
        if (!target) continue;
        if (changes === null) canvas.moveObjectTo(target, index);
      }

      const ids =
        fullSceneIds && multiSelectedIds.length > 0
          ? multiSelectedIds.filter(
              (id) => fullSceneIds.has(id) && !isObjectLocked(storeObjects, id),
            )
          : null;

      if (
        selectedObjectId &&
        findObject(storeObjects, selectedObjectId) &&
        !isAncestorLocked(storeObjects, selectedObjectId)
      ) {
        const fo =
          fabricById.get(selectedObjectId) ??
          findFabricObject(canvas.getObjects(), selectedObjectId);
        if (fo) {
          skipSelection.current = true;
          canvas.setActiveObject(fo);
          skipSelection.current = false;
        } else canvas.discardActiveObject();
      } else if (ids && ids.length > 0) {
        const found = ids
          .map((id) => fabricById.get(id))
          .filter((o): o is fabric.FabricObject => !!o);
        if (found.length > 1) {
          const sel = new fabric.ActiveSelection(found, { canvas });
          skipSelection.current = true;
          canvas.setActiveObject(sel);
          skipSelection.current = false;
        } else if (found.length === 1) {
          const single = found[0];
          skipSelection.current = true;
          canvas.setActiveObject(single);
          skipSelection.current = false;
        }
      } else {
        canvas.discardActiveObject();
      }

      enforceCanvasImageBudget(canvas);
      canvas.requestRenderAll();
      if (!failures.length) readyScene = { canvas, context };
      return failures;
    } finally {
      isUpdating.current = false;
      skipSelection.current = false;
      skipClear.current = false;
      if (!canvas.disposed && !canvas.destroyed)
        canvas.fire("editor:reconciled", { target: canvas });
    }
  };

  const scheduleReconcile = (
    canvas: fabric.Canvas | null,
    context: ReconcileCanvasContext,
    fonts?: Promise<unknown>,
    onState?: (state: CanvasLoadState) => void,
  ) => {
    let cancelled = false;
    const report = (state: CanvasLoadState) => {
      if (!cancelled && canvas && !canvas.disposed && !canvas.destroyed)
        onState?.(state);
    };
    if (canvas && !fonts && syncSelection(canvas, context)) {
      report({ phase: "ready", objects: context.storeObjects });
      return () => {};
    }
    const baseline = readyScene;
    readyScene = undefined;
    const resourceIssue = renderableCanvasResourceIssue(context.storeObjects);
    if (resourceIssue) {
      report({ phase: "error", message: resourceIssue });
      return () => {
        cancelled = true;
      };
    }
    report({ phase: "loading" });
    let fontLoad: Promise<unknown>;
    try {
      fontLoad = fonts ?? ensureFontsForObjects(context.storeObjects);
    } catch (error) {
      fontLoad = Promise.reject(
        error instanceof Error ? error : new Error(String(error)),
      );
    }
    void fontLoad
      .then((loaded) => {
        if (cancelled || !canvas || canvas.disposed || canvas.destroyed) return;
        if (loaded === false) {
          report({ phase: "error", message: "Fonts could not be loaded." });
          return;
        }
        const failures = reconcileCanvasSection(canvas, context, baseline);
        report(
          failures.length
            ? {
                phase: "error",
                message:
                  "Some objects could not be drawn. Your document is preserved.",
              }
            : { phase: "ready", objects: context.storeObjects },
        );
      })
      .catch(() => {
        report({
          phase: "error",
          message:
            "Canvas resources could not be loaded. Your document is preserved.",
        });
      });

    return () => {
      cancelled = true;
    };
  };

  return {
    beginInteraction,
    endInteraction,
    beginTextEditing,
    endTextEditing,
    handleSelectionChanged,
    handleSelectionCleared,
    reconcileCanvasSection,
    scheduleReconcile,
  };
}

import * as fabric from "fabric";
import { toast } from "sonner";
import {
  bakeGroupChildren,
  createFabricObject,
  isObjectProps,
} from "../lib/canvas/canvas-hook-helpers";
import { propsEqual } from "../lib/canvas/group-fabric";
import {
  type Box,
  bboxFromBoxes,
  childrenBbox,
  objectBox,
} from "../lib/canvas/group-geometry";
import {
  findObject,
  groupPropsOf,
  isAncestorLocked,
  isObjectLocked,
  mapObjects,
  moveChildInEditingGroup,
  removeObjectById,
  resolveObject,
  selectionIds,
  withGroupBbox,
} from "../lib/canvas/group-tree";
import { OBJECT_TYPES } from "../lib/canvas/canvas.zod";
import { uid } from "../lib/canvas/uid";
import {
  canvasDocumentState,
  sameSnapshotObject,
} from "../lib/editor/canvas-document";
import {
  getSectionHint,
  sectionOfObject,
  setSectionHint,
} from "../lib/editor/card-sections";
import {
  CARD_SECTIONS,
  type CardSection,
} from "../lib/editor/editor-canvas-schema";
import {
  getEditorViewportCenterY,
  revealEditorObject,
} from "../lib/editor/editor-viewport";
import {
  type DistributeAxis,
  type ObjectAlignment,
  selectMultiEditSelection,
} from "../lib/editor/multi-edit";
import { duplicateObject, moveObject } from "../lib/editor/object-factory";
import { useEditorCanvasRuntimeStore } from "./editor-canvas-runtime-store";
import { navbarStyleSnapshot, useNavbarStyleStore } from "./navbar-style-store";
import { create } from "zustand";
import type {
  CanvasSections,
  NavbarStyle,
  ObjectProps,
  SerializedObject,
} from "../lib/canvas/canvas.zod";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "../lib/canvas/layout";
import { renderableCanvasResourceIssue } from "../lib/canvas/resource-issue";

const MAX_HISTORY = 50;
const FRAME_NEUTRAL_PROPS = new Set<string>([
  "fill",
  "fontFamily",
  "locked",
  "opacity",
  "shadow",
  "stroke",
  "underline",
]);

function affectsGroupFrame(updates: Partial<ObjectProps>): boolean {
  return Object.keys(updates).some((key) => !FRAME_NEUTRAL_PROPS.has(key));
}

let historyActionDepth = 0;

interface HistorySnapshot {
  backgroundImage: { front: string | null; content: string | null };
  navbarStyle?: NavbarStyle;
  objects: SerializedObject[];
  sections?: CanvasSections | undefined;
}

interface EditorCanvasStore {
  activeSection: CardSection;
  loadedCardId: string | null;
  sections: CanvasSections | undefined;
  setSectionStyle: (
    section: CardSection,
    style: NonNullable<CanvasSections[CardSection]>,
  ) => void;
  addObject: (obj: SerializedObject) => void;
  addDrawing: (obj: SerializedObject) => void;
  addObjects: (objs: SerializedObject[]) => void;
  alignObjects: (alignment: ObjectAlignment, reference?: "canvas") => void;
  backgroundImage: { front: string | null; content: string | null };
  bringForward: (id: string) => void;
  bringToFront: (id: string) => void;
  distributeObjects: (axis: DistributeAxis) => void;
  moveZOrder: (
    id: string,
    dir: "forward" | "backward" | "front" | "back",
  ) => void;
  duplicateSelected: (ids?: string[]) => void;
  editingGroupId: string | null;
  groupSelected: () => void;
  history: { past: HistorySnapshot[]; future: HistorySnapshot[] };
  isTransforming: boolean;
  multiSelectedIds: string[];
  objects: SerializedObject[];
  pushHistory: () => void;
  runHistoryAction: (action: () => void) => void;
  updateObjects: (
    updates: { id: string; updates: Partial<ObjectProps> }[],
  ) => void;
  redo: () => void;
  removeObject: (id: string) => void;
  removeObjects: (ids: string[]) => void;
  reorderObjects: (orderedIds: string[]) => void;
  selectedObjectId: string | null;
  selectObject: (id: string | null) => void;
  sendBackward: (id: string) => void;
  sendToBack: (id: string) => void;
  setActiveSection: (section: CardSection) => void;
  setBackgroundImage: (bg: {
    front: string | null;
    content: string | null;
  }) => void;
  setEditingGroup: (groupId: string | null) => void;
  setMultiSelected: (ids: string[]) => void;
  setTransforming: (v: boolean) => void;
  toggleFlip: (axis: "x" | "y", ids: string[]) => void;
  setLocked: (ids: string[], locked: boolean) => void;
  toggleLock: (ids: string[]) => void;
  undo: () => void;
  ungroupSelected: () => void;
  clearHistory: () => void;
  updateObject: (id: string, updates: Partial<ObjectProps>) => void;
}

function snapshot(get: () => EditorCanvasStore): HistorySnapshot {
  const { objects, backgroundImage, sections } = get();
  return {
    backgroundImage,
    navbarStyle: navbarStyleSnapshot(),
    objects,
    sections,
  };
}

function sameHistorySnapshot(before: HistorySnapshot, after: HistorySnapshot) {
  const { objects: previous, ...previousSettings } = before;
  const { objects, ...settings } = after;
  return (
    previous.length === objects.length &&
    JSON.stringify(previousSettings) === JSON.stringify(settings) &&
    (previous === objects ||
      previous.every((object, index) =>
        sameSnapshotObject(object, objects[index]),
      ))
  );
}

function viewportCenterY(height: number, section: CardSection): number {
  const sectionTop = section === CARD_SECTIONS.front ? 0 : FRONT_HEIGHT;
  const sectionCenter = sectionTop + FRONT_HEIGHT / 2;
  const viewportCenter = getEditorViewportCenterY(sectionCenter);
  const halfHeight = height / 2;
  const objectCenter = sectionTop + halfHeight;
  if (section === CARD_SECTIONS.front) {
    return Math.min(
      Math.max(objectCenter, FRONT_HEIGHT - halfHeight),
      Math.max(objectCenter, viewportCenter),
    );
  }
  return Math.max(objectCenter, viewportCenter);
}

function placeObjectAtY(
  obj: SerializedObject,
  centerY: number,
): SerializedObject {
  const box = objectBox(obj.props);
  return {
    ...obj,
    props: {
      ...obj.props,
      top: obj.props.top + centerY - (box.top + box.height / 2),
    } satisfies ObjectProps,
  };
}

function revealObject(obj: SerializedObject): void {
  const b = objectBox(obj.props);
  revealEditorObject(b.top, b.height);
}

interface Offset {
  dx: number;
  dy: number;
}

interface UnitShift extends Offset {
  id: SerializedObject["id"];
}

interface UnitPlacement {
  box: Box;
  unit: SerializedObject;
}

const MOVEMENT_EPSILON = 1e-6;

function isMovement(offset: Offset): boolean {
  return (
    Math.abs(offset.dx) > MOVEMENT_EPSILON ||
    Math.abs(offset.dy) > MOVEMENT_EPSILON
  );
}

function placementsOf(units: SerializedObject[]): UnitPlacement[] {
  return units.map((unit) => ({ box: objectBox(unit.props), unit }));
}

function alignmentOffset(
  box: Box,
  selection: Box,
  alignment: ObjectAlignment,
): Offset {
  switch (alignment) {
    case "left":
      return { dx: selection.left - box.left, dy: 0 };
    case "center":
      return {
        dx: selection.left + selection.width / 2 - (box.left + box.width / 2),
        dy: 0,
      };
    case "right":
      return {
        dx: selection.left + selection.width - (box.left + box.width),
        dy: 0,
      };
    case "top":
      return { dx: 0, dy: selection.top - box.top };
    case "middle":
      return {
        dx: 0,
        dy: selection.top + selection.height / 2 - (box.top + box.height / 2),
      };
    case "bottom":
      return {
        dx: 0,
        dy: selection.top + selection.height - (box.top + box.height),
      };
  }
}

function alignmentShifts(
  placements: UnitPlacement[],
  alignment: ObjectAlignment,
  reference?: "canvas",
): UnitShift[] {
  const selection = bboxFromBoxes(placements.map(({ box }) => box));
  const bounds =
    reference === "canvas"
      ? { ...selection, left: 0, width: CANVAS_WIDTH }
      : selection;
  return placements.flatMap(({ box, unit }) => {
    const offset = alignmentOffset(box, bounds, alignment);
    return isMovement(offset) ? [{ id: unit.id, ...offset }] : [];
  });
}

function distributeShifts(
  placements: UnitPlacement[],
  axis: DistributeAxis,
): UnitShift[] {
  const horizontal = axis === "horizontal";
  const ordered = [...placements].sort((a, b) =>
    horizontal ? a.box.left - b.box.left : a.box.top - b.box.top,
  );
  const first = ordered[0];
  const last = ordered[ordered.length - 1];
  const start = horizontal ? first.box.left : first.box.top;
  const end = horizontal
    ? last.box.left + last.box.width
    : last.box.top + last.box.height;
  const totalSize = ordered.reduce(
    (sum, { box }) => sum + (horizontal ? box.width : box.height),
    0,
  );
  const gap = (end - start - totalSize) / (ordered.length - 1);
  const shifts: UnitShift[] = [];
  let cursor = start;
  for (let index = 0; index < ordered.length; index += 1) {
    const { box, unit } = ordered[index];
    if (index > 0 && index < ordered.length - 1) {
      const offset = horizontal
        ? { dx: cursor - box.left, dy: 0 }
        : { dx: 0, dy: cursor - box.top };
      if (isMovement(offset)) shifts.push({ id: unit.id, ...offset });
    }
    cursor += (horizontal ? box.width : box.height) + gap;
  }
  return shifts;
}

function shiftObjects(
  objects: SerializedObject[],
  shifts: UnitShift[],
): SerializedObject[] {
  let next = objects;
  for (const { dx, dy, id } of shifts) {
    next = mapObjects(next, id, (obj) => moveObject(obj, dx, dy));
  }
  return next;
}

export const useEditorCanvasStore = create<EditorCanvasStore>()((set, get) => ({
  activeSection: CARD_SECTIONS.front,
  loadedCardId: null,

  addObject: (obj) => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const { activeSection } = get();
    get().pushHistory();
    const targetY = viewportCenterY(objectBox(obj.props).height, activeSection);
    const positioned = placeObjectAtY(obj, targetY);
    set((s) => ({
      objects: [...s.objects, positioned],
      selectedObjectId: positioned.id,
    }));
    revealObject(positioned);
  },

  addDrawing: (obj) => {
    if (
      useEditorCanvasRuntimeStore.getState().readOnly ||
      obj.props.type !== "stroke"
    )
      return;
    const objects = [...get().objects, obj];
    const issue = renderableCanvasResourceIssue(objects);
    if (issue) {
      toast.error(issue);
      return;
    }
    get().pushHistory();
    set({ objects });
  },

  addObjects: (objs) => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    if (objs.length === 0) return;
    get().pushHistory();
    const ids = objs.map((o) => o.id);
    set((s) => ({
      multiSelectedIds: ids,
      objects: [...s.objects, ...objs],
      selectedObjectId: objs.length === 1 ? objs[0].id : null,
    }));
    revealObject(objs[objs.length - 1]);
  },

  alignObjects: (alignment, reference) =>
    get().runHistoryAction(() => {
      if (useEditorCanvasRuntimeStore.getState().readOnly) return;
      const { objects, editingGroupId, multiSelectedIds } = get();
      const { units } = selectMultiEditSelection(
        objects,
        editingGroupId,
        multiSelectedIds,
      );
      if (units.length < 2) return;
      const shifts = alignmentShifts(placementsOf(units), alignment, reference);
      if (shifts.length === 0) return;
      set({ objects: shiftObjects(objects, shifts) });
    }),

  distributeObjects: (axis) =>
    get().runHistoryAction(() => {
      if (useEditorCanvasRuntimeStore.getState().readOnly) return;
      const { objects, editingGroupId, multiSelectedIds } = get();
      const { units } = selectMultiEditSelection(
        objects,
        editingGroupId,
        multiSelectedIds,
      );
      if (units.length < 3) return;
      const shifts = distributeShifts(placementsOf(units), axis);
      if (shifts.length === 0) return;
      set({ objects: shiftObjects(objects, shifts) });
    }),

  backgroundImage: { content: null, front: null },

  setBackgroundImage: (bg) => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const cur = get().backgroundImage;
    if (cur.front === bg.front && cur.content === bg.content) return;
    get().pushHistory();
    set({ backgroundImage: bg });
  },

  sections: undefined,
  setSectionStyle: (section, style) => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const { sections } = get();
    const current = sections?.[section];
    const next = { ...current, ...style };
    if (
      next.color === current?.color &&
      next.imageVisible === current?.imageVisible
    )
      return;
    get().pushHistory();
    set({ sections: { ...sections, [section]: next } });
  },

  moveZOrder: (id, dir) =>
    get().runHistoryAction(() => {
      if (useEditorCanvasRuntimeStore.getState().readOnly) return;
      const { objects, editingGroupId } = get();
      if (isObjectLocked(objects, id)) return;
      const moved = moveChildInEditingGroup(objects, editingGroupId, id, dir);
      if (moved) {
        get().pushHistory();
        set({ objects: moved });
        return;
      }
      const idx = objects.findIndex((o) => o.id === id);
      if (idx < 0) return;
      if (dir === "forward" && idx >= objects.length - 1) return;
      if (dir === "backward" && idx <= 0) return;
      if (dir === "front" && idx === objects.length - 1) return;
      if (dir === "back" && idx === 0) return;
      get().pushHistory();
      const objs = [...objects];
      if (dir === "forward") {
        [objs[idx], objs[idx + 1]] = [objs[idx + 1], objs[idx]];
      } else if (dir === "backward") {
        [objs[idx], objs[idx - 1]] = [objs[idx - 1], objs[idx]];
      } else if (dir === "front") {
        const [obj] = objs.splice(idx, 1);
        objs.push(obj);
      } else {
        const [obj] = objs.splice(idx, 1);
        objs.unshift(obj);
      }
      set({ objects: objs });
    }),

  bringForward: (id) => get().moveZOrder(id, "forward"),

  bringToFront: (id) => get().moveZOrder(id, "front"),

  duplicateSelected: (targetIds) => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const {
      activeSection,
      editingGroupId,
      multiSelectedIds,
      objects,
      selectedObjectId,
    } = get();
    const ids =
      targetIds ?? selectionIds({ multiSelectedIds, selectedObjectId });
    if (ids.length === 0) return;
    const sources = ids
      .map((id) => resolveObject(objects, editingGroupId, id)?.obj)
      .filter(
        (o): o is SerializedObject =>
          o != null && !isObjectLocked(objects, o.id),
      );
    if (sources.length === 0) return;
    get().pushHistory();
    const bounds = childrenBbox(sources);
    const centerY = viewportCenterY(bounds.height, activeSection);
    const dy = centerY - (bounds.top + bounds.height / 2);
    const dups = sources.map((src) => {
      const dup = duplicateObject(src, 20, dy);
      const hinted = getSectionHint(src.id);
      if (hinted) setSectionHint(dup.id, hinted);
      const baseName = src.name.replace(/\s+\d+$/, "");
      const count = objects.filter(
        (o) => o.props.type === src.props.type,
      ).length;
      dup.name = `${baseName} ${count + 1}`;
      return dup;
    });
    const dupIds = dups.map((d) => d.id);
    if (editingGroupId) {
      set((s) => ({
        multiSelectedIds: dupIds,
        objects: mapObjects(s.objects, editingGroupId, (g) => {
          const groupProps = groupPropsOf(g.props);
          return withGroupBbox({
            ...g,
            props: {
              ...groupProps,
              children: [...groupProps.children, ...dups],
            },
          });
        }),
        selectedObjectId: dups.length === 1 ? dups[0].id : null,
      }));
    } else {
      set((s) => ({
        multiSelectedIds: dupIds,
        objects: [...s.objects, ...dups],
        selectedObjectId: dups.length === 1 ? dups[0].id : null,
      }));
    }
    for (const dup of dups) revealObject(dup);
  },
  editingGroupId: null,

  groupSelected: () => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const { editingGroupId, multiSelectedIds, objects, selectedObjectId } =
      get();
    if (editingGroupId) return;
    const ids = selectionIds({ multiSelectedIds, selectedObjectId });
    if (ids.length < 2) return;
    const memberIds = new Set(ids);
    const members = objects.filter((o) => memberIds.has(o.id));
    if (members.length < 2) return;
    if (members.some((m) => m.props.locked)) return;
    get().pushHistory();
    const bbox = childrenBbox(members);
    const groupCount = objects.filter(
      (o) => o.props.type === OBJECT_TYPES.group,
    ).length;
    const group: SerializedObject = {
      id: uid(),
      name: `Group ${groupCount + 1}`,
      props: {
        angle: 0,
        children: members,
        height: bbox.height,
        left: bbox.left,
        opacity: 1,
        scaleX: 1,
        scaleY: 1,
        top: bbox.top,
        type: OBJECT_TYPES.group,
        width: bbox.width,
      },
    };
    let insertAt = 0;
    let membersSeen = 0;
    for (let i = 0; i < objects.length; i++) {
      if (!memberIds.has(objects[i].id)) continue;
      insertAt = i - membersSeen;
      membersSeen++;
    }
    const remaining = objects.filter((o) => !memberIds.has(o.id));
    set({
      multiSelectedIds: [],
      objects: [
        ...remaining.slice(0, insertAt),
        group,
        ...remaining.slice(insertAt),
      ],
      selectedObjectId: group.id,
    });
  },
  history: { future: [], past: [] },
  isTransforming: false,
  multiSelectedIds: [],
  objects: [],

  pushHistory: () => {
    if (historyActionDepth > 0) return;
    set((s) => {
      const snap = snapshot(get);
      const past = [...s.history.past, snap];
      if (past.length > MAX_HISTORY) {
        past.splice(0, past.length - MAX_HISTORY);
      }
      return {
        history: { future: [], past },
      };
    });
  },

  runHistoryAction: (action) => {
    if (historyActionDepth > 0) {
      action();
      return;
    }
    const before = snapshot(get);
    const history = get().history;
    historyActionDepth++;
    try {
      action();
    } finally {
      historyActionDepth--;
      if (!sameHistorySnapshot(before, snapshot(get))) {
        set({
          history: {
            future: [],
            past: [...history.past, before].slice(-MAX_HISTORY),
          },
        });
      }
    }
  },

  clearHistory: () => set({ history: { past: [], future: [] } }),
  redo: () => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const { history } = get();
    if (history.future.length === 0) return;
    useEditorCanvasRuntimeStore.getState().cancelCropSession();
    const next = history.future[0];
    const newFuture = history.future.slice(1);
    const current = snapshot(get);
    set({
      ...canvasDocumentState({
        activeSection: get().activeSection,
        ...next,
      }),
      history: {
        future: newFuture,
        past: [...history.past, current],
      },
    });
    useNavbarStyleStore.getState().loadNavbarStyle(next.navbarStyle);
  },

  removeObject: (id) => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const { objects, selectedObjectId } = get();
    const obj = findObject(objects, id);
    if (!obj || isObjectLocked(objects, id)) return;
    get().pushHistory();
    set({
      objects: removeObjectById(objects, id),
      selectedObjectId: selectedObjectId === id ? null : selectedObjectId,
    });
  },

  removeObjects: (ids) => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const { objects } = get();
    const targets = ids
      .map((id) => findObject(objects, id))
      .filter(
        (o): o is SerializedObject =>
          o != null && !isObjectLocked(objects, o.id),
      );
    if (targets.length === 0) return;
    get().pushHistory();
    const delIds = targets.map((o) => o.id);
    set((s) => {
      let next = s.objects;
      for (const id of delIds) next = removeObjectById(next, id);
      return {
        multiSelectedIds: [],
        objects: next,
        selectedObjectId:
          s.selectedObjectId && delIds.includes(s.selectedObjectId)
            ? null
            : s.selectedObjectId,
      };
    });
  },

  reorderObjects: (orderedIds) =>
    get().runHistoryAction(() => {
      if (useEditorCanvasRuntimeStore.getState().readOnly) return;
      const { objects, editingGroupId } = get();
      if (editingGroupId && isObjectLocked(objects, editingGroupId)) return;
      const group = editingGroupId ? findObject(objects, editingGroupId) : null;
      if (group && group.props.type === OBJECT_TYPES.group) {
        const childMap = new Map(group.props.children.map((c) => [c.id, c]));
        const reorderedChildren: SerializedObject[] = [];
        for (const id of orderedIds) {
          const child = childMap.get(id);
          if (child) reorderedChildren.push(child);
        }
        if (
          group.props.children.some(
            (obj, index) =>
              isObjectLocked(objects, obj.id) &&
              reorderedChildren[index]?.id !== obj.id,
          )
        )
          return;
        if (reorderedChildren.length === group.props.children.length) {
          get().pushHistory();
          set((s) => ({
            objects: mapObjects(s.objects, group.id, (g) => {
              const groupProps = groupPropsOf(g.props);
              return withGroupBbox({
                ...g,
                props: {
                  ...groupProps,
                  children: reorderedChildren,
                },
              });
            }),
          }));
          return;
        }
      }
      const objMap = new Map(objects.map((o) => [o.id, o]));
      const reordered: SerializedObject[] = [];
      for (const id of orderedIds) {
        const obj = objMap.get(id);
        if (obj) reordered.push(obj);
      }
      if (reordered.length !== objects.length) return;
      if (
        objects.some(
          (obj, index) =>
            isObjectLocked(objects, obj.id) && reordered[index]?.id !== obj.id,
        )
      )
        return;
      get().pushHistory();
      set({ objects: reordered });
    }),

  selectedObjectId: null,

  selectObject: (id) => {
    if (id && isAncestorLocked(get().objects, id)) return;
    const object = id ? findObject(get().objects, id) : null;
    set({
      multiSelectedIds: [],
      selectedObjectId: id,
      activeSection: object ? sectionOfObject(object) : get().activeSection,
    });
  },

  sendBackward: (id) => get().moveZOrder(id, "backward"),

  sendToBack: (id) => get().moveZOrder(id, "back"),

  setActiveSection: (section) => set({ activeSection: section }),

  setEditingGroup: (groupId) => {
    const objects = get().objects;
    const group = groupId ? findObject(objects, groupId) : null;
    if (
      groupId &&
      (group?.props.type !== OBJECT_TYPES.group ||
        isObjectLocked(objects, groupId))
    )
      return;
    set({
      editingGroupId: groupId,
      activeSection: group ? sectionOfObject(group) : get().activeSection,
      multiSelectedIds: [],
      selectedObjectId: null,
    });
  },

  setMultiSelected: (ids) => {
    const objects = get().objects;
    const selected = ids.filter((id) => !isObjectLocked(objects, id));
    const sections = selected.flatMap((id) => {
      const object = findObject(objects, id);
      return object ? [sectionOfObject(object)] : [];
    });
    const section = sections[0] as CardSection | undefined;
    set({
      multiSelectedIds: selected,
      selectedObjectId: null,
      activeSection:
        section && sections.every((value) => value === section)
          ? section
          : get().activeSection,
    });
  },

  setTransforming: (v) => set({ isTransforming: v }),

  toggleFlip: (axis, ids) => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const { objects } = get();
    const targets = ids
      .map((id) => findObject(objects, id))
      .filter(
        (o): o is SerializedObject =>
          o != null && !isObjectLocked(objects, o.id),
      );
    if (targets.length === 0) return;
    get().pushHistory();
    const flipKey = axis === "x" ? "flipX" : "flipY";
    set((s) => {
      let next = s.objects;
      for (const target of targets) {
        next = mapObjects(next, target.id, (o) => ({
          ...o,
          props: {
            ...o.props,
            [flipKey]: o.props[flipKey] !== true,
          } satisfies ObjectProps,
        }));
      }
      return { objects: next };
    });
  },

  setLocked: (ids, newLocked) => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const { objects } = get();
    const targets = ids
      .map((id) => findObject(objects, id))
      .filter(
        (o): o is SerializedObject =>
          o != null && !isAncestorLocked(objects, o.id),
      );
    if (targets.length === 0) return;
    const changeable = targets.filter(
      (o) => (o.props.locked === true) !== newLocked,
    );
    if (changeable.length === 0) return;
    get().pushHistory();
    set((s) => {
      let next = s.objects;
      for (const target of changeable) {
        next = mapObjects(next, target.id, (o) => ({
          ...o,
          props: { ...o.props, locked: newLocked } satisfies ObjectProps,
        }));
      }
      const editingLocked =
        s.editingGroupId && isObjectLocked(next, s.editingGroupId);
      return editingLocked
        ? {
            objects: next,
            editingGroupId: null,
            selectedObjectId: null,
            multiSelectedIds: [],
          }
        : {
            objects: next,
            multiSelectedIds: s.multiSelectedIds.filter(
              (id) => !isObjectLocked(next, id),
            ),
          };
    });
    const cropId =
      useEditorCanvasRuntimeStore.getState().cropSession?.objectId ?? null;
    if (cropId && isObjectLocked(get().objects, cropId))
      useEditorCanvasRuntimeStore.getState().cancelCropSession();
  },

  toggleLock: (ids) => {
    const { objects } = get();
    const targets = ids
      .map((id) => findObject(objects, id))
      .filter((object) => object && !isAncestorLocked(objects, object.id));
    get().setLocked(
      ids,
      targets.some((object) => !object?.props.locked),
    );
  },

  undo: () => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const { history } = get();
    if (history.past.length === 0) return;
    useEditorCanvasRuntimeStore.getState().cancelCropSession();
    const prev = history.past[history.past.length - 1];
    const newPast = history.past.slice(0, -1);
    const current = snapshot(get);
    set({
      ...canvasDocumentState({
        activeSection: get().activeSection,
        ...prev,
      }),
      history: {
        future: [current, ...history.future],
        past: newPast,
      },
    });
    useNavbarStyleStore.getState().loadNavbarStyle(prev.navbarStyle);
  },

  ungroupSelected: () => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const { objects, selectedObjectId } = get();
    const obj = objects.find((o) => o.id === selectedObjectId);
    if (
      !obj ||
      obj.props.type !== OBJECT_TYPES.group ||
      isObjectLocked(get().objects, obj.id)
    ) {
      return;
    }
    let members = obj.props.children;
    const bounds = childrenBbox(members);
    if (
      (obj.props.angle ?? 0) !== 0 ||
      (obj.props.scaleX ?? 1) !== 1 ||
      (obj.props.scaleY ?? 1) !== 1 ||
      obj.props.left !== bounds.left ||
      obj.props.top !== bounds.top
    ) {
      const rendered = createFabricObject(obj);
      if (!(rendered instanceof fabric.Group)) return;
      const baked = bakeGroupChildren(rendered, CARD_SECTIONS.front, members);
      rendered.dispose();
      if (!baked) return;
      members = baked;
    }
    get().pushHistory();
    const idx = objects.indexOf(obj);
    const opacity = obj.props.opacity ?? 1;
    const shadow = obj.props.shadow;
    const children = members.map((child) => {
      const inheritsShadow =
        child.props.shadow === undefined && shadow !== undefined;
      if (opacity === 1 && !inheritsShadow) return child;
      return {
        ...child,
        props: {
          ...child.props,
          ...(opacity !== 1
            ? { opacity: (child.props.opacity ?? 1) * opacity }
            : {}),
          ...(inheritsShadow ? { shadow } : {}),
        },
      };
    });
    set({
      multiSelectedIds: children.map((c) => c.id),
      objects: [
        ...objects.slice(0, idx),
        ...children,
        ...objects.slice(idx + 1),
      ],
      selectedObjectId: null,
    });
  },

  updateObject: (id, updates) => get().updateObjects([{ id, updates }]),

  updateObjects: (updates) => {
    if (useEditorCanvasRuntimeStore.getState().readOnly) return;
    const objects = get().objects;
    let next = objects;
    for (const update of updates) {
      const object = findObject(next, update.id);
      if (!object || isObjectLocked(next, update.id)) continue;
      const candidate: Record<string, unknown> = {
        ...object.props,
        ...update.updates,
      };
      if (
        !isObjectProps(candidate) ||
        Object.values(update.updates).some(
          (value) => typeof value === "number" && !Number.isFinite(value),
        ) ||
        propsEqual(object.props, candidate)
      )
        continue;
      next = mapObjects(
        next,
        update.id,
        (obj) => ({ ...obj, props: candidate }),
        { recomputeGroupBounds: affectsGroupFrame(update.updates) },
      );
    }
    if (next !== objects) set({ objects: next });
  },
}));

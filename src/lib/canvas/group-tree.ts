import { childrenBbox } from "./group-geometry";
import { OBJECT_TYPES } from "./canvas.zod";
import type { GroupObjectProps, ShadowProps } from "./object-types";
import type { SerializedObject } from "./canvas.zod";

export function findObject(
  objects: readonly SerializedObject[],
  id: string,
): SerializedObject | null {
  for (const obj of objects) {
    if (obj.id === id) return obj;
    if (obj.props.type === OBJECT_TYPES.group) {
      const found = findObject(obj.props.children, id);
      if (found) return found;
    }
  }
  return null;
}

export function isObjectLocked(
  objects: readonly SerializedObject[],
  id: string,
  includeSelf = true,
): boolean {
  for (const obj of objects) {
    if (obj.id === id) return includeSelf && obj.props.locked === true;
    if (
      obj.props.type === OBJECT_TYPES.group &&
      findObject(obj.props.children, id)
    ) {
      return (
        obj.props.locked === true ||
        isObjectLocked(obj.props.children, id, includeSelf)
      );
    }
  }
  return false;
}

export function isAncestorLocked(
  objects: readonly SerializedObject[],
  id: string,
): boolean {
  return isObjectLocked(objects, id, false);
}

export function inheritedOpacityOf(
  objects: SerializedObject[],
  id: SerializedObject["id"],
): number {
  for (const object of objects) {
    if (object.id === id) return 1;
    if (
      object.props.type === OBJECT_TYPES.group &&
      findObject(object.props.children, id)
    )
      return (
        (object.props.opacity ?? 1) *
        inheritedOpacityOf(object.props.children, id)
      );
  }
  return 1;
}

export function editingGroupOf(
  objects: SerializedObject[],
  editingGroupId: string | null,
): SerializedObject | null {
  if (!editingGroupId) return null;
  const obj = findObject(objects, editingGroupId);
  return obj?.props.type === OBJECT_TYPES.group ? obj : null;
}

function groupShadowOf(
  objects: SerializedObject[],
  groupId: SerializedObject["id"],
): ShadowProps | undefined {
  for (const object of objects) {
    if (object.id === groupId) return object.props.shadow;
    if (
      object.props.type === OBJECT_TYPES.group &&
      findObject(object.props.children, groupId)
    )
      return (
        groupShadowOf(object.props.children, groupId) ?? object.props.shadow
      );
  }
  return undefined;
}

export function effectiveShadowOf(
  objects: SerializedObject[],
  editingGroupId: string | null,
  childId: string,
  ownShadow: ShadowProps | undefined,
): ShadowProps | undefined {
  if (ownShadow) return ownShadow;
  const group = editingGroupOf(objects, editingGroupId);
  if (!group) return undefined;
  const children =
    group.props.type === OBJECT_TYPES.group ? group.props.children : [];
  if (!children.some((c) => c.id === childId)) return undefined;
  return groupShadowOf(objects, group.id);
}

export function collectSelectedTextObjects(
  objects: SerializedObject[],
  selectedIds: string[],
): SerializedObject[] {
  const selected = new Set(selectedIds);
  const collected: SerializedObject[] = [];
  const collectedIds = new Set<string>();

  const collectTextDescendants = (obj: SerializedObject) => {
    if (obj.props.locked) return;
    if (obj.props.type === OBJECT_TYPES.text) {
      if (!collectedIds.has(obj.id)) {
        collectedIds.add(obj.id);
        collected.push(obj);
      }
      return;
    }
    if (obj.props.type === OBJECT_TYPES.group) {
      for (const child of obj.props.children) collectTextDescendants(child);
    }
  };

  const visit = (obj: SerializedObject) => {
    if (obj.props.locked) return;
    if (selected.has(obj.id)) {
      collectTextDescendants(obj);
      return;
    }
    if (obj.props.type === OBJECT_TYPES.group) {
      for (const child of obj.props.children) visit(child);
    }
  };

  for (const obj of objects) visit(obj);
  return collected;
}

export function selectionIds(state: {
  multiSelectedIds: string[];
  selectedObjectId: string | null;
}): string[] {
  return state.multiSelectedIds.length > 0
    ? state.multiSelectedIds
    : state.selectedObjectId
      ? [state.selectedObjectId]
      : [];
}

export function groupPropsOf(
  props: SerializedObject["props"],
): GroupObjectProps {
  return props.type === OBJECT_TYPES.group
    ? props
    : ({
        ...props,
        children: [],
        type: OBJECT_TYPES.group,
      } satisfies GroupObjectProps);
}

export function withGroupBbox<
  T extends SerializedObject & { props: GroupObjectProps },
>(obj: T): T {
  const b = childrenBbox(obj.props.children);
  return {
    ...obj,
    props: {
      ...obj.props,
      height: b.height,
      left: b.left,
      top: b.top,
      width: b.width,
    },
  };
}

export function mapObjects(
  objects: SerializedObject[],
  id: string,
  fn: (obj: SerializedObject) => SerializedObject,
  { recomputeGroupBounds = true }: { recomputeGroupBounds?: boolean } = {},
): SerializedObject[] {
  const state = { changed: false };
  const mapped = objects.map((obj) => {
    if (obj.id === id) {
      state.changed = true;
      return fn(obj);
    }
    if (obj.props.type === OBJECT_TYPES.group) {
      const children = mapObjects(obj.props.children, id, fn, {
        recomputeGroupBounds,
      });
      if (children === obj.props.children) return obj;
      state.changed = true;
      const next = { ...obj, props: { ...obj.props, children } };
      return recomputeGroupBounds ? withGroupBbox(next) : next;
    }
    return obj;
  });
  return state.changed ? mapped : objects;
}

export function removeObjectById(
  objects: SerializedObject[],
  id: string,
): SerializedObject[] {
  const state = { changed: false };
  const filtered = objects.filter((obj) => {
    if (obj.id === id) {
      state.changed = true;
      return false;
    }
    return true;
  });
  const mapped = filtered.map((obj) => {
    if (obj.props.type === OBJECT_TYPES.group) {
      const children = removeObjectById(obj.props.children, id);
      if (children === obj.props.children) return obj;
      state.changed = true;
      return withGroupBbox({ ...obj, props: { ...obj.props, children } });
    }
    return obj;
  });
  return state.changed ? mapped : objects;
}

type ResolveResult =
  | { kind: "top"; obj: SerializedObject }
  | { kind: "nested"; groupId: string; obj: SerializedObject };

export function resolveObject(
  objects: SerializedObject[],
  editingGroupId: string | null,
  id: string,
): ResolveResult | null {
  if (editingGroupId) {
    const group = findObject(objects, editingGroupId);
    if (group && group.props.type === OBJECT_TYPES.group) {
      const child = group.props.children.find((c) => c.id === id);
      if (child) return { groupId: editingGroupId, kind: "nested", obj: child };
    }
  }
  const top = objects.find((o) => o.id === id);
  if (top) return { kind: "top", obj: top };
  return null;
}

export function flattenEditingGroup(
  storeObjects: SerializedObject[],
  editingGroupId: string | null,
): SerializedObject[] {
  if (!editingGroupId) return storeObjects;
  const out: SerializedObject[] = [];
  for (const obj of storeObjects) {
    if (obj.props.type === OBJECT_TYPES.group) {
      if (obj.id === editingGroupId) {
        out.push(...obj.props.children);
      } else if (findObject(obj.props.children, editingGroupId)) {
        out.push(...flattenEditingGroup(obj.props.children, editingGroupId));
      } else {
        out.push(obj);
      }
    } else {
      out.push(obj);
    }
  }
  return out;
}

export type ZOrderMove = "forward" | "backward" | "front" | "back";

export function moveChildInEditingGroup(
  objects: SerializedObject[],
  editingGroupId: string | null,
  id: string,
  move: ZOrderMove,
): SerializedObject[] | null {
  if (!editingGroupId) return null;
  const group = findObject(objects, editingGroupId);
  if (!group || group.props.type !== OBJECT_TYPES.group) return null;
  const children = group.props.children;
  const idx = children.findIndex((c) => c.id === id);
  if (idx < 0) return null;
  if (move === "forward" && idx >= children.length - 1) return null;
  if (move === "backward" && idx <= 0) return null;
  const reordered = [...children];
  const [obj] = reordered.splice(idx, 1);
  switch (move) {
    case "front":
      reordered.push(obj);
      break;
    case "back":
      reordered.unshift(obj);
      break;
    case "forward":
      reordered.splice(idx + 1, 0, obj);
      break;
    case "backward":
      reordered.splice(idx - 1, 0, obj);
      break;
  }
  return mapObjects(objects, editingGroupId, (g) => {
    const baseProps = groupPropsOf(g.props);
    return withGroupBbox({
      ...g,
      props: { ...baseProps, children: reordered },
    });
  });
}

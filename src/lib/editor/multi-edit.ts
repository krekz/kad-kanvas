import { isObjectLocked, resolveObject } from "../canvas/group-tree";
import { OBJECT_TYPES } from "../canvas/canvas.zod";
import type { ObjectProps, SerializedObject } from "../canvas/canvas.zod";
import { isSvgElementSource } from "../canvas/canvas.zod";

export type ObjectAlignment =
  "left" | "center" | "right" | "top" | "middle" | "bottom";

export type DistributeAxis = "horizontal" | "vertical";

type MultiEditCapabilities = {
  fill: boolean;
  radius: boolean;
  stroke: boolean;
  typography: boolean;
};

export interface MultiEditSelection {
  capabilities: MultiEditCapabilities;
  leaves: SerializedObject[];
  lockedCount: number;
  selectedUnits: SerializedObject[];
  units: SerializedObject[];
}

const DEFAULT_CORNER_RADIUS_MAX = 200;

function containingGroup(
  objects: SerializedObject[],
  id: string,
): SerializedObject | null {
  for (const obj of objects) {
    if (
      obj.props.type === OBJECT_TYPES.group &&
      obj.props.children.some((child) => child.id === id)
    ) {
      return obj;
    }
  }
  return null;
}

function supportsFill(props: ObjectProps): boolean {
  if (
    props.type === "text" ||
    props.type === "rect" ||
    props.type === "circle" ||
    props.type === "triangle" ||
    props.type === "ellipse"
  )
    return true;
  return props.type === "element" && isSvgElementSource(props.src);
}

function supportsStroke(props: ObjectProps): boolean {
  return (
    props.type === "image" ||
    props.type === "line" ||
    props.type === "circle" ||
    props.type === "ellipse" ||
    props.type === "rect" ||
    props.type === "triangle"
  );
}

function supportsRadius(props: ObjectProps): boolean {
  return props.type === "rect" || props.type === "image";
}

export function maxCornerRadius(props: ObjectProps): number {
  if (props.type === "rect")
    return Math.floor(Math.min(props.width ?? 200, props.height ?? 100) / 2);
  if (props.type === "image") {
    const shortest = Math.min(
      props.width ?? props.naturalWidth ?? 0,
      props.height ?? props.naturalHeight ?? 0,
    );
    return shortest > 0 ? Math.floor(shortest / 2) : DEFAULT_CORNER_RADIUS_MAX;
  }
  return 0;
}

function collectStylingLeaves(
  objects: SerializedObject[],
  object: SerializedObject,
): SerializedObject[] {
  if (object.props.type !== OBJECT_TYPES.group) return [object];
  const leaves: SerializedObject[] = [];
  for (const child of object.props.children) {
    if (isObjectLocked(objects, child.id)) continue;
    leaves.push(...collectStylingLeaves(objects, child));
  }
  return leaves;
}

export function selectMultiEditSelection(
  objects: SerializedObject[],
  editingGroupId: string | null,
  multiSelectedIds: string[],
): MultiEditSelection {
  const units: SerializedObject[] = [];
  const selectedUnits: SerializedObject[] = [];
  const seen = new Set<string>();
  let lockedCount = 0;
  for (const id of multiSelectedIds) {
    const obj =
      resolveObject(objects, editingGroupId, id)?.obj ??
      containingGroup(objects, id);
    if (!obj || seen.has(obj.id)) continue;
    seen.add(obj.id);
    selectedUnits.push(obj);
    if (isObjectLocked(objects, obj.id)) {
      lockedCount += 1;
      continue;
    }
    units.push(obj);
  }
  const leaves = units.flatMap((unit) => collectStylingLeaves(objects, unit));
  const allLeavesSupport = (supports: (props: ObjectProps) => boolean) =>
    leaves.length > 0 && leaves.every((leaf) => supports(leaf.props));
  return {
    capabilities: {
      fill: allLeavesSupport(supportsFill),
      radius: allLeavesSupport(supportsRadius),
      stroke: allLeavesSupport(supportsStroke),
      typography: allLeavesSupport((props) => props.type === OBJECT_TYPES.text),
    },
    leaves,
    lockedCount,
    selectedUnits,
    units,
  };
}

function countLeafObjects(object: SerializedObject): number {
  if (object.props.type !== OBJECT_TYPES.group) return 1;
  return object.props.children.reduce(
    (total, child) => total + countLeafObjects(child),
    0,
  );
}

export function countLockedLeaves(
  objects: SerializedObject[],
  group: SerializedObject,
): number {
  if (group.props.type !== OBJECT_TYPES.group) return 0;
  let locked = 0;
  const visit = (child: SerializedObject) => {
    if (isObjectLocked(objects, child.id)) {
      locked += countLeafObjects(child);
      return;
    }
    if (child.props.type === OBJECT_TYPES.group) {
      for (const nested of child.props.children) visit(nested);
    }
  };
  for (const child of group.props.children) visit(child);
  return locked;
}

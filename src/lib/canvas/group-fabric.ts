import * as fabric from "fabric";
import { type Box, bboxFromBoxes } from "./group-geometry";
import type { GroupObjectProps } from "./object-types";
import { toCanvasLocal } from "../editor/card-sections";
import type { CardSection } from "../editor/editor-canvas-schema";
import type { ObjectProps, SerializedObject } from "./canvas.zod";

type CreateGroupChild = (child: SerializedObject) => fabric.FabricObject | null;

function computeChildrenBbox(children: fabric.FabricObject[]): Box {
  return bboxFromBoxes(
    children.map((child) => {
      child.setCoords();
      const br = child.getBoundingRect();
      return { height: br.height, left: br.left, top: br.top, width: br.width };
    }),
  );
}

function buildGroupFromChildren(
  children: fabric.FabricObject[],
  position?: { left?: number; top?: number },
) {
  const bbox = computeChildrenBbox(children);
  return new fabric.Group(children, {
    angle: 0,
    interactive: false,
    left: position?.left ?? bbox.left,
    originX: "left",
    originY: "top",
    scaleX: 1,
    scaleY: 1,
    subTargetCheck: true,
    top: position?.top ?? bbox.top,
  });
}

export function rebuildGroupInPlace(
  g: fabric.Group,
  childrenProps: SerializedObject[],
  createChild: CreateGroupChild,
  section: CardSection,
  frame?: GroupObjectProps,
): Box | null {
  const fresh: fabric.FabricObject[] = [];
  try {
    for (const child of childrenProps) {
      const fo = createChild(child);
      if (!fo) return null;
      fo.set({ top: toCanvasLocal(fo.top, section) });
      fresh.push(fo);
    }
  } catch {
    return null;
  }
  g.set({ angle: 0, scaleX: 1, scaleY: 1 });
  g.removeAll();
  if (frame?.preserveBounds && fresh.length) {
    g.layoutManager = new fabric.LayoutManager(new fabric.FixedLayout());
    g.set({
      left: frame.left,
      top: toCanvasLocal(frame.top, section),
      width: frame.width ?? g.width,
      height: frame.height ?? g.height,
    });
    g.add(...fresh);
    g.setCoords();
    return { left: g.left, top: g.top, width: g.width, height: g.height };
  }
  if (fresh.length === 0) {
    g.set({ left: 0, originX: "left", originY: "top", top: 0 });
    g.setCoords();
    return { height: 0, left: 0, top: 0, width: 0 };
  }
  for (const fo of fresh) g.add(fo);
  const bbox = computeChildrenBbox(fresh);
  const delta = { x: bbox.left - g.left, y: bbox.top - g.top };
  for (const fo of g.getObjects()) {
    fo.set({ left: fo.left - delta.x, top: fo.top - delta.y });
  }
  g.set({ left: bbox.left, originX: "left", originY: "top", top: bbox.top });
  g.setCoords();
  return bbox;
}

export function createGroupFromProps(
  props: GroupObjectProps,
  createChild: CreateGroupChild,
): fabric.Group {
  const children = props.children
    .map((child) => createChild(child))
    .filter((c): c is fabric.FabricObject => c !== null);
  const frame = props.preserveBounds
    ? computeChildrenBbox(children)
    : undefined;
  const group = props.preserveBounds
    ? new fabric.Group([], {
        left: props.left,
        top: props.top,
        width: props.width ?? frame?.width ?? 0,
        height: props.height ?? frame?.height ?? 0,
        originX: "left",
        originY: "top",
        interactive: false,
        subTargetCheck: true,
        layoutManager: new fabric.LayoutManager(new fabric.FixedLayout()),
      })
    : buildGroupFromChildren(children, props);
  if (props.preserveBounds) group.add(...children);
  group.set({
    opacity: props.opacity,
    angle: props.angle,
    scaleX: props.scaleX,
    scaleY: props.scaleY,
  });
  group.setCoords();
  return group;
}

function isObjectProps(value: unknown): value is ObjectProps {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "type" in value &&
    typeof value.type === "string"
  );
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    return a.every((item, index) => deepEqual(item, b[index]));
  }
  if (
    typeof a === "object" &&
    a !== null &&
    !Array.isArray(a) &&
    typeof b === "object" &&
    b !== null &&
    !Array.isArray(b)
  ) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys) {
      const hasA = Object.hasOwn(a, key);
      const hasB = Object.hasOwn(b, key);
      if (hasA && hasB) {
        if (!deepEqual(Reflect.get(a, key), Reflect.get(b, key))) return false;
      } else if (
        hasA
          ? Reflect.get(a, key) !== undefined
          : Reflect.get(b, key) !== undefined
      )
        return false;
    }
    return true;
  }
  return false;
}

export function propsEqual(a: ObjectProps, b: ObjectProps): boolean {
  return deepEqual(a, b);
}

export function updateGroupFromProps(
  g: fabric.Group,
  props: GroupObjectProps,
  createChild: CreateGroupChild,
  section: CardSection,
): boolean {
  const live = g.getObjects();
  const expectedIds = props.children.map((child) => child.id);
  if (
    live.length !== expectedIds.length ||
    live.some((child, index) => {
      const next = props.children[index];
      const raw: unknown = child.get("data-props");
      if (!isObjectProps(raw)) return true;
      return child.get("data-id") !== next.id || !propsEqual(raw, next.props);
    })
  ) {
    return (
      rebuildGroupInPlace(g, props.children, createChild, section, props) !==
      null
    );
  }
  return true;
}

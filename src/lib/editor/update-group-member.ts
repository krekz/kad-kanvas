import * as fabric from "fabric";
import { getFabricId, isObjectProps } from "@/lib/canvas/canvas-hook-helpers";
import { getFabricCanvas } from "@/lib/canvas/gallery-crop";
import {
  groupChildBounds,
  groupChildPatch,
} from "@/lib/canvas/group-child-transform";
import {
  findObject,
  isObjectLocked,
  mapObjects,
} from "@/lib/canvas/group-tree";
import { fabricUpdate } from "@/lib/canvas/shape-registry";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { ObjectProps } from "@/lib/canvas/canvas.zod";

export function updateActiveGroupMember(
  id: string,
  updates: Partial<ObjectProps>,
): boolean {
  const canvas = getFabricCanvas();
  const active = canvas?.getActiveObject();
  const parent = active?.group;
  if (
    !active ||
    getFabricId(active) !== id ||
    !parent ||
    parent instanceof fabric.ActiveSelection ||
    parent.group
  )
    return false;
  const state = useEditorCanvasStore.getState();
  const groupId = getFabricId(parent);
  const group = findObject(state.objects, groupId);
  const selected = findObject(state.objects, id);
  if (
    group?.props.type !== "group" ||
    !selected ||
    isObjectLocked(state.objects, id)
  )
    return true;
  const candidate = { ...selected.props, ...updates };
  if (!isObjectProps(candidate)) return true;
  const before = groupChildBounds(parent);
  if (candidate.type !== "group")
    fabricUpdate[candidate.type](active, candidate);
  active.setCoords();
  const after = groupChildBounds(parent);
  const children = mapObjects(group.props.children, id, (object) => ({
    ...object,
    props: candidate,
  }));
  state.updateObject(
    groupId,
    groupChildPatch(parent, group.props, children, before, after),
  );
  return true;
}

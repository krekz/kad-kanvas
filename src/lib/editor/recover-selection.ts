import * as fabric from "fabric";
import { getFabricId, isObjectProps } from "@/lib/canvas/canvas-hook-helpers";
import {
  groupChildBounds,
  groupChildPatch,
} from "@/lib/canvas/group-child-transform";
import {
  findObject,
  isObjectLocked,
  mapObjects,
} from "@/lib/canvas/group-tree";
import { isValidCanvasData } from "@/lib/editor/canvas-validation";
import { sectionOfObject } from "@/lib/editor/card-sections";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "@/lib/canvas/layout";
import { CARD_SECTIONS } from "./editor-canvas-schema";

function translate(
  object: SerializedObject,
  x: number,
  y: number,
): SerializedObject {
  const props = object.props;
  if (props.type === "group")
    return {
      ...object,
      props: {
        ...props,
        left: props.left + x,
        top: props.top + y,
        children: props.children.map((child) => translate(child, x, y)),
      },
    };
  return {
    ...object,
    props: { ...props, left: props.left + x, top: props.top + y },
  };
}

function applyRecovery(
  state: ReturnType<typeof useEditorCanvasStore.getState>,
  updates: Parameters<typeof state.updateObjects>[0],
): boolean {
  let objects = state.objects;
  for (const update of updates) {
    objects = mapObjects(objects, update.id, (object) => {
      const props = { ...object.props, ...update.updates };
      return isObjectProps(props) ? { ...object, props } : object;
    });
  }
  if (
    !isValidCanvasData(
      { backgroundImage: state.backgroundImage, objects },
      "render",
    ).success
  )
    return false;
  state.runHistoryAction(() => state.updateObjects(updates));
  return useEditorCanvasStore.getState().objects !== state.objects;
}

export function recoverSelection(
  ids: string[],
  bounds: { left: number; top: number; width: number; height: number },
  sceneHeight: number,
  canvas?: fabric.Canvas | null,
) {
  const state = useEditorCanvasStore.getState();
  const selected = ids.map((id) => findObject(state.objects, id));
  if (
    selected.length === 0 ||
    selected.some(
      (object) => !object || isObjectLocked(state.objects, object.id),
    )
  )
    return null;
  const first = selected[0];
  if (!first) return null;
  const target = {
    x: CANVAS_WIDTH / 2,
    y:
      sectionOfObject(first) === CARD_SECTIONS.front
        ? FRONT_HEIGHT / 2
        : FRONT_HEIGHT + (sceneHeight - FRONT_HEIGHT) / 2,
  };
  const x = target.x - (bounds.left + bounds.width / 2);
  const y = target.y - (bounds.top + bounds.height / 2);
  const active = canvas?.getActiveObject();
  const groupCanvas = active?.group;
  if (
    ids.length === 1 &&
    active &&
    groupCanvas &&
    !(groupCanvas instanceof fabric.ActiveSelection) &&
    !groupCanvas.group
  ) {
    const groupId = getFabricId(groupCanvas);
    const group = findObject(state.objects, groupId);
    if (group?.props.type !== "group") return null;
    const groupProps = group.props;
    const selectedId = ids[0];
    if (!selectedId || !findObject(groupProps.children, selectedId))
      return null;
    const delta = new fabric.Point(x, y).transform(
      fabric.util.invertTransform(groupCanvas.calcTransformMatrix()),
      true,
    );
    const before = groupChildBounds(groupCanvas);
    const after = groupChildBounds(groupCanvas, {
      object: active,
      x: delta.x,
      y: delta.y,
    });
    const children = mapObjects(groupProps.children, selectedId, (object) =>
      translate(object, delta.x, delta.y),
    );
    return applyRecovery(state, [
      {
        id: groupId,
        updates: groupChildPatch(
          groupCanvas,
          groupProps,
          children,
          before,
          after,
        ),
      },
    ])
      ? target
      : null;
  }
  const updates = selected.flatMap((object) =>
    object ? [{ id: object.id, updates: translate(object, x, y).props }] : [],
  );
  return applyRecovery(state, updates) ? target : null;
}

import {
  editingGroupOf,
  effectiveShadowOf,
  findObject,
} from "@/lib/canvas/group-tree";
import { OBJECT_TYPES } from "@/lib/canvas/canvas.zod";
import { sectionOfObject } from "@/lib/editor/card-sections";
import { CARD_SECTIONS } from "@/lib/editor/editor-canvas-schema";
import {
  countLockedLeaves,
  selectMultiEditSelection,
} from "@/lib/editor/multi-edit";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";
import { computeContentHeight, FRONT_HEIGHT } from "@/lib/canvas/layout";

export function propertySelection({
  editingGroupId,
  objects,
  selectedObjectId,
  multiSelectedIds,
}: {
  editingGroupId: string | null;
  objects: SerializedObject[];
  selectedObjectId: string | null;
  multiSelectedIds: string[];
}) {
  const selectedObj = selectedObjectId
    ? (findObject(objects, selectedObjectId) ?? undefined)
    : undefined;
  const selectedGroupId =
    selectedObj?.props.type === OBJECT_TYPES.group ? selectedObj.id : null;
  const editingGroup = editingGroupOf(objects, editingGroupId);
  const groupSelection = selectedGroupId
    ? selectMultiEditSelection(objects, null, [selectedGroupId])
    : null;
  const groupLeaves = groupSelection?.leaves ?? [];
  const groupLeaf = groupLeaves.length === 1 ? groupLeaves[0] : undefined;
  const groupLockedContents =
    selectedObj?.props.type === OBJECT_TYPES.group
      ? countLockedLeaves(objects, selectedObj)
      : 0;
  const isMulti = multiSelectedIds.length >= 2;
  const multiSelection = selectMultiEditSelection(
    objects,
    editingGroupId,
    multiSelectedIds,
  );
  const heightCapFor = (object: SerializedObject) =>
    sectionOfObject(object) === CARD_SECTIONS.content
      ? computeContentHeight(objects)
      : FRONT_HEIGHT;
  const sizeCapHeight = selectedObj ? heightCapFor(selectedObj) : FRONT_HEIGHT;
  const leafCapHeight = groupLeaf ? heightCapFor(groupLeaf) : FRONT_HEIGHT;
  const isGroupSelection = selectedGroupId !== null;
  const shadowShow =
    !isGroupSelection &&
    ((editingGroup !== null && editingGroup.props.locked !== true) ||
      (selectedObj !== undefined && selectedObj.props.locked !== true));
  const shadowIsGroup =
    editingGroup !== null &&
    editingGroup.props.locked !== true &&
    selectedObj === undefined;
  const shadowValue = shadowIsGroup
    ? editingGroup.props.shadow
    : selectedObj
      ? effectiveShadowOf(
          objects,
          editingGroupId,
          selectedObj.id,
          selectedObj.props.shadow,
        )
      : undefined;
  const shadowCaption =
    editingGroup !== null &&
    editingGroup.props.locked !== true &&
    selectedObj !== undefined &&
    selectedObj.props.shadow === undefined
      ? "Starts from this group's shadow - tweaks become this element's own"
      : undefined;
  return {
    editingGroup,
    groupLeaf,
    groupLeaves,
    groupLockedContents,
    groupSelection,
    isGroupSelection,
    isMulti,
    leafCapHeight,
    multiSelection,
    selectedGroupId,
    selectedObj,
    shadowCaption,
    shadowIsGroup,
    shadowShow,
    shadowValue,
    sizeCapHeight,
  };
}

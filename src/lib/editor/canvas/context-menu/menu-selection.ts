import {
  findObject,
  isAncestorLocked,
  type ZOrderMove,
} from "@/lib/canvas/group-tree";
import { selectMultiEditSelection } from "@/lib/editor/multi-edit";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";

export function contextMenuSelection(
  objects: SerializedObject[],
  editingGroupId: string | null,
  multiSelectedIds: string[],
  targetId: string,
) {
  const targetSelection = selectMultiEditSelection(objects, editingGroupId, [
    targetId,
  ]);
  const target = targetSelection.selectedUnits[0];
  const multi = selectMultiEditSelection(
    objects,
    editingGroupId,
    multiSelectedIds,
  );
  const selection = multi.selectedUnits.some((unit) => unit.id === target.id)
    ? multi
    : targetSelection;
  const { selectedUnits, units, lockedCount } = selection;
  const activeIds = selectedUnits.map((unit) => unit.id);
  const editableIds = units.map((unit) => unit.id);
  const lockable = selectedUnits.filter(
    (unit) => !isAncestorLocked(objects, unit.id),
  );
  const lockIds = lockable
    .filter((unit) => !unit.props.locked)
    .map((unit) => unit.id);
  const unlockIds = lockable
    .filter((unit) => unit.props.locked)
    .map((unit) => unit.id);
  const typeTargets = units.length > 0 ? units : selectedUnits;
  return {
    target,
    activeIds,
    editableIds,
    editableUnits: units,
    lockedCount,
    lockIds,
    unlockIds,
    inheritedLockedCount: selectedUnits.length - lockable.length,
    isText:
      typeTargets.length > 0 &&
      typeTargets.every((unit) => unit.props.type === "text"),
    single: selectedUnits.length === 1 ? selectedUnits[0] : undefined,
    canGroup: !editingGroupId && selectedUnits.length >= 2,
    groupReason:
      lockedCount > 0 ? "Unlock all selected objects first" : undefined,
    editReason:
      units.length === 0 ? "All selected objects are locked" : undefined,
  };
}

export function selectionLayerMoves(
  objects: SerializedObject[],
  editingGroupId: string | null,
  ids: string[],
  direction: ZOrderMove,
): string[] {
  const group = editingGroupId ? findObject(objects, editingGroupId) : null;
  const order = (
    group?.props.type === "group" ? group.props.children : objects
  ).map((object) => object.id);
  const selected = new Set(ids);
  const targets = order.filter((id) => selected.has(id));
  if (direction === "front" || direction === "back") {
    const rest = order.filter((id) => !selected.has(id));
    const next =
      direction === "front" ? [...rest, ...targets] : [...targets, ...rest];
    if (next.every((id, index) => id === order[index])) return [];
    return direction === "front" ? targets : targets.reverse();
  }
  const moves: string[] = [];
  const forward = direction === "forward";
  for (
    let index = forward ? order.length - 2 : 1;
    forward ? index >= 0 : index < order.length;
    index += forward ? -1 : 1
  ) {
    const neighbor = index + (forward ? 1 : -1);
    if (!selected.has(order[index]) || selected.has(order[neighbor])) continue;
    moves.push(order[index]);
    [order[index], order[neighbor]] = [order[neighbor], order[index]];
  }
  return moves;
}

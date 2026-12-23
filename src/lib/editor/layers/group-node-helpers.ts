import { OBJECT_TYPES } from "@/lib/canvas/canvas.zod";
import type { GroupObjectProps } from "@/lib/canvas/object-types";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";

export function isGroupObject(
  obj: SerializedObject,
): obj is SerializedObject & { props: GroupObjectProps } {
  return obj.props.type === OBJECT_TYPES.group;
}

import { OBJECT_TYPES } from "../canvas/canvas.zod";
import { uid } from "../canvas/uid";
import type { SerializedObject } from "../canvas/canvas.zod";

export function moveObject(
  obj: SerializedObject,
  dx: number,
  dy: number,
): SerializedObject {
  const props = obj.props;
  const shifted = { left: props.left + dx, top: props.top + dy };
  return props.type === OBJECT_TYPES.group
    ? {
        ...obj,
        props: {
          ...props,
          ...shifted,
          children: props.children.map((child) => moveObject(child, dx, dy)),
        },
      }
    : { ...obj, props: { ...props, ...shifted } };
}

export function duplicateObject(
  obj: SerializedObject,
  dx = 20,
  dy = 20,
): SerializedObject {
  const b = obj.props;
  const shifted = { left: b.left + dx, top: b.top + dy };
  if (b.type === OBJECT_TYPES.group) {
    return {
      ...obj,
      id: uid(),
      name: `${obj.name} copy`,
      props: {
        ...b,
        children: b.children.map((child) => duplicateObject(child, dx, dy)),
        ...shifted,
      },
    };
  }
  return {
    ...obj,
    id: uid(),
    name: `${obj.name} copy`,
    props: { ...b, ...shifted },
  };
}

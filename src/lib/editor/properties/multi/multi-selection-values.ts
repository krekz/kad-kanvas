import type { TextObjectProps } from "@/lib/canvas/object-types";
import { DEFAULT_BORDER_COLOR } from "@/lib/canvas/canvas.zod";
import type { ObjectProps, SerializedObject } from "@/lib/canvas/canvas.zod";

export function commonValue<T>(values: readonly T[]): {
  mixed: boolean;
  value: T;
} {
  const value = values[0];
  return {
    mixed: values.some((candidate) => !Object.is(candidate, value)),
    value,
  };
}

export function isTextObject(
  object: SerializedObject,
): object is SerializedObject & { props: TextObjectProps } {
  return object.props.type === "text";
}

export function isElementObject(
  object: SerializedObject,
): object is SerializedObject & {
  props: Extract<ObjectProps, { type: "element" }>;
} {
  return object.props.type === "element";
}

export function fillValue(object: SerializedObject): string | null {
  const props = object.props;
  if (props.type === "element") return props.fill ?? null;
  return "fill" in props ? props.fill : null;
}

export function strokeColor(object: SerializedObject): string {
  const props = object.props;
  if (props.type === "line") return props.stroke;
  return "stroke" in props
    ? (props.stroke ?? DEFAULT_BORDER_COLOR)
    : DEFAULT_BORDER_COLOR;
}

export function strokeWidth(object: SerializedObject): number {
  return "strokeWidth" in object.props ? (object.props.strokeWidth ?? 0) : 0;
}

export function radiusValue(object: SerializedObject): number {
  if (object.props.type === "rect") return object.props.rx ?? 0;
  if (object.props.type === "image") return object.props.borderRadius ?? 0;
  return 0;
}

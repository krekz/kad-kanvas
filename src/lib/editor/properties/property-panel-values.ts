import type { ImageObjectProps, ObjectProps } from "@/lib/canvas/canvas.zod";

type BorderableProps =
  | Extract<ImageObjectProps, { type: "image" }>
  | Extract<ObjectProps, { type: "circle" | "ellipse" | "rect" | "triangle" }>;

export function supportsBorder(props: ObjectProps): props is BorderableProps {
  return ["circle", "ellipse", "image", "rect", "triangle"].includes(
    props.type,
  );
}

export function opacityPercent(opacity: ObjectProps["opacity"]): number {
  return Number(((opacity ?? 1) * 100).toFixed(2));
}

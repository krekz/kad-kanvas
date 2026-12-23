import type { ObjectProps } from "./canvas.zod";

export type CircleObjectProps = Extract<ObjectProps, { type: "circle" }>;
export type ElementObjectProps = Extract<ObjectProps, { type: "element" }>;
export type EllipseObjectProps = Extract<ObjectProps, { type: "ellipse" }>;
export type GroupObjectProps = Extract<ObjectProps, { type: "group" }>;
export type ImageObjectProps = Extract<ObjectProps, { type: "image" }>;
export type LineObjectProps = Extract<ObjectProps, { type: "line" }>;
export type RectObjectProps = Extract<ObjectProps, { type: "rect" }>;
export type ShadowProps = NonNullable<ObjectProps["shadow"]>;
export type TextObjectProps = Extract<ObjectProps, { type: "text" }>;
export type TriangleObjectProps = Extract<ObjectProps, { type: "triangle" }>;

export const FONT_STYLES = { italic: "italic", normal: "normal" } as const;

export type TextAlignment = "center" | "left" | "right";

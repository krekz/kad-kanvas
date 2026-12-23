import * as fabric from "fabric";
import type {
  ImageProps as FabricImageProps,
  ObjectEvents as FabricObjectEvents,
  SerializedImageProps,
} from "fabric";

type FabricImageConcrete = fabric.FabricImage<
  Partial<FabricImageProps>,
  SerializedImageProps,
  FabricObjectEvents
>;
import { containsArabic } from "./fonts";
import {
  DEFAULT_BORDER_COLOR,
  type ImageObjectProps,
  type ObjectProps,
  type SerializedObject,
} from "./canvas.zod";
import { DrawingPolyline } from "./drawing-polyline";
import { imageResourceSource, watchImageResource } from "./image-resources";
import { OBJECT_TYPES, type ObjectType } from "./canvas.zod";
import type { ShadowProps } from "./object-types";
import { installRtlCaretMapping } from "./rtl-caret";
import { uid } from "./uid";
import { isSvgElementSource } from "./canvas.zod";

type PropsByType = {
  [Type in ObjectType]: Extract<ObjectProps, { type: Type }>;
};

export const INSERT_SHAPES: ObjectType[] = [
  OBJECT_TYPES.text,
  OBJECT_TYPES.rect,
  OBJECT_TYPES.circle,
  OBJECT_TYPES.triangle,
  OBJECT_TYPES.ellipse,
  OBJECT_TYPES.line,
];

export const defaults: {
  [K in ObjectType]: { label: string; name: string; props: PropsByType[K] };
} = {
  circle: {
    label: "Circle",
    name: "Circle",
    props: {
      angle: 0,
      fill: "#4fb8b2",
      left: 50,
      opacity: 1,
      radius: 50,
      top: 50,
      type: "circle",
    },
  },
  element: {
    label: "Element",
    name: "Element",
    props: {
      angle: 0,
      height: 200,
      left: 50,
      opacity: 1,
      src: "",
      top: 50,
      type: "element",
      width: 200,
    },
  },
  ellipse: {
    label: "Ellipse",
    name: "Ellipse",
    props: {
      angle: 0,
      fill: "#4fb8b2",
      height: 100,
      left: 50,
      opacity: 1,
      rx: 100,
      ry: 50,
      top: 50,
      type: "ellipse",
      width: 200,
    },
  },
  group: {
    label: "Group",
    name: "Group",
    props: {
      angle: 0,
      children: [],
      left: 0,
      opacity: 1,
      top: 0,
      type: "group",
    },
  },
  image: {
    label: "Image",
    name: "Image",
    props: {
      angle: 0,
      borderRadius: 0,
      height: 200,
      left: 50,
      opacity: 1,
      src: "",
      top: 50,
      type: "image",
      width: 200,
    },
  },
  line: {
    label: "Line",
    name: "Line",
    props: {
      angle: 0,
      left: 50,
      opacity: 1,
      stroke: "#173a40",
      strokeWidth: 2,
      top: 50,
      type: "line",
    },
  },
  rect: {
    label: "Rect",
    name: "Rectangle",
    props: {
      angle: 0,
      fill: "#4fb8b2",
      height: 100,
      left: 50,
      opacity: 1,
      top: 50,
      type: "rect",
      width: 200,
    },
  },
  stroke: {
    label: "Drawing",
    name: "Drawing",
    props: {
      left: 0,
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
      ],
      stroke: "#742f42",
      strokeWidth: 3,
      top: 0,
      type: "stroke",
    },
  },
  text: {
    label: "Text",
    name: "Text",
    props: {
      angle: 0,
      charSpacing: 0,
      fill: "#1a1a2e",
      fontFamily: "Playfair Display",
      fontSize: 24,
      fontStyle: "normal",
      fontWeight: "normal",
      left: 50,
      lineHeight: 1.4,
      opacity: 1,
      text: "New Text",
      textAlign: "center",
      top: 50,
      type: "text",
      underline: false,
      width: 1,
    },
  },
  triangle: {
    label: "Triangle",
    name: "Triangle",
    props: {
      angle: 0,
      fill: "#4fb8b2",
      height: 100,
      left: 50,
      opacity: 1,
      top: 50,
      type: "triangle",
      width: 200,
    },
  },
};

type LeafType = Exclude<ObjectType, "group">;

export function toFabricShadow(
  shadow?: ShadowProps | null,
): fabric.Shadow | null {
  if (!shadow) return null;
  return new fabric.Shadow({
    blur: shadow.blur,
    color: shadow.color,
    offsetX: shadow.offsetX,
    offsetY: shadow.offsetY,
  });
}

export function borderRadiusClipPath(
  radius: number | undefined,
  width: number | undefined,
  height: number | undefined,
): fabric.Rect | undefined {
  const r = Math.max(0, radius ?? 0);
  if (r <= 0 || !width || width <= 0 || !height || height <= 0)
    return undefined;
  return new fabric.Rect({
    height,
    originX: "center",
    originY: "center",
    rx: r,
    ry: r,
    width,
  });
}

type BorderedFabricProps =
  | ImageObjectProps
  | Extract<ObjectProps, { type: "circle" | "ellipse" | "rect" | "triangle" }>;

function borderOptions(props: BorderedFabricProps) {
  const defaultWidth = props.type === "image" ? 0 : 1;
  return {
    noScaleCache: !props.strokeWidth,
    stroke: props.strokeWidth ? (props.stroke ?? DEFAULT_BORDER_COLOR) : null,
    strokeUniform: Boolean(props.strokeWidth),
    strokeWidth: props.strokeWidth ?? defaultWidth,
  };
}

function isFabricImageConcrete(
  obj: fabric.FabricObject,
): obj is FabricImageConcrete {
  return obj instanceof fabric.FabricImage;
}

function applyElementColor(image: FabricImageConcrete, props: ObjectProps) {
  if (props.type !== "element") return;
  const fill = isSvgElementSource(props.src) ? props.fill : null;
  const existing = image.filters[0];
  if (fill) {
    if (
      existing instanceof fabric.filters.BlendColor &&
      existing.color === fill
    )
      return;
    image.filters = [
      new fabric.filters.BlendColor({ color: fill, mode: "tint", alpha: 1 }),
    ];
  } else {
    if (image.filters.length === 0) return;
    image.filters = [];
  }
  const element = image._originalElement;
  if (
    element instanceof HTMLImageElement &&
    element.complete &&
    element.naturalWidth > 0
  )
    image.applyFilters();
  image.set("dirty", true);
}

function createImageLike(
  props: ObjectProps,
  options?: { watchDecode?: boolean | undefined },
): fabric.FabricImage {
  if (props.type !== "image" && props.type !== "element")
    throw new Error("Invalid image props");
  const p = props;
  const imgEl = new Image();
  if (!("src" in p) || typeof p.src !== "string") {
    throw new Error("Image props require a src");
  }
  const isCropped =
    p.type === "image" &&
    "cropX" in p &&
    p.cropX !== undefined &&
    ((p.width !== undefined &&
      p.naturalWidth !== undefined &&
      p.width < p.naturalWidth) ||
      (p.height !== undefined &&
        p.naturalHeight !== undefined &&
        p.height < p.naturalHeight));
  const isSvg = p.type === "element" && isSvgElementSource(p.src);
  if (isCropped || isSvg) imgEl.crossOrigin = "anonymous";
  imgEl.src = p.src;
  const radius = "borderRadius" in p ? (p.borderRadius ?? 0) : 0;
  const imageOptions = {
    ...(p.naturalWidth ? { width: p.naturalWidth } : {}),
    ...(p.naturalHeight ? { height: p.naturalHeight } : {}),
    ...(p.angle !== undefined ? { angle: p.angle } : {}),
    left: p.left,
    ...(p.opacity !== undefined ? { opacity: p.opacity } : {}),
    originX: "left",
    originY: "top",
    scaleX:
      p.scaleX ??
      (p.naturalWidth ? (p.width ?? p.naturalWidth) / p.naturalWidth : 1),
    scaleY:
      p.scaleY ??
      (p.naturalHeight ? (p.height ?? p.naturalHeight) / p.naturalHeight : 1),
    top: p.top,
    ...(isCropped
      ? {
          ...borderOptions(p),
          ...(p.cropX !== undefined ? { cropX: p.cropX } : {}),
          ...(p.cropY !== undefined ? { cropY: p.cropY } : {}),
          ...(p.height !== undefined ? { height: p.height } : {}),
          ...(p.width !== undefined ? { width: p.width } : {}),
        }
      : {}),
  } satisfies NonNullable<ConstructorParameters<typeof fabric.FabricImage>[1]>;
  const image = new fabric.FabricImage(imgEl, imageOptions);
  applyElementColor(image, props);
  if (isCropped) {
    image.set({ clipPath: borderRadiusClipPath(radius, p.width, p.height) });
  }
  if (options?.watchDecode !== false) {
    watchDecodedImage(imgEl, image, () => radius);
  }
  return image;
}

function canvasOf(obj: fabric.FabricObject): fabric.StaticCanvas | null {
  let current: fabric.FabricObject | null = obj;
  while (current) {
    if (current.canvas) return current.canvas;
    current = current.group ?? null;
  }
  return null;
}

function refreshImageLayout(image: fabric.FabricImage): void {
  image.set("dirty", true);
  image.setCoords();
  image.group?.triggerLayout();
  image.setCoords();
  canvasOf(image)?.requestRenderAll();
}

interface DecodedImageLike {
  naturalHeight: number;
  naturalWidth: number;
}

interface SizedImageLike {
  cropX: number;
  cropY: number;
  height: number;
  scaleX: number;
  scaleY: number;
  set: (patch: Record<string, number>) => void;
  width: number;
}

function reconcileDecodedSize(
  imgEl: DecodedImageLike,
  image: SizedImageLike,
): void {
  const naturalWidth = imgEl.naturalWidth;
  const naturalHeight = imgEl.naturalHeight;
  if (naturalWidth <= 0 || naturalHeight <= 0) return;
  if (image.width === 0 || image.height === 0) {
    image.set({ height: naturalHeight, width: naturalWidth });
    return;
  }
  const isCropped = image.cropX > 0 || image.cropY > 0;
  if (
    !isCropped &&
    (image.width !== naturalWidth || image.height !== naturalHeight)
  ) {
    const displayWidth = image.width * image.scaleX;
    const displayHeight = image.height * image.scaleY;
    image.set({
      height: naturalHeight,
      scaleX: displayWidth / naturalWidth,
      scaleY: displayHeight / naturalHeight,
      width: naturalWidth,
    });
  }
}

export function reconcileDecodedSizeForTest(
  imgEl: DecodedImageLike,
  image: SizedImageLike,
): void {
  reconcileDecodedSize(imgEl, image);
}

function watchDecodedImage(
  imgEl: HTMLImageElement,
  image: fabric.FabricImage,
  getRadius: () => number,
): void {
  watchImageResource(image, imgEl, () => {
    const canvas = canvasOf(image);
    if (canvas?.disposed || canvas?.destroyed) return;
    reconcileDecodedSize(imgEl, image);
    image.setCoords();
    const radius = getRadius();
    if (image.filters.length) image.applyFilters();
    if (radius > 0)
      image.set({
        clipPath: borderRadiusClipPath(radius, image.width, image.height),
      });
    refreshImageLayout(image);
  });
}

function updateImageSource(image: FabricImageConcrete, props: ObjectProps) {
  if (!("src" in props) || !props.src) return;
  const source = props.src;
  if (imageResourceSource(image) === source) return;
  const next = new Image();
  if (
    (props.type === "image" && "cropX" in props) ||
    (props.type === "element" && isSvgElementSource(props.src))
  )
    next.crossOrigin = "anonymous";
  next.src = source;
  watchImageResource(image, next, () => {
    const canvas = canvasOf(image);
    if (canvas?.disposed || canvas?.destroyed) return;
    image.setElement(next, {
      width: image.width || next.naturalWidth,
      height: image.height || next.naturalHeight,
    });
    image.setCoords();
    refreshImageLayout(image);
  });
}

export const fabricCreate: Record<
  LeafType,
  (props: ObjectProps) => fabric.FabricObject
> = {
  circle: (props) => {
    if (props.type !== OBJECT_TYPES.circle)
      throw new Error("Invalid props for circle");
    return new fabric.Circle({
      ...borderOptions(props),
      ...(props.angle !== undefined ? { angle: props.angle } : {}),
      fill: props.fill,
      left: props.left,
      ...(props.opacity !== undefined ? { opacity: props.opacity } : {}),
      originX: "left",
      originY: "top",
      radius: props.radius,
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
      top: props.top,
    });
  },
  element: createImageLike,
  ellipse: (props) => {
    if (props.type !== OBJECT_TYPES.ellipse)
      throw new Error("Invalid props for ellipse");
    return new fabric.Ellipse({
      ...borderOptions(props),
      ...(props.angle !== undefined ? { angle: props.angle } : {}),
      fill: props.fill,
      left: props.left,
      ...(props.opacity !== undefined ? { opacity: props.opacity } : {}),
      originX: "left",
      originY: "top",
      rx: props.rx,
      ry: props.ry,
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
      top: props.top,
    });
  },
  image: createImageLike,
  line: (props) => {
    if (props.type !== OBJECT_TYPES.line)
      throw new Error("Invalid props for line");
    return new fabric.Polyline(
      [
        { x: 0, y: 0 },
        { x: 200, y: 0 },
      ],
      {
        fill: null,
        exactBoundingBox: false,
        ...(props.angle !== undefined ? { angle: props.angle } : {}),
        left: props.left,
        ...(props.opacity !== undefined ? { opacity: props.opacity } : {}),
        originX: "left",
        originY: "top",
        ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
        ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
        stroke: props.stroke,
        strokeWidth: props.strokeWidth,
        top: props.top,
      },
    );
  },
  rect: (props) => {
    if (props.type !== OBJECT_TYPES.rect)
      throw new Error("Invalid props for rect");
    return new fabric.Rect({
      ...borderOptions(props),
      ...(props.angle !== undefined ? { angle: props.angle } : {}),
      fill: props.fill,
      height: props.height ?? 100,
      left: props.left,
      ...(props.opacity !== undefined ? { opacity: props.opacity } : {}),
      originX: "left",
      originY: "top",
      rx: props.rx ?? 0,
      ry: props.rx ?? 0,
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
      top: props.top,
      width: props.width ?? 200,
    });
  },
  stroke: (props) => {
    if (props.type !== OBJECT_TYPES.stroke)
      throw new Error("Invalid drawing props");
    const drawing = new DrawingPolyline(props.points, {
      ...(props.angle !== undefined ? { angle: props.angle } : {}),
      fill: null,
      left: props.left,
      ...(props.opacity !== undefined ? { opacity: props.opacity } : {}),
      originX: "left",
      originY: "top",
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
      stroke: props.stroke,
      strokeLineCap: "round",
      strokeLineJoin: "round",
      strokeWidth: props.strokeWidth,
      top: props.top,
    });
    drawing.setHardness(props.hardness);
    drawing.setCuts(props.cuts);
    return drawing;
  },
  text: (props) => {
    if (props.type !== OBJECT_TYPES.text)
      throw new Error("Invalid props for text");
    const rtl = containsArabic(props.text);
    const text = new fabric.Textbox(props.text, {
      ...(props.angle !== undefined ? { angle: props.angle } : {}),
      ...(props.charSpacing !== undefined
        ? { charSpacing: props.charSpacing }
        : {}),
      direction: rtl ? "rtl" : "ltr",
      editable: !props.locked && !props.countdown,
      fill: props.fill,
      fontFamily: props.fontFamily,
      fontSize: props.fontSize,
      fontStyle: props.fontStyle ?? "normal",
      fontWeight: props.fontWeight,
      left: props.left,
      ...(props.lineHeight !== undefined
        ? { lineHeight: props.lineHeight }
        : {}),
      ...(props.opacity !== undefined ? { opacity: props.opacity } : {}),
      originX: "left",
      originY: "top",
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
      textAlign: props.textAlign,
      top: props.top,
      underline: props.underline ?? false,
      width: (props.width ?? 0) || 1,
    });
    if (props.width && props.width > 1) text.set("dynamicMinWidth", 0);
    const origInit = text.initDimensions.bind(text);
    text.initDimensions = function (this: fabric.Textbox) {
      const savedWidth = this.width;
      origInit();
      const userW: unknown = this.get("_userWidth");
      if (
        typeof userW === "number" &&
        userW > 1 &&
        userW === savedWidth &&
        this.width !== userW
      )
        this.width = userW;
    };
    text.set("_userWidth", props.width && props.width > 1 ? props.width : 0);
    installRtlCaretMapping(text);
    return text;
  },
  triangle: (props) => {
    if (props.type !== OBJECT_TYPES.triangle)
      throw new Error("Invalid props for triangle");
    return new fabric.Triangle({
      ...borderOptions(props),
      strokeLineJoin: "round",
      ...(props.angle !== undefined ? { angle: props.angle } : {}),
      fill: props.fill,
      height: props.height ?? 100,
      left: props.left,
      ...(props.opacity !== undefined ? { opacity: props.opacity } : {}),
      originX: "left",
      originY: "top",
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
      top: props.top,
      width: props.width ?? 200,
    });
  },
};

export const fabricUpdate: Record<
  LeafType,
  (obj: fabric.FabricObject, props: ObjectProps) => void
> = {
  circle: (obj, props) => {
    if (props.type !== OBJECT_TYPES.circle) return;
    obj.set({
      ...borderOptions(props),
      fill: props.fill,
      radius: props.radius,
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
    });
  },
  element: (obj, props) => {
    if (!isFabricImageConcrete(obj)) return;
    if (props.type !== OBJECT_TYPES.element) return;
    applyElementColor(obj, props);
    updateImageSource(obj, props);
    obj.set({
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
    });
  },
  ellipse: (obj, props) => {
    if (props.type !== OBJECT_TYPES.ellipse) return;
    obj.set({
      ...borderOptions(props),
      fill: props.fill,
      rx: props.rx,
      ry: props.ry,
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
    });
  },
  image: (obj, props) => {
    if (!isFabricImageConcrete(obj)) return;
    if (props.type !== OBJECT_TYPES.image) return;
    updateImageSource(obj, props);

    obj.set({
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
    });

    if ("cropX" in props) obj.set({ cropX: props.cropX });
    if ("cropY" in props) obj.set({ cropY: props.cropY });
    if ("width" in props) obj.set({ width: props.width });
    if ("height" in props) obj.set({ height: props.height });
    obj.set(borderOptions(props));

    if (props.borderRadius !== undefined) {
      obj.set({
        clipPath: borderRadiusClipPath(
          props.borderRadius,
          obj.width,
          obj.height,
        ),
      });
    }
  },
  line: (obj, props) => {
    if (props.type !== OBJECT_TYPES.line) return;
    obj.set({ stroke: props.stroke, strokeWidth: props.strokeWidth });
  },
  rect: (obj, props) => {
    if (props.type !== OBJECT_TYPES.rect) return;
    obj.set({
      ...borderOptions(props),
      fill: props.fill,
      height: props.height ?? 100,
      rx: props.rx ?? 0,
      ry: props.rx ?? 0,
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
      width: props.width ?? 200,
    });
  },
  stroke: (obj, props) => {
    if (props.type !== OBJECT_TYPES.stroke || !(obj instanceof DrawingPolyline))
      return;
    obj.setHardness(props.hardness);
    obj.setCuts(props.cuts);
    obj.set({
      stroke: props.stroke,
      strokeWidth: props.strokeWidth,
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
    });
  },
  text: (obj, props) => {
    if (!(obj instanceof fabric.Textbox)) return;
    if (props.type !== OBJECT_TYPES.text) return;
    const direction = containsArabic(props.text) ? "rtl" : "ltr";
    const directionChanged = obj.direction !== direction;
    const updates: Record<string, unknown> = {
      editable: !props.locked && !props.countdown,
      ...(props.charSpacing !== undefined
        ? { charSpacing: props.charSpacing }
        : {}),
      direction,
      fill: props.fill,
      fontFamily: props.fontFamily,
      fontSize: props.fontSize,
      fontStyle: props.fontStyle ?? "normal",
      fontWeight: props.fontWeight,
      ...(props.lineHeight !== undefined
        ? { lineHeight: props.lineHeight }
        : {}),
      textAlign: props.textAlign,
      underline: props.underline ?? false,
    };
    if (!props.countdown) {
      updates.text = props.text;
      updates.width = (props.width ?? 0) || 1;
      obj.set("_userWidth", props.width && props.width > 1 ? props.width : 0);
    }
    obj.set(updates);
    if (directionChanged) {
      obj.initDimensions();
      obj.setCoords();
    }
  },
  triangle: (obj, props) => {
    if (props.type !== OBJECT_TYPES.triangle) return;
    obj.set({
      ...borderOptions(props),
      fill: props.fill,
      height: props.height ?? 100,
      ...(props.scaleX !== undefined ? { scaleX: props.scaleX } : {}),
      ...(props.scaleY !== undefined ? { scaleY: props.scaleY } : {}),
      width: props.width ?? 200,
    });
  },
};

export function shapeTypeOf(obj: fabric.FabricObject): ObjectType | null {
  if (obj instanceof fabric.ActiveSelection) return OBJECT_TYPES.group;
  if (obj instanceof fabric.Group) return OBJECT_TYPES.group;
  const props: unknown = obj.get("data-props");
  if (
    typeof props === "object" &&
    props !== null &&
    "type" in props &&
    (props.type === OBJECT_TYPES.element || props.type === OBJECT_TYPES.stroke)
  )
    return props.type;
  if (obj instanceof fabric.Textbox) return OBJECT_TYPES.text;
  if (obj instanceof fabric.FabricImage) return OBJECT_TYPES.image;
  if (obj instanceof fabric.Rect) return OBJECT_TYPES.rect;
  if (obj instanceof fabric.Triangle) return OBJECT_TYPES.triangle;
  if (obj instanceof fabric.Circle) return OBJECT_TYPES.circle;
  if (obj instanceof fabric.Ellipse) return OBJECT_TYPES.ellipse;
  if (
    obj.isType("Line") ||
    (obj instanceof fabric.Polyline && obj.points.length === 2)
  )
    return OBJECT_TYPES.line;
  return null;
}

type ScaleBakedShape = "rect" | "triangle" | "circle" | "ellipse";

export function bakeShapeScale(
  type: ScaleBakedShape,
  geometry: {
    width?: number;
    height?: number;
    radius?: number;
    rx?: number;
    ry?: number;
  },
  scaleX: number,
  scaleY: number,
): Record<string, number> {
  switch (type) {
    case OBJECT_TYPES.rect:
    case OBJECT_TYPES.triangle:
      return {
        height: (geometry.height ?? 0) * scaleY,
        scaleX: 1,
        scaleY: 1,
        width: (geometry.width ?? 0) * scaleX,
      };
    case OBJECT_TYPES.circle:
      return {
        radius: (geometry.radius ?? 0) * ((scaleX + scaleY) / 2),
        scaleX: 1,
        scaleY: 1,
      };
    case OBJECT_TYPES.ellipse:
      return {
        rx: (geometry.rx ?? 0) * scaleX,
        ry: (geometry.ry ?? 0) * scaleY,
        scaleX: 1,
        scaleY: 1,
      };
  }
}

export const normalize: {
  [K in ObjectType]: (
    obj: fabric.FabricObject,
    scale?: Pick<fabric.FabricObject, "scaleX" | "scaleY">,
  ) => Record<string, unknown>;
} = {
  circle: (obj, scale = obj) => {
    if (!(obj instanceof fabric.Circle)) return {};
    const c = obj;
    return bakeShapeScale(
      OBJECT_TYPES.circle,
      { radius: c.radius },
      scale.scaleX,
      scale.scaleY,
    );
  },
  element: (obj) => {
    if (!(obj instanceof fabric.FabricImage)) return {};
    const el = obj._originalElement;
    if (el instanceof HTMLImageElement)
      return {
        height: obj.height,
        naturalHeight: el.naturalHeight,
        naturalWidth: el.naturalWidth,
        width: obj.width,
      };
    return {};
  },
  ellipse: (obj, scale = obj) => {
    if (!(obj instanceof fabric.Ellipse)) return {};
    const e = obj;
    return bakeShapeScale(
      OBJECT_TYPES.ellipse,
      { rx: e.rx, ry: e.ry },
      scale.scaleX,
      scale.scaleY,
    );
  },
  group: () => ({}),
  image: (obj) => {
    if (!(obj instanceof fabric.FabricImage)) return {};
    const el = obj.getElement();
    if (
      el instanceof HTMLImageElement &&
      el.naturalWidth > 0 &&
      el.naturalHeight > 0
    )
      return {
        height: obj.height,
        naturalHeight: el.naturalHeight,
        naturalWidth: el.naturalWidth,
        width: obj.width,
      };
    return {};
  },
  line: () => ({}),
  stroke: () => ({}),
  rect: (obj, scale = obj) =>
    bakeShapeScale(
      OBJECT_TYPES.rect,
      { height: obj.height, width: obj.width },
      scale.scaleX,
      scale.scaleY,
    ),
  text: (obj) => {
    if (!(obj instanceof fabric.Textbox)) return {};
    const tb = obj;
    if (tb.width > 1) tb.set("_userWidth", tb.width);
    return { width: tb.width };
  },
  triangle: (obj, scale = obj) =>
    bakeShapeScale(
      OBJECT_TYPES.triangle,
      { height: obj.height, width: obj.width },
      scale.scaleX,
      scale.scaleY,
    ),
};

export function createObject<T extends ObjectType>(
  type: T,
  overrides: Partial<PropsByType[T]> = {},
): SerializedObject {
  return {
    id: uid(),
    name: defaults[type].name,
    props: { ...defaults[type].props, ...overrides },
  };
}

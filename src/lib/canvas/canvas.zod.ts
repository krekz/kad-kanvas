import { z } from "zod";
import { isEditorFontFamily } from "./fonts";

export const OBJECT_TYPES = {
  circle: "circle",
  element: "element",
  ellipse: "ellipse",
  group: "group",
  image: "image",
  line: "line",
  rect: "rect",
  stroke: "stroke",
  text: "text",
  triangle: "triangle",
} as const;
export type ObjectType = (typeof OBJECT_TYPES)[keyof typeof OBJECT_TYPES];

const BORDER_COLOR_PATTERN = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
export const MAX_BORDER_WIDTH = 50;
export const DEFAULT_BORDER_COLOR = "#173a40";
const ELEMENT_COLOR_PATTERN = /^#[\da-f]{6}$/i;

export const MAX_STROKE_POINTS = 512;
export const MAX_STROKE_WIDTH = 50;
export const MAX_DRAWING_CUTS = 64;
export const MAX_ERASER_WIDTH = 100;
export const DEFAULT_STROKE_HARDNESS = 100;

export type DrawingPoint = { x: number; y: number };

export function drawingBounds(points: readonly DrawingPoint[]) {
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (const { x, y } of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { height: bottom - top, left, top, width: right - left };
}

export function drawingStrokeLayers(
  width: number,
  hardness = DEFAULT_STROKE_HARDNESS,
) {
  if (hardness === DEFAULT_STROKE_HARDNESS) return [{ width, opacity: 1 }];
  const steps = 12;
  const feather = 1 - hardness / 100;
  return Array.from({ length: steps }, (_, index) => {
    const progress = (index + 1) / steps;
    const previousProgress = index / steps;
    const coverage = progress * progress * (3 - 2 * progress);
    const previousCoverage =
      previousProgress * previousProgress * (3 - 2 * previousProgress);
    return {
      opacity: (coverage - previousCoverage) / (1 - previousCoverage),
      width: width * (1 - feather * previousProgress),
    };
  });
}

export type DrawingEraserSettings = { width: number; hardness: number };
export const DEFAULT_ERASER_SETTINGS: DrawingEraserSettings = {
  width: 16,
  hardness: DEFAULT_STROKE_HARDNESS,
};

export type DrawingCut = {
  width?: number | undefined;
  hardness?: number | undefined;
  points: DrawingPoint[];
  matrix: [number, number, number, number, number, number];
};

export function isSvgElementSource(source: string): boolean {
  try {
    return new URL(source).pathname.toLowerCase().endsWith(".svg");
  } catch {
    return false;
  }
}

const MAX_SHADOW_OFFSET = 200;
const MAX_SHADOW_BLUR = 200;
const MAX_OBJECT_DIMENSION = 100_000;
export const MAX_OBJECT_SCALE = 100;
export const MAX_DOCUMENT_HEIGHT = 16_000;
const MAX_CANVAS_OBJECTS = 500;
const MAX_GROUP_DEPTH = 12;
export const MAX_IMAGE_PIXELS = 25_000_000;

export const NAVBAR_PRESET_IDS = ["pearl", "hem"] as const;
export type NavbarPreset = (typeof NAVBAR_PRESET_IDS)[number];

const LEGACY_NAVBAR_PRESET_IDS: Record<string, NavbarPreset> = {
  classic: "pearl",
  vellum: "pearl",
  ribbon: "hem",
  seal: "hem",
};

export function normalizeNavbarPreset(
  value: unknown,
): NavbarPreset | undefined {
  if (typeof value !== "string") return undefined;
  if (value === "pearl" || value === "hem") return value;
  return LEGACY_NAVBAR_PRESET_IDS[value];
}

export type NavbarStyle = {
  background: string;
  preset?: NavbarPreset | undefined;
  primaryFont: string;
  secondaryFont: string;
  textColor: string;
};

export const DEFAULT_NAVBAR_STYLE: NavbarStyle = {
  background: "#ffffff",
  primaryFont: "Manrope, ui-sans-serif, system-ui, sans-serif",
  secondaryFont: "Manrope, ui-sans-serif, system-ui, sans-serif",
  textColor: "#173a40",
};

export const NAVBAR_PRESETS = {
  pearl: { label: "Pearl Dock", background: "#fff7e9", textColor: "#481f29" },
  hem: {
    label: "Burgundy Hem",
    background: "#411722",
    textColor: "#fff7eb",
  },
} satisfies Record<
  NavbarPreset,
  { label: string; background: string; textColor: string }
>;

const FONT_STYLE_VALUES = ["normal", "italic"] as const;
const TEXT_ALIGNMENT_VALUES = ["left", "center", "right"] as const;

const sanitizedNumber = z
  .number()
  .refine((n) => Number.isFinite(n), "Number must be finite");

const cssColorSchema = z
  .string()
  .regex(BORDER_COLOR_PATTERN, "Use a hex colour, e.g. #1a1a2e");

const MAX_NAVBAR_FONT_LENGTH = 120;
const MAX_IMAGE_URL_LENGTH = 10_000;

const coordinateNumber = sanitizedNumber.refine(
  (n) => n >= -100000 && n <= 100000,
  "Coordinate out of range",
);
const dimensionNumber = sanitizedNumber.refine(
  (n) => n >= 0 && n <= MAX_OBJECT_DIMENSION,
  "Dimension out of range",
);
const scaleNumber = sanitizedNumber.refine(
  (n) => n >= -MAX_OBJECT_SCALE && n <= MAX_OBJECT_SCALE,
  "Scale out of range",
);
const angleNumber = sanitizedNumber.refine(
  (n) => n >= -360 && n <= 360,
  "Angle out of range",
);
const opacityNumber = sanitizedNumber.refine(
  (n) => n >= 0 && n <= 1,
  "Opacity must be between 0 and 1",
);
const charSpacingNumber = sanitizedNumber.refine(
  (n) => n >= -2000 && n <= 2000,
  "Char spacing out of range",
);
const lineHeightNumber = sanitizedNumber.refine(
  (n) => n >= 0.1 && n <= 10,
  "Line height out of range",
);
const shadowOffsetNumber = sanitizedNumber.refine(
  (n) => n >= -MAX_SHADOW_OFFSET && n <= MAX_SHADOW_OFFSET,
  "Shadow offset out of range",
);
const shadowBlurNumber = sanitizedNumber.refine(
  (n) => n >= 0 && n <= MAX_SHADOW_BLUR,
  "Shadow blur out of range",
);

const shadowSchema = z.object({
  blur: shadowBlurNumber,
  color: cssColorSchema,
  offsetX: shadowOffsetNumber,
  offsetY: shadowOffsetNumber,
});

const borderProps = {
  stroke: z.string().regex(BORDER_COLOR_PATTERN).optional(),
  strokeWidth: sanitizedNumber
    .refine((n) => n >= 0 && n <= MAX_BORDER_WIDTH)
    .optional(),
};

const baseObjectPropsSchema = z.object({
  angle: angleNumber.optional(),
  flipX: z.boolean().optional(),
  flipY: z.boolean().optional(),
  height: dimensionNumber.optional(),
  left: coordinateNumber,
  locked: z.boolean().optional(),
  opacity: opacityNumber.optional(),
  scaleX: scaleNumber.optional(),
  scaleY: scaleNumber.optional(),
  shadow: shadowSchema.optional(),
  top: coordinateNumber,
  width: dimensionNumber.optional(),
});

const textObjectPropsSchema = baseObjectPropsSchema.extend({
  charSpacing: charSpacingNumber.optional(),
  countdown: z.boolean().optional(),
  fill: cssColorSchema,
  fontFamily: z
    .string()
    .max(100)
    .refine(isEditorFontFamily, "Choose a font from the editor list"),
  fontSize: sanitizedNumber.refine(
    (n) => n > 0 && n <= 1000,
    "fontSize must be between 0 and 1000",
  ),
  fontStyle: z.enum(FONT_STYLE_VALUES).optional(),
  fontWeight: z.string().max(20),
  lineHeight: lineHeightNumber.optional(),
  text: z.string().max(10000),
  textAlign: z.enum(TEXT_ALIGNMENT_VALUES),
  type: z.literal(OBJECT_TYPES.text),
  underline: z.boolean().optional(),
});

const imageSrcSchema = z.string().min(1).max(MAX_IMAGE_URL_LENGTH);

const imageObjectPropsSchema = baseObjectPropsSchema
  .extend({
    ...borderProps,
    borderRadius: dimensionNumber.optional(),
    cropX: dimensionNumber.optional(),
    cropY: dimensionNumber.optional(),
    height: dimensionNumber.optional(),
    naturalHeight: dimensionNumber.optional(),
    naturalWidth: dimensionNumber.optional(),
    src: imageSrcSchema,
    type: z.literal(OBJECT_TYPES.image),
    width: dimensionNumber.optional(),
  })
  .strict();

const elementObjectPropsSchema = baseObjectPropsSchema
  .extend({
    fill: z.string().regex(ELEMENT_COLOR_PATTERN).nullable().optional(),
    naturalHeight: dimensionNumber.optional(),
    naturalWidth: dimensionNumber.optional(),
    src: imageSrcSchema,
    type: z.literal(OBJECT_TYPES.element),
  })
  .refine((props) => !props.fill || isSvgElementSource(props.src), {
    message: "Only SVG elements support custom colors",
    path: ["fill"],
  });

const rectObjectPropsSchema = baseObjectPropsSchema.extend({
  ...borderProps,
  fill: cssColorSchema,
  rx: dimensionNumber.optional(),
  type: z.literal(OBJECT_TYPES.rect),
});
const circleObjectPropsSchema = baseObjectPropsSchema.extend({
  ...borderProps,
  fill: cssColorSchema,
  radius: dimensionNumber,
  type: z.literal(OBJECT_TYPES.circle),
});
const triangleObjectPropsSchema = baseObjectPropsSchema.extend({
  ...borderProps,
  fill: cssColorSchema,
  type: z.literal(OBJECT_TYPES.triangle),
});
const ellipseObjectPropsSchema = baseObjectPropsSchema.extend({
  ...borderProps,
  fill: cssColorSchema,
  rx: dimensionNumber,
  ry: dimensionNumber,
  type: z.literal(OBJECT_TYPES.ellipse),
});
const lineObjectPropsSchema = baseObjectPropsSchema.extend({
  stroke: cssColorSchema,
  strokeWidth: dimensionNumber,
  type: z.literal(OBJECT_TYPES.line),
});

const drawingPointSchema = z.object({
  x: coordinateNumber,
  y: coordinateNumber,
});
const drawingCutSchema = z.object({
  hardness: z.number().min(0).max(100).optional(),
  width: z.number().min(1).max(MAX_ERASER_WIDTH).optional(),
  matrix: z.tuple([
    sanitizedNumber.min(-10000).max(10000),
    sanitizedNumber.min(-10000).max(10000),
    sanitizedNumber.min(-10000).max(10000),
    sanitizedNumber.min(-10000).max(10000),
    coordinateNumber,
    coordinateNumber,
  ]),
  points: z.array(drawingPointSchema).min(1).max(MAX_STROKE_POINTS),
});

const strokeObjectPropsSchema = baseObjectPropsSchema.extend({
  cuts: z.array(drawingCutSchema).max(MAX_DRAWING_CUTS).optional(),
  hardness: z.number().min(0).max(100).optional(),
  points: z.array(drawingPointSchema).min(2).max(MAX_STROKE_POINTS),
  stroke: cssColorSchema,
  strokeWidth: z.number().min(1).max(MAX_STROKE_WIDTH),
  type: z.literal(OBJECT_TYPES.stroke),
});

export type StrokeObjectProps = z.infer<typeof strokeObjectPropsSchema>;

type GroupObjectProps = z.infer<typeof baseObjectPropsSchema> & {
  children: SerializedObject[];
  preserveBounds?: boolean | undefined;
  type: typeof OBJECT_TYPES.group;
};
const groupObjectPropsSchema = baseObjectPropsSchema.extend({
  children: z.array(z.lazy(() => serializedObjectSchema)),
  preserveBounds: z.boolean().optional(),
  type: z.literal(OBJECT_TYPES.group),
});

type ExternalImageObjectProps = z.infer<typeof imageObjectPropsSchema>;
export type ImageObjectProps = ExternalImageObjectProps;

export type ObjectProps =
  | z.infer<typeof textObjectPropsSchema>
  | ExternalImageObjectProps
  | z.infer<typeof rectObjectPropsSchema>
  | z.infer<typeof circleObjectPropsSchema>
  | z.infer<typeof triangleObjectPropsSchema>
  | z.infer<typeof ellipseObjectPropsSchema>
  | z.infer<typeof lineObjectPropsSchema>
  | StrokeObjectProps
  | GroupObjectProps
  | z.infer<typeof elementObjectPropsSchema>;

const shapePropsSchemas = [
  rectObjectPropsSchema,
  circleObjectPropsSchema,
  triangleObjectPropsSchema,
  ellipseObjectPropsSchema,
  lineObjectPropsSchema,
  strokeObjectPropsSchema,
] as const;

const objectPropsSchema: z.ZodType<ObjectProps> = z.discriminatedUnion("type", [
  textObjectPropsSchema,
  ...shapePropsSchemas,
  groupObjectPropsSchema,
  elementObjectPropsSchema,
  imageObjectPropsSchema,
]);

export type SerializedObject = { id: string; name: string; props: ObjectProps };
const serializedObjectSchema: z.ZodType<SerializedObject> = z.object({
  id: z.string().max(200),
  name: z.string().max(200),
  props: objectPropsSchema,
});

export const navbarStyleSchema = z.object({
  background: cssColorSchema,
  preset: z.preprocess(
    normalizeNavbarPreset,
    z.enum(NAVBAR_PRESET_IDS).optional(),
  ),
  primaryFont: z.string().max(MAX_NAVBAR_FONT_LENGTH),
  secondaryFont: z.string().max(MAX_NAVBAR_FONT_LENGTH),
  textColor: cssColorSchema,
});

const sectionStyleSchema = z.object({
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .optional(),
  imageVisible: z.boolean().optional(),
});
export const canvasSectionsSchema = z.object({
  content: sectionStyleSchema.optional(),
  front: sectionStyleSchema.optional(),
});
export type CanvasSections = z.infer<typeof canvasSectionsSchema>;

export const canvasDataSchema = z.object({
  backgroundImage: z.object({
    content: z.string().max(MAX_IMAGE_URL_LENGTH).nullable(),
    front: z.string().max(MAX_IMAGE_URL_LENGTH).nullable(),
  }),
  navbarStyle: navbarStyleSchema.optional(),
  objects: z.array(serializedObjectSchema),
  sections: canvasSectionsSchema.optional(),
});

export type CanvasData = z.infer<typeof canvasDataSchema>;

function exceedsGroupDepth(data: unknown): boolean {
  if (typeof data !== "object" || data === null) return false;
  if (!("objects" in data) || !Array.isArray(data.objects)) return false;
  const stack: Array<{ depth: number; node: unknown }> = data.objects.map(
    (node: unknown) => ({ depth: 1, node }),
  );
  while (stack.length) {
    const current = stack.pop();
    if (!current) continue;
    const { depth, node } = current;
    if (typeof node !== "object" || node === null) continue;
    if (!("props" in node)) continue;
    const props = node.props;
    if (typeof props !== "object" || props === null) continue;
    if (!("type" in props) || props.type !== "group") continue;
    if (depth > MAX_GROUP_DEPTH) return true;
    if (!("children" in props) || !Array.isArray(props.children)) continue;
    for (const child of props.children)
      stack.push({ depth: depth + 1, node: child });
  }
  return false;
}

export function parseCanvasData(data: unknown): {
  value: CanvasData | null;
  dropped: number;
} {
  if (exceedsGroupDepth(data)) return { dropped: 0, value: null };
  const parsed = canvasDataSchema.safeParse(data);
  if (parsed.success) return { dropped: 0, value: parsed.data };
  if (typeof data !== "object" || data === null)
    return { dropped: 0, value: null };
  const rawBackground = "backgroundImage" in data ? data.backgroundImage : null;
  const backgroundNode =
    typeof rawBackground === "object" && rawBackground !== null
      ? rawBackground
      : null;
  const backgroundImage = {
    content:
      backgroundNode !== null &&
      "content" in backgroundNode &&
      typeof backgroundNode.content === "string"
        ? backgroundNode.content
        : null,
    front:
      backgroundNode !== null &&
      "front" in backgroundNode &&
      typeof backgroundNode.front === "string"
        ? backgroundNode.front
        : null,
  };
  const navbarParsed =
    "navbarStyle" in data && data.navbarStyle !== undefined
      ? navbarStyleSchema.safeParse(data.navbarStyle)
      : null;
  const navbarStyle = navbarParsed?.success ? navbarParsed.data : undefined;
  const sections = canvasSectionsSchema.safeParse(
    "sections" in data ? data.sections : undefined,
  );
  const rawObjects = "objects" in data ? data.objects : undefined;
  const objectArray = Array.isArray(rawObjects) ? rawObjects : [];
  const validObjects = [];
  for (const object of objectArray) {
    const objectParsed = serializedObjectSchema.safeParse(object);
    if (objectParsed.success) validObjects.push(objectParsed.data);
  }
  return {
    dropped: objectArray.length - validObjects.length,
    value: {
      backgroundImage,
      navbarStyle,
      objects: validObjects,
      ...(sections.success ? { sections: sections.data } : {}),
    },
  };
}

export function canvasStructureIssue(data: unknown): string | null {
  if (
    typeof data !== "object" ||
    data === null ||
    !("objects" in data) ||
    !Array.isArray(data.objects)
  )
    return null;
  const countIssue = `Cards support up to ${MAX_CANVAS_OBJECTS} elements, including group members.`;
  if (data.objects.length > MAX_CANVAS_OBJECTS) return countIssue;
  const stack: { node: unknown; depth: number }[] = data.objects.map(
    (node: unknown) => ({ node, depth: 1 }),
  );
  let count = 0;
  let textCharacters = 0;
  let drawingPoints = 0;
  while (stack.length) {
    const current = stack.pop();
    if (!current) continue;
    count++;
    if (
      typeof current.node !== "object" ||
      current.node === null ||
      !("props" in current.node)
    )
      continue;
    const props = current.node.props;
    if (typeof props !== "object" || props === null || !("type" in props))
      continue;
    if (
      props.type === "text" &&
      "text" in props &&
      typeof props.text === "string"
    ) {
      textCharacters += props.text.length;
      if (textCharacters > 100_000)
        return "Cards support up to 100,000 text characters.";
    }
    if (
      props.type === "stroke" &&
      "points" in props &&
      Array.isArray(props.points)
    ) {
      drawingPoints += props.points.length;
      if ("cuts" in props && Array.isArray(props.cuts)) {
        for (const cutRaw of props.cuts) {
          const cut: unknown = cutRaw;
          if (cut && typeof cut === "object" && "points" in cut) {
            const points: unknown = cut.points;
            if (Array.isArray(points)) drawingPoints += points.length;
          }
          if (drawingPoints > 64_000) break;
        }
      }
      if (drawingPoints > 64_000)
        return "Cards support up to 64,000 drawing points. Remove some strokes to add more.";
    }
    if (props.type !== "group") continue;
    if (current.depth > MAX_GROUP_DEPTH)
      return `Groups support up to ${MAX_GROUP_DEPTH} nesting levels.`;
    if (!("children" in props) || !Array.isArray(props.children)) continue;
    if (count + stack.length + props.children.length > MAX_CANVAS_OBJECTS)
      return countIssue;
    for (const node of props.children)
      stack.push({ node, depth: current.depth + 1 });
  }
  return null;
}

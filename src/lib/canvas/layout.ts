import type {
  CanvasData,
  CanvasSections,
  ObjectProps,
  SerializedObject,
} from "./canvas.zod";
import { estimateObjectBounds, uniformBorderWidth } from "./geometry";

export const CANVAS_WIDTH = 448;
export const FRONT_HEIGHT = 800;
const CONTENT_PADDING = 40;
type Matrix = [number, number, number, number, number, number];

export function overlapsCardWidth(
  bounds: Pick<ReturnType<typeof estimateObjectBounds>, "left" | "width">,
  options: {
    shadow?: Pick<
      NonNullable<ObjectProps["shadow"]>,
      "blur" | "offsetX"
    > | null;
    scaleX?: number;
    scaleY?: number;
    strokeWidth?: number;
    uniformStroke?: boolean;
  } = {},
): boolean {
  const scaleX = Math.abs(options.scaleX ?? 1);
  const scaleY = Math.abs(options.scaleY ?? 1);
  const stroke =
    ((options.strokeWidth ?? 0) *
      (options.uniformStroke ? 1 : Math.max(scaleX, scaleY))) /
    2;
  let left = bounds.left - stroke;
  let right = bounds.left + bounds.width + stroke;
  if (options.shadow) {
    const offset = options.shadow.offsetX * scaleX;
    const blur = options.shadow.blur * 2 * Math.max(scaleX, scaleY);
    left = Math.min(left, bounds.left - stroke + offset - blur);
    right = Math.max(
      right,
      bounds.left + bounds.width + stroke + offset + blur,
    );
  }
  return (
    left < CANVAS_WIDTH &&
    (right > 0 || (bounds.width === 0 && bounds.left === 0))
  );
}

function compose(parent: Matrix, next: Matrix): Matrix {
  const [a, b, c, d, x, y] = parent;
  const [e, f, g, h, u, v] = next;
  return [
    a * e + c * f,
    b * e + d * f,
    a * g + c * h,
    b * g + d * h,
    a * u + c * v + x,
    b * u + d * v + y,
  ];
}

function transformedBounds(
  bounds: ReturnType<typeof estimateObjectBounds>,
  matrix: Matrix,
) {
  const [a, b, c, d, x, y] = matrix;
  const points = [
    [bounds.left, bounds.top],
    [bounds.left + bounds.width, bounds.top],
    [bounds.left, bounds.top + bounds.height],
    [bounds.left + bounds.width, bounds.top + bounds.height],
  ];
  const xs = points.map(([px, py]) => a * px + c * py + x);
  const ys = points.map(([px, py]) => b * px + d * py + y);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  return {
    left,
    top,
    width: Math.max(...xs) - left,
    height: Math.max(...ys) - top,
  };
}

function visibleGroupEffects(
  group: Extract<ObjectProps, { type: "group" }>,
  parent: Matrix = [1, 0, 0, 1, 0, 0],
  offsetX = 0,
  offsetY = 0,
): boolean {
  if (!group.children.length) return false;
  const angle = ((group.angle ?? 0) * Math.PI) / 180;
  const sx = (group.scaleX ?? 1) * (group.flipX ? -1 : 1);
  const sy = (group.scaleY ?? 1) * (group.flipY ? -1 : 1);
  const matrix = compose(parent, [
    Math.cos(angle) * sx,
    Math.sin(angle) * sx,
    -Math.sin(angle) * sy,
    Math.cos(angle) * sy,
    group.left - offsetX,
    group.top - offsetY,
  ]);
  const bounds = group.children.map((child) =>
    estimateObjectBounds(child.props),
  );
  const childLeft = Math.min(...bounds.map((box) => box.left));
  const childTop = Math.min(...bounds.map((box) => box.top));
  return group.children.some((child, index) => {
    const box = bounds[index];
    if (index >= bounds.length) return false;
    const world = transformedBounds(
      { ...box, left: box.left - childLeft, top: box.top - childTop },
      matrix,
    );
    const props = child.props;
    const strokeWidth = uniformBorderWidth(props);
    if (
      (props.shadow || strokeWidth > 0) &&
      overlapsCardWidth(world, {
        shadow: props.shadow ?? null,
        scaleX: Math.hypot(matrix[0], matrix[1]) * Math.abs(props.scaleX ?? 1),
        scaleY: Math.hypot(matrix[2], matrix[3]) * Math.abs(props.scaleY ?? 1),
        strokeWidth,
        uniformStroke: props.type !== "line",
      })
    )
      return true;
    return (
      props.type === "group" &&
      visibleGroupEffects(props, matrix, childLeft, childTop)
    );
  });
}

function estimatedBottom(object: SerializedObject): number {
  const bounds = estimateObjectBounds(object.props);
  const props = object.props;
  if (
    !overlapsCardWidth(bounds, {
      shadow: props.shadow ?? null,
      scaleX: props.scaleX ?? 1,
      scaleY: props.scaleY ?? 1,
      strokeWidth:
        props.type !== "stroke" && "strokeWidth" in props
          ? (props.strokeWidth ?? 0)
          : 0,
      uniformStroke: props.type !== "line",
    })
  )
    return props.type === "group" && visibleGroupEffects(props)
      ? bounds.top + bounds.height
      : FRONT_HEIGHT;
  let bottom = bounds.top + bounds.height + uniformBorderWidth(props) / 2;
  if (object.props.type === "group")
    for (const child of object.props.children)
      bottom = Math.max(bottom, estimatedBottom(child));
  return bottom;
}

export function computeContentHeight(
  objects: SerializedObject[],
  measuredBottom?: number,
): number {
  const bottom =
    measuredBottom ?? Math.max(FRONT_HEIGHT, ...objects.map(estimatedBottom));
  return Math.max(
    FRONT_HEIGHT,
    Math.ceil(bottom - FRONT_HEIGHT + CONTENT_PADDING),
  );
}

export function displayBackgroundImage(
  backgroundImage: CanvasData["backgroundImage"],
  sections: CanvasSections | undefined,
): CanvasData["backgroundImage"] {
  return {
    front:
      sections?.front?.imageVisible === false ? null : backgroundImage.front,
    content:
      sections?.content?.imageVisible === false
        ? null
        : backgroundImage.content,
  };
}

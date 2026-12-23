import { drawingBounds, type ObjectProps } from "./canvas.zod";

interface CanvasBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function uniformBorderWidth(props: ObjectProps): number {
  return props.type !== "line" &&
    props.type !== "stroke" &&
    "strokeWidth" in props
    ? (props.strokeWidth ?? 0)
    : 0;
}

function size(props: ObjectProps): { width: number; height: number } {
  switch (props.type) {
    case "circle":
      return { width: props.radius * 2, height: props.radius * 2 };
    case "ellipse":
      return { width: props.rx * 2, height: props.ry * 2 };
    case "line":
      return { width: 200, height: Math.max(1, props.strokeWidth) };
    case "stroke": {
      const { width, height } = drawingBounds(props.points);
      return {
        width: width + props.strokeWidth,
        height: height + props.strokeWidth,
      };
    }
    case "group": {
      const children = props.children.map((child) =>
        estimateObjectBounds(child.props),
      );
      if (children.length === 0)
        return { width: props.width ?? 0, height: props.height ?? 0 };
      const left = Math.min(...children.map((child) => child.left)),
        top = Math.min(...children.map((child) => child.top));
      return {
        width: Math.max(
          props.width ?? 0,
          ...children.map((child) => child.left + child.width - left),
        ),
        height: Math.max(
          props.height ?? 0,
          ...children.map((child) => child.top + child.height - top),
        ),
      };
    }
    case "text": {
      const width = props.width && props.width > 1 ? props.width : 200;
      const characterWidth =
        props.fontSize * 1.2 +
        Math.max(0, ((props.charSpacing ?? 0) * props.fontSize) / 1000);
      const lines = props.text
        .split("\n")
        .reduce(
          (total, line) =>
            total +
            Math.max(
              1,
              Math.ceil((Array.from(line).length * characterWidth) / width),
            ),
          0,
        );
      return {
        width,
        height: props.fontSize * lines * (props.lineHeight ?? 1.4),
      };
    }
    case "image":
    case "element":
      return {
        width: props.naturalWidth ?? props.width ?? 200,
        height: props.naturalHeight ?? props.height ?? 200,
      };
    case "rect":
    case "triangle":
      return { width: props.width ?? 200, height: props.height ?? 100 };
    default:
      return { width: 200, height: 100 };
  }
}

export function estimateObjectBounds(props: ObjectProps): CanvasBounds {
  const dimensions = size(props);
  let width = dimensions.width * Math.abs(props.scaleX ?? 1),
    height = dimensions.height * Math.abs(props.scaleY ?? 1);
  if (props.type === "image" || props.type === "element") {
    if (props.scaleX === undefined && props.naturalWidth && props.width)
      width = props.width;
    if (props.scaleY === undefined && props.naturalHeight && props.height)
      height = props.height;
  }
  const angle = ((props.angle ?? 0) * Math.PI) / 180,
    cos = Math.cos(angle),
    sin = Math.sin(angle);
  const xs = [0, width * cos, -height * sin, width * cos - height * sin];
  const ys = [0, width * sin, height * cos, width * sin + height * cos];
  const minX = Math.min(...xs),
    minY = Math.min(...ys);
  return {
    left: props.left + minX,
    top: props.top + minY,
    width: Math.max(...xs) - minX,
    height: Math.max(...ys) - minY,
  };
}

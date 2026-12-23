import type { SerializedObject } from "./canvas.zod";
import { estimateObjectBounds, uniformBorderWidth } from "./geometry";
import { MAX_DOCUMENT_HEIGHT, MAX_IMAGE_PIXELS } from "./canvas.zod";
import { canvasStructureIssue } from "./canvas.zod";

const MAX_TOTAL_IMAGE_PIXELS = 50_000_000;
const MAX_TOTAL_OBJECT_AREA = 32_000_000;

export function renderableCanvasResourceIssue(
  objects: readonly SerializedObject[],
): string | null {
  const structureIssue = canvasStructureIssue({ objects });
  if (structureIssue) return structureIssue;
  const nodes = [...objects];
  for (let index = 0; index < nodes.length; index++) {
    const object = nodes[index];
    if (object.props.type === "group") nodes.push(...object.props.children);
  }
  const imagePixelsBySource = new Map<string, number>();
  let imagePixels = 0;
  let objectArea = 0;
  for (const { props } of nodes) {
    const bounds = estimateObjectBounds(props);
    const scaleY = Math.abs(props.scaleY ?? 1);
    const shadow = props.shadow
      ? Math.max(0, props.shadow.offsetY + props.shadow.blur * 2) * scaleY
      : 0;
    const border = uniformBorderWidth(props) / 2;
    if (bounds.top + bounds.height + shadow + border + 40 > MAX_DOCUMENT_HEIGHT)
      return `Cards support up to ${MAX_DOCUMENT_HEIGHT.toLocaleString("en-US")} pixels of height.`;
    objectArea += bounds.width * bounds.height;
    if (!Number.isFinite(objectArea) || objectArea > MAX_TOTAL_OBJECT_AREA)
      return "Reduce the size or number of overlapping elements to render this card.";

    const sources =
      props.type === "image" || props.type === "element" ? [props] : [];
    for (const image of sources) {
      const pixels =
        (image.naturalWidth ?? image.width ?? 0) *
        (image.naturalHeight ?? image.height ?? 0);
      if (!Number.isFinite(pixels) || pixels > MAX_IMAGE_PIXELS)
        return "Images must be at most 25 megapixels.";
      const key = image.src;
      const previous = imagePixelsBySource.get(key);
      if (previous !== undefined && pixels <= previous) continue;
      imagePixelsBySource.set(key, pixels);
      imagePixels += pixels - (previous ?? 0);
      if (imagePixels > MAX_TOTAL_IMAGE_PIXELS)
        return "The card's images exceed the 50-megapixel rendering budget.";
    }
  }
  return null;
}

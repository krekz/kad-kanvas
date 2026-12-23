import * as fabric from "fabric";

type RtlTextLike = Pick<
  fabric.Textbox,
  | "__charBounds"
  | "_getLeftOffset"
  | "_getLineLeftOffset"
  | "_textLines"
  | "flipX"
  | "getHeightOfLine"
  | "missingNewlineOffset"
  | "text"
>;

function rtlSelectionIndexFromLocalPoint(
  localPoint: { x: number; y: number },
  text: RtlTextLike,
): number {
  const clickX = -localPoint.x;
  const clickY = localPoint.y;
  let height = 0;
  let charIndex = 0;
  let lineIndex = 0;
  for (let i = 0; i < text._textLines.length; i++) {
    if (height <= clickY) {
      height += text.getHeightOfLine(i);
      lineIndex = i;
      if (i > 0) {
        charIndex +=
          text._textLines[i - 1].length + text.missingNewlineOffset(i - 1);
      }
    } else break;
  }
  const lineLength = text._textLines[lineIndex]?.length ?? 0;
  const chars = text.__charBounds[lineIndex];
  if (chars.length === 0) {
    return Math.min(charIndex, text.text.length);
  }
  let width = Math.abs(text._getLineLeftOffset(lineIndex));
  for (let j = 0; j < lineLength; j++) {
    const widthAfter = width + chars[j].kernedWidth;
    if (clickX <= widthAfter) {
      if (Math.abs(clickX - widthAfter) <= Math.abs(clickX - width)) {
        charIndex++;
      }
      break;
    }
    width = widthAfter;
    charIndex++;
  }
  return Math.min(
    text.flipX ? lineLength - charIndex : charIndex,
    text.text.length,
  );
}

export function installRtlCaretMapping(text: fabric.Textbox): void {
  const mapLtr = text.getSelectionStartFromPointer.bind(text);
  text.getSelectionStartFromPointer = (e) => {
    const canvas = text.canvas;
    if (!canvas || text.direction !== "rtl") return mapLtr(e);
    return rtlSelectionIndexFromLocalPoint(
      canvas
        .getScenePoint(e)
        .transform(fabric.util.invertTransform(text.calcTransformMatrix()))
        .add(new fabric.Point(-text._getLeftOffset(), -text._getTopOffset())),
      text,
    );
  };
}

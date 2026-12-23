import { createObject } from "../canvas/shape-registry";
import { OBJECT_TYPES, type SerializedObject } from "../canvas/canvas.zod";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "../canvas/layout";
import type { CardSection } from "./editor-canvas-schema";

export interface InsertAsset {
  fileName: string;
  width: number;
  height: number;
}

export function isSvgFileName(fileName: string): boolean {
  return fileName.toLowerCase().endsWith(".svg");
}

export function containScale(
  naturalWidth: number,
  naturalHeight: number,
): number {
  return Math.min(
    1,
    (0.6 * CANVAS_WIDTH) / naturalWidth,
    (0.4 * FRONT_HEIGHT) / naturalHeight,
  );
}

export function imageObjectForInsert(args: {
  asset: InsertAsset;
  centerX: number;
  centerY: number;
  section: CardSection;
  sceneHeight: number;
}): SerializedObject {
  const { asset, centerX, centerY, section, sceneHeight } = args;
  const src = `/api/files/${asset.fileName}`;
  const sectionTop = section === "front" ? 0 : FRONT_HEIGHT;
  const sectionBottom =
    section === "front" ? FRONT_HEIGHT : Math.max(sceneHeight, FRONT_HEIGHT);

  if (isSvgFileName(asset.fileName)) {
    const width = asset.width || 200;
    const height = asset.height || 200;
    const { left, top } = clampedPosition(
      centerX,
      centerY,
      width,
      height,
      sectionTop,
      sectionBottom,
    );
    const obj = createObject(OBJECT_TYPES.element, {
      src,
      width,
      height,
      ...(asset.width ? { naturalWidth: asset.width } : {}),
      ...(asset.height ? { naturalHeight: asset.height } : {}),
      left,
      top,
    });
    obj.name = asset.fileName.replace(/\.[^.]+$/, "");
    return obj;
  }

  const naturalWidth = asset.width || 200;
  const naturalHeight = asset.height || 200;
  const scale = containScale(naturalWidth, naturalHeight);
  const { left, top } = clampedPosition(
    centerX,
    centerY,
    naturalWidth * scale,
    naturalHeight * scale,
    sectionTop,
    sectionBottom,
  );
  return createObject(OBJECT_TYPES.image, {
    src,
    width: naturalWidth,
    height: naturalHeight,
    naturalWidth,
    naturalHeight,
    left,
    top,
    scaleX: scale,
    scaleY: scale,
  });
}

function clampedPosition(
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  sectionTop: number,
  sectionBottom: number,
): { left: number; top: number } {
  return {
    left: clampNum(centerX - width / 2, 0, Math.max(0, CANVAS_WIDTH - width)),
    top: clampNum(
      centerY - height / 2,
      sectionTop,
      Math.max(sectionTop, sectionBottom - height),
    ),
  };
}

function clampNum(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

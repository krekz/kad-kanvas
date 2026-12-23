import {
  type Canvas,
  FabricImage,
  type ImageProps,
  type ObjectEvents,
  type SerializedImageProps,
  Point,
  Rect,
  type TPointerEventInfo,
  util,
} from "fabric";
import { createImageCroppingControls } from "fabric/extensions";
import { getCanvasCoordinateSection } from "./document-scene";
import { findObject, isObjectLocked } from "./group-tree";
import { OBJECT_TYPES } from "./canvas.zod";
import { borderRadiusClipPath } from "./shape-registry";
import { sectionOfObject, toStoreTop } from "../editor/card-sections";
import { CARD_SECTIONS } from "../editor/editor-canvas-schema";
import { shouldIgnoreEditorShortcut } from "../editor/keyboard-guard";
import { useEditorCanvasRuntimeStore } from "../../stores/editor-canvas-runtime-store";
import { useEditorCanvasStore } from "../../stores/editor-canvas-store";
import type { SerializedObject } from "./canvas.zod";

const MIN_CROP_EDGE = 24;

function clampBorderRadius(
  radius: number,
  width: number,
  height: number,
): number {
  return Math.max(0, Math.min(radius, Math.floor(Math.min(width, height) / 2)));
}

export type CropTargetKind = "image";

export function cropTargetKind(
  obj: SerializedObject | null | undefined,
): CropTargetKind | null {
  if (!obj || obj.props.locked) return null;
  if (obj.props.type === OBJECT_TYPES.image) return "image";
  return null;
}

export function startCropTarget(
  targetId: string,
  _kind: CropTargetKind,
  onCrop: (crop: GalleryCropCommit) => void,
): void {
  const found = findFabricImageById(targetId);
  if (!found) return;
  enterGalleryCropMode(found.canvas, found.image, onCrop, () => {});
}

export function resetCropTarget(
  targetId: string,
  _kind: CropTargetKind,
): boolean {
  if (useEditorCanvasRuntimeStore.getState().readOnly) return false;
  const store = useEditorCanvasStore.getState();
  if (isObjectLocked(store.objects, targetId)) return false;
  const obj = findObject(store.objects, targetId);
  if (!obj || obj.props.type !== OBJECT_TYPES.image) return false;
  store.pushHistory();
  store.updateObject(targetId, {
    cropX: 0,
    cropY: 0,
    height: obj.props.naturalHeight,
    width: obj.props.naturalWidth,
  });
  return true;
}

export function getFabricCanvas(): Canvas | undefined {
  return useEditorCanvasRuntimeStore.getState().canvas ?? undefined;
}

export function findFabricImageById(id: string):
  | {
      canvas: Canvas;
      image: FabricImage<
        Partial<ImageProps>,
        SerializedImageProps,
        ObjectEvents
      >;
    }
  | undefined {
  const canvas = getFabricCanvas();
  if (!canvas) return undefined;
  const objects: FabricImage<
    Partial<ImageProps>,
    SerializedImageProps,
    ObjectEvents
  >[] = canvas
    .getObjects()
    .filter(
      (
        o,
      ): o is FabricImage<
        Partial<ImageProps>,
        SerializedImageProps,
        ObjectEvents
      > => o instanceof FabricImage,
    );
  for (const obj of objects) {
    if (obj.get("data-id") === id) {
      return { canvas, image: obj };
    }
  }
  return undefined;
}

type GalleryCropCommit = {
  borderRadius: number;
  cropX: number;
  cropY: number;
  height: number;
  left: number;
  scaleX: number;
  scaleY: number;
  top: number;
  width: number;
};

function cropCommitPosition(
  target: FabricImage<Partial<ImageProps>, SerializedImageProps, ObjectEvents>,
  objectId: string,
  canvas: Canvas,
): {
  left: number;
  top: number;
} {
  const origin = target.getXY();
  const storeObject = findObject(
    useEditorCanvasStore.getState().objects,
    objectId,
  );
  const section =
    getCanvasCoordinateSection(canvas) ??
    (storeObject ? sectionOfObject(storeObject) : CARD_SECTIONS.front);
  return { left: origin.x, top: toStoreTop(origin.y, section) };
}

export function enterGalleryCropMode(
  canvas: Canvas,
  target: FabricImage<Partial<ImageProps>, SerializedImageProps, ObjectEvents>,
  onCommit: (crop: GalleryCropCommit) => void,
  onCancel: () => void,
): void {
  const objectId: unknown = target.get("data-id");
  if (
    typeof objectId !== "string" ||
    useEditorCanvasRuntimeStore.getState().readOnly ||
    isObjectLocked(useEditorCanvasStore.getState().objects, objectId) ||
    canvas.disposed ||
    canvas.destroyed ||
    target.canvas !== canvas ||
    useEditorCanvasRuntimeStore.getState().cropSession !== null
  ) {
    return;
  }

  const snapshot = {
    controls: target.controls,
    cropX: target.cropX,
    cropY: target.cropY,
    height: target.height,
    left: target.left,
    padding: target.padding,
    scaleX: target.scaleX,
    scaleY: target.scaleY,
    top: target.top,
    width: target.width,
  };

  target.padding = 0;
  target.controls = createImageCroppingControls();
  target.setCoords();
  const stopGhost = target.on("before:render", ({ ctx }) => {
    const element = target.getElement();
    const x = -target.width / 2 - target.cropX;
    const y = -target.height / 2 - target.cropY;
    ctx.save();
    ctx.globalAlpha *= 0.5;
    ctx.drawImage(element, x, y);
    ctx.strokeStyle = target.borderColor;
    ctx.lineWidth = target.borderScaleFactor / target.scaleX;
    ctx.strokeRect(x, y, element.width, element.height);
    ctx.restore();
  });
  const stopDragging = target.on("moving", ({ transform }) => {
    const { original } = transform;
    const matrix = target.calcOwnMatrix();
    const delta = new Point(
      target.left - original.left,
      target.top - original.top,
    ).transform(util.invertTransform(matrix), true);
    const cropX = original.cropX ?? 0;
    const cropY = original.cropY ?? 0;
    const element = target.getElement();
    const nextX = Math.max(
      0,
      Math.min(cropX + delta.x, element.width - target.width),
    );
    const nextY = Math.max(
      0,
      Math.min(cropY + delta.y, element.height - target.height),
    );
    const offset = new Point(nextX - cropX, nextY - cropY).transform(
      matrix,
      true,
    );
    target.set({
      cropX: nextX,
      cropY: nextY,
      left: original.left + offset.x,
      top: original.top + offset.y,
    });
    target.setCoords();
  });

  const radius = target.clipPath instanceof Rect ? target.clipPath.rx : 0;
  if (radius > 0) {
    target.set({ clipPath: undefined });
  }

  canvas.requestRenderAll();

  let finished = false;
  const exit = () => {
    if (finished) return false;
    finished = true;
    target.controls = snapshot.controls;
    target.padding = snapshot.padding;
    stopDragging();
    stopGhost();
    target.setCoords();
    const runtime = useEditorCanvasRuntimeStore.getState();
    if (runtime.cropSession?.cancel === cancel) runtime.setCropSession(null);
    window.removeEventListener("keydown", onKeyDown, true);
    canvas.off("mouse:down", onOutsidePointerDown);
    canvas.requestRenderAll();
    return true;
  };

  const commit = () => {
    if (
      canvas.disposed ||
      canvas.destroyed ||
      !canvas.getObjects().includes(target)
    ) {
      cancel();
      return;
    }
    if (!exit()) return;
    const element = target.getElement();
    const naturalWidth =
      element instanceof HTMLImageElement
        ? element.naturalWidth
        : Number.POSITIVE_INFINITY;
    const naturalHeight =
      element instanceof HTMLImageElement
        ? element.naturalHeight
        : Number.POSITIVE_INFINITY;
    const width = Math.max(MIN_CROP_EDGE, target.width);
    const height = Math.max(MIN_CROP_EDGE, target.height);
    const position = cropCommitPosition(target, objectId, canvas);
    onCommit({
      borderRadius: clampBorderRadius(radius, width, height),
      cropX: Math.max(0, Math.min(target.cropX, naturalWidth - width)),
      cropY: Math.max(0, Math.min(target.cropY, naturalHeight - height)),
      height,
      left: position.left,
      scaleX: target.scaleX,
      scaleY: target.scaleY,
      top: position.top,
      width,
    });
  };

  const cancel = () => {
    if (!exit()) return;
    target.set({
      clipPath: borderRadiusClipPath(radius, snapshot.width, snapshot.height),
      cropX: snapshot.cropX,
      cropY: snapshot.cropY,
      height: snapshot.height,
      left: snapshot.left,
      scaleX: snapshot.scaleX,
      scaleY: snapshot.scaleY,
      top: snapshot.top,
      width: snapshot.width,
    });
    target.setCoords();
    canvas.requestRenderAll();
    onCancel();
  };

  const onOutsidePointerDown = (event: TPointerEventInfo) => {
    if (event.target !== target) commit();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (shouldIgnoreEditorShortcut(event)) return;
    if (event.key === "Escape") {
      cancel();
    } else if (event.key === "Enter") {
      commit();
    }
  };

  useEditorCanvasRuntimeStore
    .getState()
    .setCropSession({ canvas, objectId, cancel });
  window.addEventListener("keydown", onKeyDown, true);
  canvas.on("mouse:down", onOutsidePointerDown);
}

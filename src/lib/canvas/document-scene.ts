import * as fabric from "fabric";
import { resizeCanvasBitmap } from "./canvas-bitmap";
import { displayScaleForWidth } from "./display-scale";
import { rememberObjectBounds } from "./group-geometry";
import type { CardSection } from "../editor/editor-canvas-schema";
import {
  computeContentHeight,
  FRONT_HEIGHT,
  overlapsCardWidth,
} from "./layout";

const coordinateSections = new WeakMap<fabric.StaticCanvas, CardSection>();
export function setCanvasCoordinateSection(
  canvas: fabric.StaticCanvas,
  section: CardSection,
): void {
  coordinateSections.set(canvas, section);
}
export function getCanvasCoordinateSection(
  canvas: fabric.StaticCanvas,
): CardSection | undefined {
  return coordinateSections.get(canvas);
}
function documentSceneHeight(canvas: fabric.StaticCanvas): number {
  let bottom = FRONT_HEIGHT;
  const walk = (object: fabric.FabricObject) => {
    const bounds = object.getBoundingRect();
    const props: unknown = object.get("data-props");
    if (typeof props === "object" && props !== null)
      rememberObjectBounds(props, bounds);
    const scaling = object.shadow?.nonScaling
      ? { x: 1, y: 1 }
      : object.getObjectScaling();
    if (
      Number.isFinite(bounds.top + bounds.height) &&
      overlapsCardWidth(bounds, {
        shadow: object.shadow,
        scaleX: scaling.x,
        scaleY: scaling.y,
      })
    )
      bottom = Math.max(
        bottom,
        bounds.top +
          bounds.height +
          (object.shadow
            ? Math.max(0, object.shadow.offsetY + object.shadow.blur * 2) *
              (object.shadow.nonScaling ? 1 : object.getObjectScaling().y)
            : 0),
      );
    if (object instanceof fabric.Group) object.getObjects().forEach(walk);
  };
  canvas.getObjects().forEach(walk);
  return FRONT_HEIGHT + computeContentHeight([], bottom);
}

export function refreshCanvasTextLayout(canvas: fabric.StaticCanvas): void {
  fabric.cache.clearFontCache();
  const walk = (object: fabric.FabricObject) => {
    if (object instanceof fabric.Textbox) {
      object.initDimensions();
      object.setCoords();
    }
    if (object instanceof fabric.Group) {
      object.getObjects().forEach(walk);
      object.triggerLayout();
      object.setCoords();
    }
  };
  canvas.getObjects().forEach(walk);
  canvas.requestRenderAll();
}

export function canvasDisplayScale(canvas: fabric.StaticCanvas): number {
  return displayScaleForWidth(
    canvas.getElement().getBoundingClientRect().width,
  );
}

export function syncDocumentHeight(canvas: fabric.StaticCanvas): number {
  const height = resizeCanvasBitmap(canvas, documentSceneHeight(canvas));
  canvas.calcViewportBoundaries();
  return height;
}

export function cardSceneHeight(
  objects: Parameters<typeof computeContentHeight>[0],
): number {
  return FRONT_HEIGHT + computeContentHeight(objects);
}

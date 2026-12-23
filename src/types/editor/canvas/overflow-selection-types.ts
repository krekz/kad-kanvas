import type * as fabric from "fabric";

export type OverflowSelection = {
  canvas: fabric.Canvas;
  ids: string[];
  bounds: ReturnType<fabric.FabricObject["getBoundingRect"]>;
};

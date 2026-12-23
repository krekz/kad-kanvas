import { Polyline, util } from "fabric";
import {
  DEFAULT_ERASER_SETTINGS,
  DEFAULT_STROKE_HARDNESS,
  type DrawingCut,
  drawingStrokeLayers,
} from "./canvas.zod";

export class DrawingPolyline extends Polyline {
  private cuts: readonly DrawingCut[] | undefined;
  private previewCut: DrawingCut | null = null;
  private hardness = DEFAULT_STROKE_HARDNESS;

  setHardness(hardness = DEFAULT_STROKE_HARDNESS) {
    if (hardness === this.hardness) return;
    this.hardness = hardness;
    this.set("dirty", true);
  }

  setCuts(cuts: readonly DrawingCut[] | undefined) {
    if (cuts === this.cuts) return;
    this.cuts = cuts;
    this.set("dirty", true);
  }

  setPreviewCut(cut: DrawingCut | null) {
    this.previewCut = cut;
    this.set("dirty", true);
  }

  isCompletelyErased() {
    const width = this.width + this.strokeWidth;
    const height = this.height + this.strokeWidth;
    const scale = Math.min(1, 1024 / Math.max(width, height));
    const canvas = util.createCanvasElement();
    canvas.width = Math.ceil(width * scale) + 2;
    canvas.height = Math.ceil(height * scale) + 2;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return false;
    context.translate(canvas.width / 2, canvas.height / 2);
    context.scale(scale, scale);
    this._render(context);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let index = 3; index < pixels.length; index += 4) {
      if (pixels[index]) return false;
    }
    return true;
  }

  override _render(context: CanvasRenderingContext2D) {
    super._render(context);
    for (const cut of this.cuts ?? []) this.renderCut(context, cut);
    if (this.previewCut) this.renderCut(context, this.previewCut);
  }

  private renderCut(context: CanvasRenderingContext2D, cut: DrawingCut) {
    if (cut.points.length === 0) return;
    const first = cut.points[0];
    context.save();
    context.transform(...cut.matrix);
    context.globalCompositeOperation = "destination-out";
    context.fillStyle = "#000";
    context.strokeStyle = "#000";
    context.lineCap = "round";
    context.lineJoin = "round";
    const layers = drawingStrokeLayers(
      cut.width ?? DEFAULT_ERASER_SETTINGS.width,
      cut.hardness,
    );
    if (cut.points.length === 1) {
      for (const layer of layers) {
        context.beginPath();
        context.globalAlpha = layer.opacity;
        context.arc(first.x, first.y, layer.width / 2, 0, Math.PI * 2);
        context.fill();
      }
    } else {
      context.beginPath();
      context.moveTo(first.x, first.y);
      for (const point of cut.points.slice(1)) context.lineTo(point.x, point.y);
      for (const layer of layers) {
        context.globalAlpha = layer.opacity;
        context.lineWidth = layer.width;
        context.stroke();
      }
    }
    context.restore();
  }

  override needsItsOwnCache() {
    return (
      Boolean(this.previewCut || this.cuts?.length) ||
      this.hardness < DEFAULT_STROKE_HARDNESS ||
      super.needsItsOwnCache()
    );
  }

  override _renderStroke(context: CanvasRenderingContext2D) {
    if (this.hardness === DEFAULT_STROKE_HARDNESS) {
      super._renderStroke(context);
      return;
    }
    context.save();
    if (this.shadow && !this.shadow.affectStroke) this._removeShadow(context);
    this._setStrokeStyles(context, this);
    const opacity = context.globalAlpha;
    for (const layer of drawingStrokeLayers(this.strokeWidth, this.hardness)) {
      context.globalAlpha = opacity * layer.opacity;
      context.lineWidth = layer.width;
      context.stroke();
    }
    context.restore();
  }
}

import { create } from "zustand";
import {
  DEFAULT_ERASER_SETTINGS,
  DEFAULT_STROKE_HARDNESS,
  type DrawingEraserSettings,
} from "../lib/canvas/canvas.zod";

export type DrawingTool = "Pencil" | "Eraser";

export const useEditorDrawingStore = create<{
  mode: "closed" | "picker" | "drawing";
  tool: DrawingTool;
  color: string;
  eraser: DrawingEraserSettings;
  hardness: number;
  opacity: number;
  width: number;
}>(() => ({
  mode: "closed",
  tool: "Pencil",
  color: "#742f42",
  eraser: DEFAULT_ERASER_SETTINGS,
  hardness: DEFAULT_STROKE_HARDNESS,
  opacity: 0.78,
  width: 2,
}));

import { createContext, useContext } from "react";
import type { useFabricCanvas } from "@/hooks/editor/canvas/use-fabric-canvas";
import type { useOverflowSelection } from "@/hooks/editor/canvas/use-overflow-selection";
import type { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { displayBackgroundImage } from "@/lib/canvas/layout";

export interface EditorCanvasContextValue {
  sharedCanvas: ReturnType<typeof useFabricCanvas>;
  selection: ReturnType<typeof useOverflowSelection>;
  workspace: { horizontal: number; top: number; bottom: number };
  zoom: number;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  frontSectionRef: React.RefObject<HTMLElement | null>;
  contentSectionRef: React.RefObject<HTMLElement | null>;
  onViewportReady: (element: HTMLElement | null) => void;
}

export const EditorCanvasContext =
  createContext<EditorCanvasContextValue | null>(null);

export function useEditorCanvasContext(): EditorCanvasContextValue {
  const value = useContext(EditorCanvasContext);
  if (!value) {
    throw new Error("useEditorCanvasContext must be used within EditorCanvas");
  }
  return value;
}

export type CanvasBackground = ReturnType<typeof displayBackgroundImage>;
export type CanvasSectionsValue = ReturnType<
  typeof useEditorCanvasStore.getState
>["sections"];

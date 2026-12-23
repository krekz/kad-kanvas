import { canvasDocumentState } from "./canvas-document";
import { useEditorCanvasRuntimeStore } from "../../stores/editor-canvas-runtime-store";
import {
  navbarStyleSnapshot,
  useNavbarStyleStore,
} from "../../stores/navbar-style-store";
import type { CanvasData } from "../canvas/canvas.zod";
import { useEditorCanvasStore } from "../../stores/editor-canvas-store";

export function toCanvasSnapshot(): CanvasData {
  const canvas = useEditorCanvasStore.getState();
  const snapshot: CanvasData = {
    backgroundImage: canvas.backgroundImage,
    objects: canvas.objects,
  };
  if (canvas.sections !== undefined) snapshot.sections = canvas.sections;
  snapshot.navbarStyle = navbarStyleSnapshot();
  return snapshot;
}

export function writeCanvasState(data: CanvasData, cardId?: string) {
  useEditorCanvasRuntimeStore.getState().cancelCropSession();
  useEditorCanvasStore.setState({
    ...canvasDocumentState({ ...data, cardId }),
    history: { future: [], past: [] },
  });
  useNavbarStyleStore.getState().loadNavbarStyle(data.navbarStyle);
}

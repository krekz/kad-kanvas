import { type Canvas, type FabricObject, Group, Textbox } from "fabric";
import type { CanvasInteraction } from "./canvas-interaction";
import { getCanvasCoordinateSection } from "./document-scene";
import { CARD_SECTIONS } from "../editor/editor-canvas-schema";
import { useEditorCanvasRuntimeStore } from "../../stores/editor-canvas-runtime-store";
import { useEditorCanvasStore } from "../../stores/editor-canvas-store";

export function applyCanvasReadOnly(
  canvas: Canvas,
  readOnly: boolean,
  interaction: CanvasInteraction,
  handMode = false,
): void {
  if (canvas.disposed || canvas.destroyed) return;
  const passive = readOnly || handMode;
  if (passive) {
    useEditorCanvasRuntimeStore.getState().cancelCropSession(canvas);
    const finishText = (object: FabricObject) => {
      if (object instanceof Textbox && object.isEditing) object.exitEditing();
      if (object instanceof Group) object.getObjects().forEach(finishText);
    };
    canvas.getObjects().forEach(finishText);
    if (canvas._currentTransform) canvas.endCurrentTransform();
    interaction.endTextEditing();
    interaction.endInteraction();
    if (readOnly) {
      canvas.discardActiveObject();
      const store = useEditorCanvasStore.getState();
      store.setEditingGroup(null);
      store.selectObject(null);
      store.setMultiSelected([]);
      interaction.reconcileCanvasSection(canvas, {
        cropSessionId: null,
        editingGroupId: null,
        multiSelectedIds: [],
        selectedObjectId: null,
        section: getCanvasCoordinateSection(canvas) ?? CARD_SECTIONS.front,
        storeObjects: store.objects,
      });
    }
  }
  canvas.selection = !passive;
  canvas.skipTargetFind = passive;
  canvas.allowTouchScrolling = passive;
  canvas.upperCanvasEl.style.pointerEvents = passive ? "none" : "auto";
  canvas.upperCanvasEl.style.touchAction = passive ? "pan-y" : "none";
  canvas.lowerCanvasEl.style.touchAction = passive ? "pan-y" : "none";
  if (passive) {
    canvas.clearContext(canvas.contextTop);
    canvas.requestRenderAll();
  }
}

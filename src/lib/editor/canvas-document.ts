import type { CanvasData } from "../canvas/canvas.zod";
import { CARD_SECTIONS, type CardSection } from "./editor-canvas-schema";

type CanvasDocument = {
  activeSection?: CardSection | undefined;
  backgroundImage: CanvasData["backgroundImage"];
  cardId?: string | undefined;
  objects: CanvasData["objects"];
  sections?: CanvasData["sections"];
};

export function canvasDocumentState(document: CanvasDocument) {
  return {
    activeSection: document.activeSection ?? CARD_SECTIONS.front,
    backgroundImage: document.backgroundImage,
    editingGroupId: null,
    isTransforming: false,
    ...(document.cardId !== undefined ? { loadedCardId: document.cardId } : {}),
    multiSelectedIds: [],
    objects: document.objects,
    sections: document.sections,
    selectedObjectId: null,
  };
}

export function sameSnapshotObject(
  previous: CanvasData["objects"][number],
  current: CanvasData["objects"][number],
) {
  return (
    previous === current || JSON.stringify(previous) === JSON.stringify(current)
  );
}

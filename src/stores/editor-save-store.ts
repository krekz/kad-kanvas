import { create } from "zustand";
import type { SaveStatusKind } from "@/components/editor/toolbar/SaveStatus";

interface EditorSaveStore {
  saveStatus: SaveStatusKind;
  isDirty: boolean;
  conflict: boolean;
  canvasInvalid: boolean;
}

export const useEditorSaveStore = create<EditorSaveStore>()(() => ({
  saveStatus: "saved",
  isDirty: false,
  conflict: false,
  canvasInvalid: false,
}));

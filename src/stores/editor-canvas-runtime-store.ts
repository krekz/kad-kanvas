import type { Canvas } from "fabric";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface CropSession {
  canvas: Canvas;
  objectId: string;
  cancel: () => void;
}

interface RuntimeStore {
  canvas: Canvas | null;
  setCanvas: (canvas: Canvas | null) => void;
  zoom: number;
  setZoom: (zoom: number) => void;
  triggerZoom: ((zoom: number) => void) | null;
  setTriggerZoom: (fn: ((zoom: number) => void) | null) => void;
  readOnly: boolean;
  setReadOnly: (value: boolean) => void;
  cropSession: CropSession | null;
  cancelCropSession: (canvas?: Canvas) => void;
  setCropSession: (session: CropSession | null) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setTriggerCrop: (fn: (() => void) | null) => void;
  snapEnabled: boolean;
  triggerCrop: (() => void) | null;
  transformAnnouncement: string;
  setTransformAnnouncement: (message: string) => void;
}

export const ZOOM_MIN = 0.25;
export const ZOOM_MAX = 2;
export const ZOOM_STEP = 0.25;

export function clampZoom(zoom: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));
}

export const useEditorCanvasRuntimeStore = create<RuntimeStore>()(
  persist(
    (set, get) => ({
      setCanvas: (canvas) => set({ canvas }),
      canvas: null,
      setZoom: (zoom) => set({ zoom: clampZoom(zoom) }),
      zoom: 1,
      triggerZoom: null,
      setTriggerZoom: (triggerZoom) => set({ triggerZoom }),
      readOnly: false,
      setReadOnly: (readOnly) => set({ readOnly }),
      cropSession: null,
      cancelCropSession: (canvas) => {
        const session = get().cropSession;
        if (session && (!canvas || session.canvas === canvas)) session.cancel();
      },
      setCropSession: (session) => set({ cropSession: session }),
      setSnapEnabled: (enabled) => set({ snapEnabled: enabled }),
      setTriggerCrop: (fn) => set({ triggerCrop: fn }),
      snapEnabled: true,
      triggerCrop: null,
      transformAnnouncement: "",
      setTransformAnnouncement: (transformAnnouncement) =>
        set({ transformAnnouncement }),
    }),
    {
      name: "kad-kanvas-editor-zoom",
      partialize: (state) => ({ zoom: state.zoom }),
    },
  ),
);

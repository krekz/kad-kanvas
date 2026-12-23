import * as fabric from "fabric";
import { useEffect, useRef, useState } from "react";
import { resizeCanvasBitmap } from "@/lib/canvas/canvas-bitmap";
import {
  createFabricObject,
  ensureFontsForObjects,
} from "@/lib/canvas/canvas-hook-helpers";
import type { CanvasLoadState } from "@/lib/canvas/canvas-interaction";
import {
  hasCountdownObject,
  startCountdownTicker,
} from "@/lib/canvas/countdown";
import {
  refreshCanvasTextLayout,
  syncDocumentHeight,
} from "@/lib/canvas/document-scene";
import { enforceCanvasImageBudget } from "@/lib/canvas/image-resources";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "@/lib/canvas/layout";
import { MAX_DOCUMENT_HEIGHT } from "@/lib/canvas/canvas.zod";

function subscribeImageLoads(
  object: fabric.FabricObject,
  rerender: () => void,
) {
  const listeners: HTMLImageElement[] = [];
  const walk = (current: fabric.FabricObject) => {
    if (current instanceof fabric.FabricImage) {
      const image = current.getElement();
      if (!(image instanceof HTMLImageElement)) return;
      if (image.complete && image.naturalWidth > 0) rerender();
      else {
        image.addEventListener("load", rerender);
        listeners.push(image);
      }
    } else if (current instanceof fabric.Group)
      current.getObjects().forEach(walk);
  };
  walk(object);
  return {
    dispose: () => {
      for (const image of listeners)
        image.removeEventListener("load", rerender);
    },
  };
}

function subscribeSceneHeight(
  canvas: fabric.StaticCanvas,
  onHeight: (height: number) => void,
  onLimit: () => void,
): () => void {
  const update = () => {
    onHeight(syncDocumentHeight(canvas));
    canvas.renderAll();
  };
  const stop = canvas.on("editor:resource", update);
  const stopLimit = canvas.on("editor:render-limit", onLimit);
  const fontsLoaded = () => {
    refreshCanvasTextLayout(canvas);
    update();
  };
  document.fonts.addEventListener("loadingdone", fontsLoaded);
  onHeight(syncDocumentHeight(canvas));
  return () => {
    stop();
    stopLimit();
    document.fonts.removeEventListener("loadingdone", fontsLoaded);
  };
}

export function usePreviewCanvas({
  eventDate,
  height,
  objects,
}: {
  eventDate?: Date | string | null | undefined;
  height: number;
  objects: SerializedObject[];
}) {
  const [attempt, setAttempt] = useState(0);
  const [reportedState, setReportedState] = useState<{
    objects: SerializedObject[];
    attempt: number;
    state: CanvasLoadState;
  }>({ objects, attempt: 0, state: { phase: "loading" } });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasInstanceRef = useRef<fabric.StaticCanvas | null>(null);
  const [renderedHeight, setRenderedHeight] = useState(height);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    let cancelled = false;
    const report = (state: CanvasLoadState) => {
      if (!cancelled) setReportedState({ objects, attempt, state });
    };
    let canvas: fabric.StaticCanvas | null = null;
    let stopTicker: (() => void) | undefined;
    const onRenderLimit = () =>
      report({
        phase: "error",
        message: "This card exceeds the supported rendering height.",
      });
    let stopHeightTracking: (() => void) | undefined;
    const imageDisposers: (() => void)[] = [];

    void ensureFontsForObjects(objects).then((loaded) => {
      if (cancelled) return;
      if (!loaded) {
        report({ phase: "error", message: "Fonts could not be loaded." });
        return;
      }
      report({ phase: "ready", objects });

      canvas = new fabric.StaticCanvas(el, {
        enableRetinaScaling: false,
        height: Math.min(MAX_DOCUMENT_HEIGHT, FRONT_HEIGHT * 2),
        preserveObjectStacking: true,
        renderOnAddRemove: false,
        width: CANVAS_WIDTH,
      });
      resizeCanvasBitmap(canvas, canvas.height);
      Object.assign(el, { _fabricCanvas: canvas });
      canvasInstanceRef.current = canvas;

      for (const obj of objects) {
        const fo = createFabricObject(obj);
        if (!fo) continue;
        canvas.add(fo);
        const images = subscribeImageLoads(fo, () => {
          if (!cancelled) canvas?.requestRenderAll();
        });
        imageDisposers.push(images.dispose);
      }

      enforceCanvasImageBudget(canvas);
      stopHeightTracking = subscribeSceneHeight(
        canvas,
        (next) => {
          if (!cancelled)
            setRenderedHeight((previous) =>
              previous === next ? previous : next,
            );
        },
        onRenderLimit,
      );
      canvas.requestRenderAll();

      if (canvas.getObjects().some(hasCountdownObject)) {
        stopTicker = startCountdownTicker([canvas], eventDate);
      }
    });

    return () => {
      cancelled = true;
      stopTicker?.();
      stopHeightTracking?.();
      for (const dispose of imageDisposers) dispose();
      canvasInstanceRef.current = null;
      void canvas?.dispose();
    };
  }, [attempt, objects, height, eventDate]);

  return {
    canvasInstanceRef,
    canvasRef,
    containerRef,
    renderedHeight,
    state:
      reportedState.objects === objects && reportedState.attempt === attempt
        ? reportedState.state
        : ({ phase: "loading" } satisfies CanvasLoadState),
    retry: () => setAttempt((value) => value + 1),
  };
}

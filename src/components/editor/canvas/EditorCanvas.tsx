import type { ReactNode } from "react";
import { useRef, useSyncExternalStore } from "react";
import { CanvasContextMenu } from "@/components/editor/canvas/context-menu/CanvasContextMenu";
import { EditorCanvasWorkspace } from "@/components/editor/canvas/EditorCanvasWorkspace";
import { MoveToCardButton } from "@/components/editor/canvas/MoveToCardButton";
import { OverflowSelectionOverlay } from "@/components/editor/canvas/OverflowSelectionOverlay";
import { EditorCanvasContext } from "./editor-canvas-context";
import { ShortcutHelpButton } from "@/components/editor/shortcuts/ShortcutHelpButton";
import { useAutoFocusCanvas } from "@/hooks/editor/canvas/use-auto-focus-canvas";
import { useCanvasViewport } from "@/hooks/editor/canvas/use-canvas-viewport";
import { useCountdownTicker } from "@/hooks/editor/canvas/use-countdown-ticker";
import { useFabricCanvas } from "@/hooks/editor/canvas/use-fabric-canvas";
import { useOverflowSelection } from "@/hooks/editor/canvas/use-overflow-selection";
import { hasCountdownProps } from "@/lib/canvas/countdown";
import { setEditorViewport } from "@/lib/editor/editor-viewport";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

const mobileCanvasQuery = "(max-width: 767px)";

function subscribeMobileCanvas(onChange: () => void) {
  const media = window.matchMedia(mobileCanvasQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function mobileCanvasSnapshot() {
  return window.matchMedia(mobileCanvasQuery).matches;
}

export function EditorCanvas({
  eventDate,
  navbar,
}: {
  eventDate: Date | string;
  navbar: ReactNode;
}) {
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const isMobile = useSyncExternalStore(
    subscribeMobileCanvas,
    mobileCanvasSnapshot,
    () => false,
  );
  const objects = useEditorCanvasStore((s) => s.objects);

  const scrollRef = useRef<HTMLElement>(null);
  const frontSectionRef = useRef<HTMLElement>(null);
  const contentSectionRef = useRef<HTMLElement>(null);
  const hasCountdown = objects.some(hasCountdownProps);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sharedCanvas = useFabricCanvas({
    canvasRef,
    containerRef: scrollRef,
    readOnly,
    isMobile,
  });
  const { handMode: canvasHandMode, sceneHeight } = sharedCanvas;
  const selection = useOverflowSelection(sharedCanvas.canvas);
  const selectionLocked =
    selection?.ids.some((id) => {
      const object = objects.find((o) => o.id === id);
      return object?.props.locked === true;
    }) ?? false;
  const { reveal, workspace, zoom } = useCanvasViewport({
    canvas: sharedCanvas.canvas,
    sceneHeight,
    selection,
    viewportRef: scrollRef,
  });
  useCountdownTicker(sharedCanvas.canvas, eventDate, hasCountdown);
  useAutoFocusCanvas({
    contentSectionRef,
    frontSectionRef,
    scrollContainerRef: scrollRef,
  });
  return (
    <CanvasContextMenu readOnly={readOnly || canvasHandMode}>
      <EditorCanvasContext.Provider
        value={{
          sharedCanvas,
          selection,
          workspace,
          zoom,
          canvasRef,
          frontSectionRef,
          contentSectionRef,
          onViewportReady: (element) => {
            scrollRef.current = element;
            setEditorViewport(element);
          },
        }}
      >
        <EditorCanvasWorkspace navbar={navbar} />
      </EditorCanvasContext.Provider>
      <OverflowSelectionOverlay
        canvas={sharedCanvas.canvas}
        viewport={scrollRef}
      />
      {selection && !readOnly && (
        <MoveToCardButton
          canvas={sharedCanvas.canvas}
          onReveal={reveal}
          sceneHeight={sceneHeight}
          selection={selection}
          selectionLocked={selectionLocked}
        />
      )}
      <ShortcutHelpButton />
    </CanvasContextMenu>
  );
}

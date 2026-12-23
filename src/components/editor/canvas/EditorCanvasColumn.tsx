import { DrawingSurface } from "@/components/editor/canvas/DrawingSurface";
import { SectionFrame } from "@/components/editor/canvas/SectionFrame";
import { useEditorCanvasContext } from "./editor-canvas-context";
import { CARD_SECTIONS } from "@/lib/editor/editor-canvas-schema";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import {
  CANVAS_WIDTH,
  displayBackgroundImage,
  FRONT_HEIGHT,
} from "@/lib/canvas/layout";
import type { ReactNode } from "react";

export function EditorCanvasColumn({
  drawing,
  navbar,
}: {
  drawing: boolean;
  navbar: ReactNode;
}) {
  const { sharedCanvas, canvasRef, frontSectionRef, contentSectionRef, zoom } =
    useEditorCanvasContext();
  const activeSection = useEditorCanvasStore((s) => s.activeSection);
  const backgroundImage = useEditorCanvasStore((s) => s.backgroundImage);
  const sections = useEditorCanvasStore((s) => s.sections);
  const sceneHeight = sharedCanvas.sceneHeight;
  const background = displayBackgroundImage(backgroundImage, sections);
  const contentBg = background.content;
  const contentColor = sections?.content?.color;
  const keepBackdropInContent =
    contentColor || sections?.front?.imageVisible === false;

  return (
    <section
      aria-label="Canvas column"
      className="relative mx-auto shrink-0"
      data-editor-canvas-column
      style={{ width: CANVAS_WIDTH }}
    >
      {(contentBg || contentColor) && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: contentColor,
            clipPath: "inset(0)",
            top: keepBackdropInContent ? FRONT_HEIGHT : undefined,
          }}
        >
          <div
            className="sticky top-0 w-full"
            style={{
              height: `calc(100vh / min(1, 100cqw / ${CANVAS_WIDTH}px) / ${zoom})`,
              backgroundImage: contentBg ? `url(${contentBg})` : undefined,
              backgroundPosition: "center top",
              backgroundRepeat: "no-repeat",
              backgroundSize: "100% 100%",
            }}
          />
        </div>
      )}
      <div
        className="absolute inset-x-0 top-0 z-10"
        style={{ height: sceneHeight }}
      >
        <canvas
          aria-label="Invitation design canvas"
          data-editor-canvas
          ref={canvasRef}
        />
        {drawing && <DrawingSurface height={sceneHeight} />}
      </div>
      <SectionFrame
        active={activeSection === CARD_SECTIONS.front}
        ariaLabel="Front card section"
        bg={background.front}
        color={sections?.front?.color}
        height={FRONT_HEIGHT}
        loadState={sharedCanvas.state}
        onRetry={sharedCanvas.retry}
        pendingBoxes={sharedCanvas.pendingBoxes}
        sectionRef={frontSectionRef}
        sectionTop={0}
      />
      <SectionFrame
        active={activeSection === CARD_SECTIONS.content}
        ariaLabel="Content card section"
        height={sceneHeight - FRONT_HEIGHT}
        loadState={sharedCanvas.state}
        onRetry={sharedCanvas.retry}
        pendingBoxes={sharedCanvas.pendingBoxes}
        sectionRef={contentSectionRef}
        sectionTop={FRONT_HEIGHT}
      />
      {navbar}
    </section>
  );
}

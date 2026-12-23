import { CardBackdrop } from "./CardBackdrop";
import { PreviewCanvas } from "./PreviewCanvas";
import { cardSceneHeight } from "@/lib/canvas/document-scene";
import type { CanvasData } from "@/lib/canvas/canvas.zod";
import { displayBackgroundImage, FRONT_HEIGHT } from "@/lib/canvas/layout";

export function CardDocumentPreview({
  canvas,
  eventDate,
  publicView = false,
}: {
  canvas: Pick<CanvasData, "backgroundImage" | "objects" | "sections">;
  eventDate: Date | string | null;
  publicView?: boolean;
}) {
  const { sections, objects } = canvas;
  const background = displayBackgroundImage(canvas.backgroundImage, sections);
  const contentColor = sections?.content?.color;
  const fixedBackdrop =
    publicView &&
    contentColor === undefined &&
    sections?.front?.imageVisible !== false;

  return (
    <>
      {fixedBackdrop && <CardBackdrop src={background.content} />}
      <PreviewCanvas
        backgroundColor={sections?.front?.color}
        bgImage={background.front}
        contentBackgroundColor={contentColor}
        contentBgImage={fixedBackdrop ? null : background.content}
        eventDate={eventDate}
        frontHeight={FRONT_HEIGHT}
        height={cardSceneHeight(objects)}
        objects={objects}
        stickyContentBackground={publicView && !fixedBackdrop}
      />
    </>
  );
}

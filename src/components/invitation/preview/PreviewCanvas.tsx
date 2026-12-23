import { Bone } from "@/components/ui/bone";
import { Skeleton } from "boneyard-js/react";
import { Button } from "@/components/ui/button";
import { usePreviewCanvas } from "@/hooks/invitation/preview/use-preview-canvas";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";
import { CANVAS_WIDTH } from "@/lib/canvas/layout";
import { renderableCanvasResourceIssue } from "@/lib/canvas/resource-issue";
import { SectionBackdrops } from "./SectionBackdrops";

const previewSkeleton = (
  <div aria-hidden="true" className="grid h-full content-start gap-3 p-4">
    <Bone className="h-6 w-1/3" />
    <Bone className="aspect-[4/5] w-full rounded-2xl" />
    <Bone className="mx-auto h-5 w-1/2" />
  </div>
);

export function PreviewCanvas({
  bgImage,
  backgroundColor,
  contentBackgroundColor,
  stickyContentBackground = false,
  eventDate,
  height,
  frontHeight,
  contentBgImage,
  objects,
}: {
  backgroundColor?: string | undefined;
  contentBackgroundColor?: string | undefined;
  stickyContentBackground?: boolean;
  bgImage?: string | null | undefined;
  eventDate?: Date | string | null | undefined;
  height: number;
  frontHeight?: number | undefined;
  contentBgImage?: string | null;
  objects: SerializedObject[];
}) {
  const resourceIssue = renderableCanvasResourceIssue(objects);
  const { canvasRef, containerRef, renderedHeight, state, retry } =
    usePreviewCanvas({
      eventDate,
      height,
      objects: resourceIssue ? [] : objects,
    });
  if (resourceIssue)
    return (
      <p className="p-4 text-sm" role="alert">
        {resourceIssue}
      </p>
    );
  return (
    <div
      className="relative mx-auto overflow-clip bg-contain bg-no-repeat"
      data-invitation-front=""
      ref={containerRef}
      style={{
        backgroundPosition: "center",
        backgroundSize: "cover",
        height: `calc(var(--canvas-scale, 1) * ${renderedHeight}px)`,
        width: `min(${CANVAS_WIDTH}px, 100%)`,
      }}
    >
      {state.phase === "loading" && (
        <Skeleton
          name="preview-canvas"
          loading
          fixture={previewSkeleton}
          className="absolute inset-0 z-20"
          fallback={previewSkeleton}
        >
          {previewSkeleton}
        </Skeleton>
      )}
      {state.phase === "error" && (
        <div
          className="absolute inset-x-3 top-3 z-20 rounded-xl border border-border bg-card p-3 text-sm shadow-md"
          role="alert"
        >
          {state.message}
          <Button
            className="ml-3"
            onClick={retry}
            type="button"
            variant="outline"
          >
            Retry
          </Button>
        </div>
      )}
      {frontHeight !== undefined && (
        <SectionBackdrops
          backgroundColor={backgroundColor}
          bgImage={bgImage}
          contentBackgroundColor={contentBackgroundColor}
          contentBgImage={contentBgImage}
          frontHeight={frontHeight}
          renderedHeight={renderedHeight}
          stickyContentBackground={stickyContentBackground}
        />
      )}
      <div
        className="absolute inset-0 origin-top-left"
        style={{
          transform: `var(--canvas-scale-val)`,
          width: `${CANVAS_WIDTH}px`,
        }}
      >
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}

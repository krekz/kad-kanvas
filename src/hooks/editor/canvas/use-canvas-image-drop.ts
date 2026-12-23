import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { assertValidImageFile, uploadImageFile } from "@/lib/image-validation";
import { imageListItemSchema, invalidateQueries } from "@/lib/api/queries";
import { renderableCanvasResourceIssue } from "@/lib/canvas/resource-issue";
import { computeContentHeight, FRONT_HEIGHT } from "@/lib/canvas/layout";
import {
  cascadeCenter,
  documentPointFromClient,
  dropSection,
} from "@/lib/editor/drop-position";
import {
  imageObjectForInsert,
  type InsertAsset,
} from "@/lib/editor/image-insert";
import { getEditorViewportCenterY } from "@/lib/editor/editor-viewport";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

function sceneHeightFor(objects: SerializedObject[]): number {
  return FRONT_HEIGHT + computeContentHeight(objects);
}

function hasFiles(types: readonly string[] | undefined): boolean {
  return !!types && (types.includes("Files") || types.includes("files"));
}

async function uploadValidatedImage(
  file: File,
): Promise<InsertAsset & { id: string }> {
  await assertValidImageFile(file, { allowSvg: true });
  return uploadImageFile(file, "image", imageListItemSchema);
}

export function useCanvasImageDrop({ enabled }: { enabled: boolean }) {
  const queryClient = useQueryClient();
  const [dragActive, setDragActive] = useState(false);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const busyRef = useRef(false);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    let depth = 0;

    const insertBatch = async (
      files: File[],
      center: { x: number; y: number },
      section: "front" | "content",
    ) => {
      if (busyRef.current) {
        toast.error("Finish uploading first");
        return;
      }
      busyRef.current = true;
      const inserted: SerializedObject[] = [];
      const finish = () => {
        busyRef.current = false;
        setBusyLabel(null);
      };
      try {
        const processFile = async (
          file: File,
          index: number,
        ): Promise<void> => {
          setBusyLabel(`Uploading ${index + 1} of ${files.length}…`);
          let asset: InsertAsset & { id: string };
          try {
            asset = await uploadValidatedImage(file);
          } catch (error) {
            toast.error(
              `${file.name}: ${error instanceof Error ? error.message : "Upload failed"}`,
            );
            return;
          }
          const store = useEditorCanvasStore.getState();
          const sceneHeight = sceneHeightFor(store.objects);
          const cascaded = cascadeCenter({ ...center, index });
          const obj = imageObjectForInsert({
            asset,
            centerX: cascaded.x,
            centerY: cascaded.y,
            section,
            sceneHeight,
          });
          const issue = renderableCanvasResourceIssue([
            ...store.objects,
            ...inserted,
            obj,
          ]);
          if (issue) {
            toast.error(issue);
            return;
          }
          inserted.push(obj);
        };
        await files.reduce<Promise<void>>(
          (tail, file, index) => tail.then(() => processFile(file, index)),
          Promise.resolve(),
        );
        if (inserted.length > 0) {
          useEditorCanvasStore.getState().setActiveSection(section);
          useEditorCanvasStore.getState().addObjects(inserted);
          invalidateQueries(queryClient, ["images"]);
          toast.success(
            inserted.length === 1
              ? "Image added"
              : `${inserted.length} images added`,
          );
        }
      } catch {
        // Per-file failures already toasted.
      }
      finish();
    };

    const filesFromDataTransfer = (
      data: DataTransfer | null,
    ): File[] | null => {
      if (!data || data.files.length === 0) return null;
      return [...data.files];
    };

    const onDragEnter = (event: DragEvent) => {
      if (!hasFiles(event.dataTransfer?.types)) return;
      event.preventDefault();
      depth += 1;
      if (enabledRef.current) setDragActive(true);
    };

    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event.dataTransfer?.types)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    };

    const onDragLeave = () => {
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragActive(false);
    };

    const onDrop = (event: DragEvent) => {
      const files = filesFromDataTransfer(event.dataTransfer);
      depth = 0;
      setDragActive(false);
      if (!files) return;
      event.preventDefault();
      if (!enabledRef.current) return;
      if (useEditorCanvasRuntimeStore.getState().readOnly) return;
      if (busyRef.current) {
        toast.error("Finish uploading first");
        return;
      }
      const column = document.querySelector<HTMLElement>(
        "[data-editor-canvas-column]",
      );
      const store = useEditorCanvasStore.getState();
      const sceneHeight = sceneHeightFor(store.objects);
      const point = column
        ? documentPointFromClient({
            clientX: event.clientX,
            clientY: event.clientY,
            columnRect: column.getBoundingClientRect(),
            sceneHeight,
          })
        : { x: 224, y: getEditorViewportCenterY(FRONT_HEIGHT / 2) };
      const section = dropSection(point.y);
      void insertBatch(files, point, section);
    };

    const onPaste = (event: ClipboardEvent) => {
      if (!enabledRef.current) return;
      if (useEditorCanvasRuntimeStore.getState().readOnly) return;
      const files = filesFromDataTransfer(event.clipboardData);
      if (!files) return;
      if (isEditableTarget(event.target)) return;
      if (document.querySelector("[role=dialog][data-state=open]")) return;
      event.preventDefault();
      if (busyRef.current) {
        toast.error("Finish uploading first");
        return;
      }
      const centerY = getEditorViewportCenterY(FRONT_HEIGHT / 2);
      const section = dropSection(centerY);
      void insertBatch(files, { x: 224, y: centerY }, section);
    };

    const onDragEnd = () => {
      depth = 0;
      setDragActive(false);
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    window.addEventListener("dragend", onDragEnd);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("dragend", onDragEnd);
      window.removeEventListener("paste", onPaste);
    };
  }, [queryClient]);

  return { dragActive: dragActive && enabled, busyLabel };
}

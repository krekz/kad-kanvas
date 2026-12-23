import { useState } from "react";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Images, Trash2, Upload } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";
import { ImageDropzone } from "@/components/uploads/ImageDropzone";
import { Bone } from "@/components/ui/bone";
import { PendingLabel } from "@/components/ui/button";
import { imageObjectForInsert } from "@/lib/editor/image-insert";
import { z } from "zod";
import { assertValidImageFile, uploadImageFile } from "@/lib/image-validation";
import {
  fetchOk,
  imagesQueryOptions,
  invalidateQueries,
} from "@/lib/api/queries";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "@/lib/canvas/layout";

const imageAssetSchema = z.object({
  id: z.string(),
  fileName: z.string(),
  width: z.number(),
  height: z.number(),
  byteCount: z.number(),
  kind: z.string(),
  createdAt: z.string(),
});

type ImageAsset = z.infer<typeof imageAssetSchema>;

function assetSrc(asset: ImageAsset): string {
  return `/api/files/${asset.fileName}`;
}

export function ImagesPanel() {
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const [deleteTarget, setDeleteTarget] = useState<ImageAsset | null>(null);
  const queryClient = useQueryClient();
  const { data: assets = [], isPending } = useQuery(imagesQueryOptions);
  const addObject = useEditorCanvasStore((s) => s.addObject);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      await assertValidImageFile(file, { allowSvg: true });
      return uploadImageFile(file, "image", imageAssetSchema);
    },
    onSuccess: () => {
      invalidateQueries(queryClient, ["images"]);
      toast.success("Image uploaded");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      fetchOk(`/api/images/${id}`, { method: "DELETE" }, "Delete failed"),
    onSuccess: () => {
      invalidateQueries(queryClient, ["images"]);
      invalidateQueries(queryClient, ["card"]);
      invalidateQueries(queryClient, ["cards"]);
      toast.success("Image deleted everywhere");
    },
    onError: () => toast.error("Delete failed"),
  });

  const insertImage = (asset: ImageAsset) => {
    addObject(
      imageObjectForInsert({
        asset,
        centerX: CANVAS_WIDTH / 2,
        centerY: FRONT_HEIGHT / 2,
        section: "front",
        sceneHeight: FRONT_HEIGHT,
      }),
    );
  };

  return (
    <div className="space-y-3 p-3">
      <ImageDropzone
        accept="image/jpeg,image/png,image/webp,image/svg+xml"
        clickOnly
        className="w-full"
        disabled={readOnly || uploadMutation.isPending}
        id="images-upload"
        multiple
        onFiles={(files) => files.forEach((f) => uploadMutation.mutate(f))}
      >
        <span className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-xs hover:bg-accent">
          <Upload className="size-4" />
          {uploadMutation.isPending ? (
            <PendingLabel pending widthClassName="w-24" />
          ) : (
            "Upload images"
          )}
        </span>
      </ImageDropzone>
      <p className="text-muted-foreground text-xs">
        JPG, PNG, WebP or SVG up to 5MB. Click a thumbnail to place it on the
        card.
      </p>

      {isPending ? (
        <div
          aria-busy="true"
          aria-label="Loading images"
          className="grid grid-cols-3 gap-2"
          role="status"
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Bone className="aspect-square w-full rounded-xl" key={i} />
          ))}
        </div>
      ) : assets.length === 0 ? (
        <div className="grid place-items-center gap-2 border border-dashed p-6 text-center">
          <Images className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No images yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {assets.map((asset) => (
            <div
              className="group relative aspect-square overflow-hidden rounded-xl border border-sidebar-border bg-muted shadow-xs"
              key={asset.id}
            >
              <button
                aria-label={`Insert ${asset.fileName}`}
                className="h-full w-full"
                disabled={readOnly}
                onClick={() => insertImage(asset)}
                type="button"
              >
                <img
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                  src={assetSrc(asset)}
                />
              </button>
              {!readOnly && (
                <button
                  aria-label={`Delete ${asset.fileName}`}
                  className="absolute top-1 right-1 flex size-8 items-center justify-center bg-foreground/60 text-background opacity-0 transition-opacity hover:bg-destructive focus:opacity-100 group-hover:opacity-100 max-xl:opacity-100"
                  onClick={() => setDeleteTarget(asset)}
                  type="button"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog
        cancelText="Keep image"
        confirmText="Delete everywhere"
        description={
          deleteTarget
            ? `Delete ${deleteTarget.fileName}? It will be removed from every card canvas, background, and Gift QR that uses it. This cannot be undone.`
            : ""
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        open={deleteTarget !== null}
        title="Delete this image everywhere?"
      />
    </div>
  );
}

import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invalidateQueries } from "@/lib/api/queries";
import { Eye, EyeOff, ImagePlus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, PendingLabel } from "@/components/ui/button";
import { ImageDropzone } from "@/components/uploads/ImageDropzone";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import {
  assertValidImageFile,
  uploadImageFile,
  uploadedFileUrl,
} from "@/lib/image-validation";
import { CANVAS_WIDTH, FRONT_HEIGHT } from "@/lib/canvas/layout";

const SIDES = [
  { side: "front", label: "Front" },
  { side: "content", label: "Content" },
] as const;

export function BackgroundsPanel() {
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const queryClient = useQueryClient();
  const backgroundImage = useEditorCanvasStore((s) => s.backgroundImage);
  const sections = useEditorCanvasStore((s) => s.sections);
  const setBackgroundImage = useEditorCanvasStore((s) => s.setBackgroundImage);
  const setSectionStyle = useEditorCanvasStore((s) => s.setSectionStyle);

  const uploadMutation = useMutation({
    mutationFn: async ({
      file,
      side,
    }: {
      file: File;
      side: "front" | "content";
    }) => {
      await assertValidImageFile(file, { allowSvg: true });
      const asset = await uploadImageFile(file, "background");
      const url = uploadedFileUrl(asset.fileName);
      setBackgroundImage({
        ...useEditorCanvasStore.getState().backgroundImage,
        [side]: url,
      });
      if (side === "front") setSectionStyle("front", { imageVisible: true });
      else setSectionStyle("content", { imageVisible: true });
      return url;
    },
    onSuccess: () => {
      invalidateQueries(queryClient, ["images"]);
      toast.success("Background updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-2.5 p-3">
      <p className="text-muted-foreground text-[11px] leading-relaxed">
        Recommended size: {CANVAS_WIDTH} × {FRONT_HEIGHT} px, portrait.
      </p>
      <div className="grid grid-cols-2 gap-1">
        {SIDES.map(({ side, label }) => {
          const current = backgroundImage[side];
          const visible = sections?.[side]?.imageVisible !== false;
          return (
            <section
              className="min-w-0 space-y-1.5 rounded-xl border border-sidebar-border bg-card p-2 shadow-xs"
              key={side}
            >
              <div className="flex items-center justify-between gap-1">
                <h4 className="truncate font-medium text-xs">{label}</h4>
                {current && (
                  <Button
                    aria-label={`Toggle ${label.toLowerCase()} background visibility`}
                    className="size-6 shrink-0"
                    onClick={() =>
                      setSectionStyle(side, { imageVisible: !visible })
                    }
                    size="icon-sm"
                    type="button"
                    variant="ghost"
                  >
                    {visible ? <Eye size={12} /> : <EyeOff size={12} />}
                  </Button>
                )}
              </div>
              {current ? (
                <div className="space-y-1.5">
                  <div className="overflow-hidden rounded-md bg-muted">
                    <img
                      alt=""
                      className="aspect-[12/21] w-full object-cover"
                      src={current}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <ImageDropzone
                      className="min-w-0 flex-1"
                      disabled={readOnly || uploadMutation.isPending}
                      id={`bg-${side}-replace`}
                      onFiles={(files) =>
                        uploadMutation.mutate({ file: files[0], side })
                      }
                    >
                      <span className="flex items-center justify-center gap-1 rounded-md border border-input bg-card px-1.5 py-1 text-[11px] shadow-xs hover:bg-accent">
                        <ImagePlus className="size-3 shrink-0" />
                        Replace
                      </span>
                    </ImageDropzone>
                    <Button
                      aria-label={`Clear ${label.toLowerCase()} background`}
                      className="size-6 shrink-0"
                      disabled={readOnly}
                      onClick={() => {
                        setBackgroundImage({
                          ...backgroundImage,
                          [side]: null,
                        });
                        toast.success(`${label} background cleared`);
                      }}
                      size="icon-sm"
                      type="button"
                      variant="destructive"
                    >
                      <Trash2 className="size-3" />
                    </Button>
                    {sections?.[side]?.color && (
                      <Button
                        aria-label={`Reset ${label.toLowerCase()} section colour`}
                        className="size-6 shrink-0"
                        onClick={() =>
                          setSectionStyle(side, { color: undefined })
                        }
                        size="icon-sm"
                        type="button"
                        variant="outline"
                      >
                        <RotateCcw className="size-3" />
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <ImageDropzone
                  className="w-full"
                  disabled={readOnly || uploadMutation.isPending}
                  id={`bg-${side}-upload`}
                  onFiles={(files) =>
                    uploadMutation.mutate({ file: files[0], side })
                  }
                >
                  <span className="flex aspect-[12/21] w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-input bg-muted/40 px-1.5 py-2 text-[11px] shadow-xs hover:bg-accent">
                    <ImagePlus className="size-4" />
                    {uploadMutation.isPending ? (
                      <PendingLabel pending widthClassName="w-16" />
                    ) : (
                      "Upload"
                    )}
                  </span>
                </ImageDropzone>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

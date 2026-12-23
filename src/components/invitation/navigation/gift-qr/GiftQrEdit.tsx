import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button, PendingLabel } from "@/components/ui/button";
import { ImageDropzone } from "@/components/uploads/ImageDropzone";
import {
  assertValidImageFile,
  uploadImageFile,
  uploadedFileUrl,
} from "@/lib/image-validation";
import {
  adoptDraftVersion,
  isDraftConflict,
  patchCardFields,
  invalidateQueries,
} from "@/lib/api/queries";
import { useEditorSaveStore } from "@/stores/editor-save-store";

export function GiftQrEdit({
  duitNowQrImage,
  cardId,
  onUpdated,
}: {
  duitNowQrImage?: string | null | undefined;
  cardId: string;
  onUpdated: (url: string | null) => void;
}) {
  const queryClient = useQueryClient();
  const conflict = useEditorSaveStore((s) => s.conflict);
  const onConflict = (error: unknown) => {
    if (isDraftConflict(error)) {
      useEditorSaveStore.setState({ conflict: true, saveStatus: "error" });
    }
  };

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      await assertValidImageFile(file, {
        allowSvg: false,
        checkMimeType: true,
      });
      const asset = await uploadImageFile(file, "giftqr");
      const url = uploadedFileUrl(asset.fileName);
      const detail = await patchCardFields(
        cardId,
        { duitNowQrImage: url },
        "Failed to save",
      );
      adoptDraftVersion(cardId, detail);
      return url;
    },
    onSuccess: (url) => {
      onUpdated(url);
      invalidateQueries(queryClient, ["card", cardId]);
      toast.success("QR uploaded");
    },
    onError: (e: Error) => {
      onConflict(e);
      toast.error(e.message);
    },
  });

  return (
    <div className="grid gap-3">
      {duitNowQrImage ? (
        <>
          <img
            alt="Current DuitNow QR"
            className="center mx-auto max-w-[180px] rounded-2xl shadow-sm"
            src={duitNowQrImage}
          />
          <div className="flex gap-1">
            <ImageDropzone
              className="flex-1"
              disabled={uploadMutation.isPending || conflict}
              id="gift-qr-replace"
              onFiles={(files) => uploadMutation.mutate(files[0])}
            >
              <span className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-input bg-card px-3 py-1.5 shadow-xs hover:bg-accent">
                <Upload className="mr-1.5 size-3.5" />
                {uploadMutation.isPending ? (
                  <PendingLabel pending widthClassName="w-16" />
                ) : (
                  "Replace"
                )}
              </span>
            </ImageDropzone>
            <Button
              disabled={uploadMutation.isPending || conflict}
              onClick={async () => {
                try {
                  const detail = await patchCardFields(
                    cardId,
                    { duitNowQrImage: null },
                    "Failed to delete",
                  );
                  adoptDraftVersion(cardId, detail);
                  onUpdated(null);
                  invalidateQueries(queryClient, ["card", cardId]);
                  toast.success("QR deleted");
                } catch (error) {
                  onConflict(error);
                  toast.error("Failed to delete");
                }
              }}
              size="sm"
              type="button"
              variant="destructive"
            >
              <Trash2 className="mr-1.5 size-3.5" />
              Delete
            </Button>
          </div>
        </>
      ) : (
        <ImageDropzone
          className="w-full"
          disabled={uploadMutation.isPending || conflict}
          id="gift-qr-upload"
          onFiles={(files) => uploadMutation.mutate(files[0])}
        >
          <span className="flex w-full items-center justify-center gap-1 rounded-lg border border-input bg-card px-3 py-1.5 shadow-xs hover:bg-accent">
            <Upload className="mr-1.5 size-3.5" />
            {uploadMutation.isPending ? (
              <PendingLabel pending widthClassName="w-28" />
            ) : (
              "Upload DuitNow QR"
            )}
          </span>
        </ImageDropzone>
      )}
    </div>
  );
}

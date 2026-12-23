import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useState } from "react";
import {
  adoptDraftVersion,
  isDraftConflict,
  invalidateQueries,
  rotateCardRequest,
  unpublishCardRequest,
  type CardEditorDetail,
} from "@/lib/api/queries";
import { APP_TIMEZONE } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useEditorSaveStore } from "@/stores/editor-save-store";

const publishedAtFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP_TIMEZONE,
  year: "numeric",
});

export function PublicLinkActions({
  card,
  settingsDirty,
}: {
  card: CardEditorDetail;
  settingsDirty: boolean;
}) {
  const queryClient = useQueryClient();
  const conflict = useEditorSaveStore((s) => s.conflict);
  const [rotateOpen, setRotateOpen] = useState(false);
  const [unpublishOpen, setUnpublishOpen] = useState(false);

  const apply = (detail: CardEditorDetail, message: string) => {
    adoptDraftVersion(card.id, detail);
    invalidateQueries(queryClient, ["card", card.id]);
    invalidateQueries(queryClient, ["cards"]);
    toast.success(message);
  };

  const rotateMutation = useMutation({
    mutationFn: () => rotateCardRequest(card.id),
    onSuccess: (detail) =>
      apply(
        detail,
        detail.publishedSlug
          ? `Live link rotated to /c/${detail.publishedSlug}`
          : "Live link rotated",
      ),
    onError: (error) => {
      if (isDraftConflict(error)) {
        useEditorSaveStore.setState({ conflict: true, saveStatus: "error" });
      }
      toast.error(error instanceof Error ? error.message : "Rotate failed");
    },
  });

  const unpublishMutation = useMutation({
    mutationFn: () => unpublishCardRequest(card.id),
    onSuccess: (detail) => apply(detail, "Unpublished"),
    onError: (error) => {
      if (isDraftConflict(error)) {
        useEditorSaveStore.setState({ conflict: true, saveStatus: "error" });
      }
      toast.error(error instanceof Error ? error.message : "Unpublish failed");
    },
  });

  const busy = rotateMutation.isPending || unpublishMutation.isPending;

  return (
    <section
      aria-label="Public link"
      className="grid gap-3 rounded-2xl border border-border bg-muted/40 p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-serif text-sm font-semibold">Public link</h3>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
            card.hasPublished
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground",
          )}
        >
          {card.hasPublished ? "Published" : "Draft only"}
        </span>
      </div>

      {card.hasPublished ? (
        <>
          {card.publishedAt && card.publishedSlug && (
            <p className="text-xs text-muted-foreground">
              Live at /c/{card.publishedSlug} · Published{" "}
              {publishedAtFmt.format(new Date(card.publishedAt))}
            </p>
          )}
          <div className="flex flex-wrap gap-1">
            <Button
              disabled={busy || conflict || settingsDirty}
              onClick={() => setRotateOpen(true)}
              size="sm"
              type="button"
              variant="outline"
            >
              Rotate public link
            </Button>
            <Button
              disabled={busy || conflict}
              onClick={() => setUnpublishOpen(true)}
              size="sm"
              type="button"
              variant="destructive"
            >
              Unpublish
            </Button>
          </div>
          {settingsDirty && (
            <p className="text-xs text-muted-foreground">
              Save settings first before rotating the link.
            </p>
          )}
          <ConfirmDialog
            cancelText="Back"
            confirmText="Rotate link"
            confirmVariant="default"
            description="Every old public URL will stop working. Unpublished changes will go live."
            onCancel={() => setRotateOpen(false)}
            onConfirm={() => {
              setRotateOpen(false);
              rotateMutation.mutate();
            }}
            open={rotateOpen}
            title="Rotate the public link?"
          />
          <ConfirmDialog
            cancelText="Back"
            confirmText="Unpublish"
            description="Guests will see a 404. Your draft and RSVP responses stay saved."
            onCancel={() => setUnpublishOpen(false)}
            onConfirm={() => {
              setUnpublishOpen(false);
              unpublishMutation.mutate();
            }}
            open={unpublishOpen}
            title="Unpublish this card?"
          />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Not published yet. Set a slug below, save, then Publish.
        </p>
      )}
    </section>
  );
}

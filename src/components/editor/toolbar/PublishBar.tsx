import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  Copy,
  ExternalLink,
  MoreHorizontal,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SaveStatus } from "@/components/editor/toolbar/SaveStatus";
import { LiveStatus } from "@/components/editor/toolbar/LiveStatus";
import {
  adoptDraftVersion,
  isDraftConflict,
  publishCardRequest,
  invalidateQueries,
  publicCardUrl,
  type CardEditorDetail,
} from "@/lib/api/queries";
import { useEditorSaveStore } from "@/stores/editor-save-store";
import { lockForConflict } from "@/hooks/card-session/use-card-editor";

export function PublishBar({
  card,
  flush,
  onOpenSettings,
}: {
  card: CardEditorDetail;
  flush: () => Promise<void>;
  onOpenSettings: () => void;
}) {
  const queryClient = useQueryClient();
  const saveStatus = useEditorSaveStore((s) => s.saveStatus);
  const conflict = useEditorSaveStore((s) => s.conflict);
  const canvasInvalid = useEditorSaveStore((s) => s.canvasInvalid);

  const liveStatus = !card.hasPublished
    ? "draftOnly"
    : card.hasUnpublishedChanges
      ? "unpublished"
      : "published";
  const liveUrl = card.publishedSlug ? publicCardUrl(card.publishedSlug) : null;

  const mutation = useMutation({
    mutationFn: async () => {
      await flush();
      return publishCardRequest(card.id);
    },
    onSuccess: (detail) => {
      adoptDraftVersion(card.id, detail);
      invalidateQueries(queryClient, ["card", card.id]);
      invalidateQueries(queryClient, ["cards"]);
      const slugChanged =
        detail.publishedSlug !== null &&
        detail.publishedSlug !== card.publishedSlug;
      toast.success(
        slugChanged && detail.publishedSlug
          ? `Published at /c/${detail.publishedSlug}`
          : "Published",
      );
    },
    onError: (error) => {
      if (isDraftConflict(error)) {
        lockForConflict();
        toast.error("This card changed elsewhere. Reload the latest draft.");
        return;
      }
      toast.error(error instanceof Error ? error.message : "Publish failed");
    },
  });

  const copyLive = async () => {
    if (!liveUrl) return;
    try {
      await navigator.clipboard.writeText(liveUrl);
      toast.success("Live link copied");
    } catch {
      toast.error("Copy failed");
    }
  };

  const canPublish =
    !conflict &&
    !canvasInvalid &&
    saveStatus !== "saving" &&
    !mutation.isPending &&
    (liveStatus !== "published" || card.hasUnpublishedChanges);

  return (
    <div className="flex shrink-0 items-center gap-1">
      <div className="hidden items-center gap-1.5 lg:flex">
        <SaveStatus status={saveStatus} />
        <LiveStatus status={liveStatus} />
      </div>
      <Button
        aria-label={
          liveStatus === "published" && !card.hasUnpublishedChanges
            ? "Published"
            : "Publish draft"
        }
        disabled={!canPublish}
        onClick={() => mutation.mutate()}
        size="sm"
        type="button"
      >
        {mutation.isPending
          ? "Publishing…"
          : liveStatus === "published" && !card.hasUnpublishedChanges
            ? "Published"
            : "Publish"}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label="More editor actions"
            className="size-8 rounded-full"
            disabled={conflict}
            size="icon-sm"
            type="button"
            variant="outline"
          >
            <MoreHorizontal size={16} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          <DropdownMenuGroup>
            <DropdownMenuItem
              disabled={!liveUrl}
              onSelect={() => {
                if (liveUrl) window.open(liveUrl, "_blank", "noopener");
              }}
            >
              <ExternalLink size={14} />
              View live
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!liveUrl}
              onSelect={() => void copyLive()}
            >
              <Copy size={14} />
              Copy live link
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link params={{ id: card.id }} to="/card/$id/rsvp">
                <BarChart3 size={14} />
                RSVP dashboard
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onOpenSettings()}>
              <Settings2 size={14} />
              Card settings
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

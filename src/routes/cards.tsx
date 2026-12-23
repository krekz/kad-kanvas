import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import {
  BarChart3,
  Copy,
  LogOut,
  Pencil,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CreateCardDialog } from "@/components/cards/CreateCardDialog";
import { Bone } from "@/components/ui/bone";
import { signOut } from "@/lib/auth-client";
import {
  cardsListQueryOptions,
  fetchOk,
  type CardEditorDetail,
} from "@/lib/api/queries";
import { APP_TIMEZONE } from "@/lib/types";
import { Skeleton } from "boneyard-js/react";

const eventDateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: APP_TIMEZONE,
  year: "numeric",
});

export const Route = createFileRoute("/cards")({
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: "/login" });
  },
  component: CardsPage,
});

const actionLinkClass =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium shadow-xs hover:bg-accent";

function CardsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: cards = [], isPending } = useQuery(cardsListQueryOptions());
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CardEditorDetail | null>(
    null,
  );

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      fetchOk(`/api/cards/${id}`, { method: "DELETE" }, "Delete failed"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cards"] }),
    onError: () => toast.error("Delete failed"),
  });

  const copyLink = (card: CardEditorDetail) => {
    if (!card.publishedSlug) {
      toast.error("Publish this card first.");
      return;
    }
    const url = `${window.location.origin}/c/${card.publishedSlug}`;
    navigator.clipboard.writeText(url).then(
      () => toast.success("Link copied"),
      () => toast.error("Copy failed"),
    );
  };

  return (
    <main className="editor-dots flex-1">
      <div className="mx-auto w-full max-w-5xl p-6 sm:p-10">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-1">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Library
            </p>
            <h1 className="mt-1 font-serif text-4xl font-semibold">
              Your cards
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Guests open the public link. No account is needed.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <Button onClick={() => setCreateOpen(true)} type="button">
              <Plus className="size-4" />
              New card
            </Button>
            <Link
              aria-label="Open app settings"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium shadow-xs transition-colors hover:bg-accent"
              to="/settings"
            >
              <Settings2 className="size-4" />
              Settings
            </Link>
            <Button
              onClick={async () => {
                await signOut();
                await navigate({ to: "/login" });
              }}
              type="button"
              variant="ghost"
            >
              <LogOut className="size-4" />
              Sign out
            </Button>
          </div>
        </header>

        <Skeleton
          name="cards-list"
          loading={isPending}
          fallback={
            <div
              aria-busy="true"
              aria-label="Loading cards"
              className="grid gap-1 sm:grid-cols-2"
              role="status"
            >
              {[0, 1].map((i) => (
                <div
                  className="grid gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm"
                  key={i}
                >
                  <Bone className="h-6 w-2/3" />
                  <Bone className="h-4 w-1/2" />
                  <div className="mt-2 flex gap-1">
                    <Bone className="h-8 w-20 rounded-full" />
                    <Bone className="h-8 w-20 rounded-full" />
                    <Bone className="h-8 w-20 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          }
        >
          {cards.length === 0 && !isPending ? (
            <div className="grid place-items-center gap-3 rounded-3xl border border-dashed bg-card/60 p-10 text-center shadow-xs">
              <p className="font-medium">No cards yet</p>
              <p className="text-sm text-muted-foreground">
                Create your first invitation to open the canvas editor.
              </p>
              <Button onClick={() => setCreateOpen(true)} type="button">
                <Plus className="size-4" />
                Create card
              </Button>
            </div>
          ) : (
            <ul className="grid gap-1 sm:grid-cols-2">
              {cards.map((card) => (
                <li
                  className="flex flex-col gap-1 rounded-3xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-lg"
                  key={card.id}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-xl font-semibold">
                      {card.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {card.publishedSlug
                        ? `/c/${card.publishedSlug}`
                        : "Draft only. Not published yet."}
                      {card.hasPublished && card.hasUnpublishedChanges
                        ? " · Live · unpublished changes"
                        : card.hasPublished
                          ? " · Live"
                          : ""}
                      {card.eventDate
                        ? ` · ${eventDateFmt.format(new Date(card.eventDate))}`
                        : ""}
                    </p>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-1.5">
                    <Link
                      className={actionLinkClass}
                      params={{ id: card.id }}
                      to="/card/$id/edit"
                    >
                      <Pencil size={14} />
                      Edit
                    </Link>
                    <Link
                      className={actionLinkClass}
                      params={{ id: card.id }}
                      to="/card/$id/rsvp"
                    >
                      <BarChart3 size={14} />
                      RSVP
                    </Link>
                    <Button
                      disabled={!card.publishedSlug}
                      onClick={() => copyLink(card)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <Copy size={14} />
                      Copy link
                    </Button>
                    <Button
                      aria-label={`Delete ${card.title}`}
                      className="rounded-full text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteTarget(card)}
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Skeleton>
        <CreateCardDialog onOpenChange={setCreateOpen} open={createOpen} />
        <ConfirmDialog
          cancelText="Cancel"
          confirmText="Delete card"
          description={
            deleteTarget
              ? `Delete "${deleteTarget.title}"? This cannot be undone.`
              : ""
          }
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
            setDeleteTarget(null);
          }}
          open={deleteTarget !== null}
          title="Delete this card?"
        />
      </div>
    </main>
  );
}

import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { RsvpStats } from "@/components/rsvp/RsvpStats";
import { RsvpTable } from "@/components/rsvp/RsvpTable";
import { cardOptions, rsvpListOptions } from "@/lib/api/queries";
import { BoneSuspense } from "boneyard-js/react";
import { Bone } from "@/components/ui/bone";
import { getCardFn, listRsvpsFn } from "@/lib/server-fns";

export const Route = createFileRoute("/card/$id/rsvp")({
  ssr: "data-only",
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: "/login" });
  },
  loader: async ({ params, context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(
        cardOptions(params.id, () => getCardFn({ data: { id: params.id } })),
      ),
      context.queryClient.ensureQueryData(
        rsvpListOptions(params.id, () =>
          listRsvpsFn({ data: { cardId: params.id } }),
        ),
      ),
    ]);
  },
  pendingMs: 0,
  pendingMinMs: 450,
  pendingComponent: RsvpDashboardSkeleton,
  component: RsvpPage,
});

function RsvpDashboardSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading RSVP dashboard"
      className="mx-auto w-full max-w-5xl p-6"
      role="status"
    >
      <Bone className="h-8 w-64" />
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Bone className="h-28 w-full rounded-3xl" />
        <Bone className="h-28 w-full rounded-3xl" />
        <Bone className="h-28 w-full rounded-3xl" />
      </div>
      <Bone className="mt-5 h-64 w-full rounded-2xl" />
    </main>
  );
}

function RsvpPage() {
  return (
    <BoneSuspense name="rsvp-dashboard" fallback={<RsvpDashboardSkeleton />}>
      <RsvpDashboard />
    </BoneSuspense>
  );
}

function RsvpDashboard() {
  const { id } = Route.useParams();
  const { data: card } = useSuspenseQuery(cardOptions(id));
  const { data: rows } = useSuspenseQuery(rsvpListOptions(id));

  return (
    <main className="mx-auto w-full max-w-5xl p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold">
            RSVP for {card.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            Responses from your public card link.
          </p>
        </div>
        <div className="flex gap-1">
          <Link
            className="inline-flex h-8 items-center rounded-full border border-border bg-card px-3 text-xs font-medium shadow-xs hover:bg-accent"
            params={{ id: card.id }}
            to="/card/$id/edit"
          >
            Back to editor
          </Link>
          <Link
            className="inline-flex h-8 items-center rounded-full border border-border bg-card px-3 text-xs font-medium shadow-xs hover:bg-accent"
            to="/cards"
          >
            All cards
          </Link>
        </div>
      </header>
      <RsvpStats rows={rows} />
      <div className="mt-5">
        <RsvpTable cardId={card.id} cardSlug={card.slug} rows={rows} />
      </div>
    </main>
  );
}

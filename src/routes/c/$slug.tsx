import { useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  isNotFound,
  notFound,
  redirect,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { CardNavbarContent } from "@/components/invitation/navigation/CardNavbarContent";
import { navbarCardOf } from "@/types/invitation/navigation";
import { CardDocumentPreview } from "@/components/invitation/preview/CardDocumentPreview";
import { publicCardOptions, resolveSlugRedirect } from "@/lib/api/queries";
import { fontsHeadLink } from "@/lib/fonts-head";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";
import { BoneSuspense } from "boneyard-js/react";
import { Bone } from "@/components/ui/bone";

export const Route = createFileRoute("/c/$slug")({
  ssr: "data-only",
  loader: async ({ context, params }) => {
    try {
      const card = await context.queryClient.ensureQueryData(
        publicCardOptions(params.slug),
      );
      return { card };
    } catch (error) {
      if (isNotFound(error)) {
        const nextSlug = await resolveSlugRedirect(params.slug).catch(
          () => null,
        );
        if (nextSlug) {
          throw redirect({ params: { slug: nextSlug }, to: "/c/$slug" });
        }
        throw notFound();
      }
      throw error;
    }
  },
  head: ({ loaderData }) => {
    const card = loaderData?.card;
    const fonts = fontsHeadLink(card?.canvasData.objects);
    const title = card?.slug
      ? `${card.slug.replace(/-/g, " ")} · kad-kanvas`
      : "Invitation · kad-kanvas";
    const description = card?.seoDescription ?? "You are invited.";
    return {
      links: fonts ? [fonts] : [],
      meta: [
        { title },
        { content: description, name: "description" },
        { content: "noindex, nofollow", name: "robots" },
        { content: title, property: "og:title" },
        { content: description, property: "og:description" },
        { content: `website`, property: "og:type" },
      ],
    };
  },
  pendingMs: 0,
  pendingMinMs: 450,
  pendingComponent: PublicInvitationSkeleton,
  component: PublicPage,
});

function PublicInvitationSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading invitation"
      className="mx-auto grid w-[min(448px,100%)] gap-3 p-4"
      role="status"
    >
      <Bone className="aspect-[4/5] w-full rounded-3xl" />
      <Bone className="mx-auto h-5 w-1/2" />
      <Bone className="mx-auto h-10 w-2/3 rounded-full" />
    </div>
  );
}

function PublicPage() {
  return (
    <BoneSuspense
      name="public-invitation"
      fallback={<PublicInvitationSkeleton />}
    >
      <PublicPageContent />
    </BoneSuspense>
  );
}

function PublicPageContent() {
  const { slug } = Route.useParams();
  const { data: card } = useSuspenseQuery(publicCardOptions(slug));
  const canvas = card.canvasData;

  useEffect(() => {
    useNavbarStyleStore.getState().loadNavbarStyle(canvas.navbarStyle);
  }, [canvas.navbarStyle]);

  return (
    <div className="relative min-h-screen">
      <CardDocumentPreview
        canvas={canvas}
        eventDate={card.eventDate ? new Date(card.eventDate) : null}
        publicView
      />
      <CardNavbarContent
        card={navbarCardOf(card)}
        cardId={card.id}
        isPublicInvitation
        mode="view"
      />
    </div>
  );
}

import { createFileRoute, redirect } from "@tanstack/react-router";
import { CardEditorPage } from "@/components/card-session/CardEditorPage";
import { searchSchema } from "@/lib/editor/editor-canvas-schema";
import { cardOptions } from "@/lib/api/queries";
import { EDITOR_FONT_FAMILIES } from "@/lib/canvas/fonts";
import { editorFontsUrlFor } from "@/lib/fonts";
import { getCardFn } from "@/lib/server-fns";
import { BoneSuspense } from "boneyard-js/react";
import { EditorSkeleton } from "@/components/editor/shell/EditorSkeleton";

export const Route = createFileRoute("/card/$id/edit")({
  validateSearch: searchSchema,
  ssr: "data-only",
  beforeLoad: ({ context, params }) => {
    if (!context.user) throw redirect({ to: "/login" });
    void params;
  },
  loader: async ({ params, context }) => {
    await context.queryClient.ensureQueryData(
      cardOptions(params.id, () => getCardFn({ data: { id: params.id } })),
    );
  },
  head: () => {
    const href = editorFontsUrlFor(EDITOR_FONT_FAMILIES);
    return { links: href ? [{ href, rel: "stylesheet" }] : [] };
  },
  pendingMs: 0,
  pendingMinMs: 450,
  pendingComponent: EditorSkeleton,
  component: EditPage,
});

function EditPage() {
  const { id } = Route.useParams();
  const { tab } = Route.useSearch();
  return (
    <BoneSuspense
      name={tab ? `editor-${tab}` : "editor"}
      fallback={<EditorSkeleton />}
    >
      <CardEditorPage cardId={id} requestedTab={tab} />
    </BoneSuspense>
  );
}

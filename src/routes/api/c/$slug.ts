import { createFileRoute } from "@tanstack/react-router";
import { resolvePublicSlug } from "@/lib/server/cards.server";
import { notFound } from "@/lib/server/http.server";

export const Route = createFileRoute("/api/c/$slug")({
  server: {
    handlers: {
      GET: async ({ params }: { params: { slug: string } }) => {
        const resolved = await resolvePublicSlug(params.slug);
        if (resolved.kind !== "published") return notFound();
        return Response.json(resolved.card, {
          headers: { "Cache-Control": "no-store" },
        });
      },
    },
  },
});

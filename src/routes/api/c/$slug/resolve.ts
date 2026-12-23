import { createFileRoute } from "@tanstack/react-router";
import { resolvePublicSlug } from "@/lib/server/cards.server";
import { notFound } from "@/lib/server/http.server";

export const Route = createFileRoute("/api/c/$slug/resolve")({
  server: {
    handlers: {
      GET: async ({ params }: { params: { slug: string } }) => {
        const resolved = await resolvePublicSlug(params.slug);
        if (resolved.kind !== "redirect") return notFound();
        return Response.json(
          { slug: resolved.slug },
          { headers: { "Cache-Control": "no-store" } },
        );
      },
    },
  },
});

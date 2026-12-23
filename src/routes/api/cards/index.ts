import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth.server";
import { createCard, listCards } from "@/lib/server/cards.server";
import { formatSlug } from "@/lib/types";
import { unauthorized, invalidInput } from "@/lib/server/http.server";

const createSchema = z.object({
  title: z.string().max(120).optional(),
  eventDate: z.string().nullable().optional(),
});

export const Route = createFileRoute("/api/cards/")({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const cards = await listCards();
        return Response.json(cards);
      },
      POST: async ({ request }: { request: Request }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const body: unknown = await request.json().catch(() => ({}));
        const parsed = createSchema.safeParse(body);
        if (!parsed.success) {
          return invalidInput(parsed.error.issues[0]?.message);
        }
        const slug = parsed.data.title ? formatSlug(parsed.data.title) : null;
        const card = await createCard({
          ...(parsed.data.title !== undefined
            ? { title: parsed.data.title }
            : {}),
          eventDate: parsed.data.eventDate ?? null,
          slug,
        });
        return Response.json(card, { status: 201 });
      },
    },
  },
});

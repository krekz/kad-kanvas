import { createFileRoute } from "@tanstack/react-router";
import { getSessionUser } from "@/lib/auth.server";
import { PublishError, rotateCardSlug } from "@/lib/server/cards.server";
import { z } from "zod";
import {
  unauthorized,
  invalidInput,
  notFound,
  conflict,
} from "@/lib/server/http.server";

const versionSchema = z.object({
  expectedDraftVersion: z.number().int().positive(),
});

export const Route = createFileRoute("/api/cards/$id/rotate")({
  server: {
    handlers: {
      POST: async ({
        request,
        params,
      }: {
        request: Request;
        params: { id: string };
      }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const body: unknown = await request.json().catch(() => null);
        const parsed = versionSchema.safeParse(body);
        if (!parsed.success) return invalidInput("Missing draft version");
        let card;
        try {
          card = await rotateCardSlug(
            params.id,
            parsed.data.expectedDraftVersion,
          );
        } catch (error) {
          if (error instanceof PublishError) {
            return invalidInput(error.message);
          }
          throw error;
        }
        if (!card) return notFound();
        if (card === "conflict") return conflict();
        return Response.json(card);
      },
    },
  },
});

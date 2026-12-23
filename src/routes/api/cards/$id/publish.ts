import { createFileRoute } from "@tanstack/react-router";
import { getSessionUser } from "@/lib/auth.server";
import {
  PublishError,
  publishCard,
  unpublishCard,
} from "@/lib/server/cards.server";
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

async function readVersion(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = versionSchema.safeParse(body);
  return parsed.success ? parsed.data.expectedDraftVersion : null;
}

export const Route = createFileRoute("/api/cards/$id/publish")({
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
        const expectedDraftVersion = await readVersion(request);
        if (expectedDraftVersion === null) {
          return invalidInput("Missing draft version");
        }
        let card;
        try {
          card = await publishCard(params.id, expectedDraftVersion);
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
      DELETE: async ({
        request,
        params,
      }: {
        request: Request;
        params: { id: string };
      }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const expectedDraftVersion = await readVersion(request);
        if (expectedDraftVersion === null) {
          return invalidInput("Missing draft version");
        }
        const card = await unpublishCard(params.id, expectedDraftVersion);
        if (!card) return notFound();
        if (card === "conflict") return conflict();
        return Response.json(card);
      },
    },
  },
});

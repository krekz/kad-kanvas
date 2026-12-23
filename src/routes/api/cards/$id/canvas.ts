import { createFileRoute } from "@tanstack/react-router";
import { getSessionUser } from "@/lib/auth.server";
import { getCard, updateCardCanvas } from "@/lib/server/cards.server";
import { parseCanvasData } from "@/lib/canvas/canvas.zod";
import {
  unauthorized,
  notFound,
  invalidInput,
  conflict,
} from "@/lib/server/http.server";
import { z } from "zod";

export const Route = createFileRoute("/api/cards/$id/canvas")({
  server: {
    handlers: {
      PUT: async ({
        request,
        params,
      }: {
        request: Request;
        params: { id: string };
      }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const existing = await getCard(params.id);
        if (!existing) return notFound();
        if (Number(request.headers.get("content-length") ?? 0) > 2_000_000) {
          return Response.json(
            { error: "Canvas data too large" },
            { status: 413 },
          );
        }
        const body: unknown = await request.json().catch(() => null);
        const envelope = z
          .object({
            canvasData: z.unknown(),
            expectedDraftVersion: z.number().int().positive(),
          })
          .safeParse(body);
        if (!envelope.success) {
          return invalidInput(
            envelope.error.issues[0]?.message ?? "Invalid canvas data",
          );
        }
        const parsed = parseCanvasData(envelope.data.canvasData);
        if (!parsed.value || parsed.dropped > 0) {
          return invalidInput("Invalid canvas data");
        }
        const card = await updateCardCanvas(
          params.id,
          parsed.value,
          envelope.data.expectedDraftVersion,
        );
        if (!card) return notFound();
        if (card === "conflict") return conflict();
        return Response.json(card);
      },
    },
  },
});

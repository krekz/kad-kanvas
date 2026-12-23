import { createFileRoute } from "@tanstack/react-router";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db/client.server";
import { card, rsvpResponse } from "@/db/schema";
import { getSessionUser } from "@/lib/auth.server";
import { rsvpResponseSchema } from "@/lib/types";
import {
  parseCookies,
  receiptCookieName,
  verifyReceipt,
} from "@/lib/server/rsvp-receipt.server";
import { unauthorized, invalidInput, notFound } from "@/lib/server/http.server";

export const Route = createFileRoute("/api/cards/$id/rsvp/$rsvpId")({
  server: {
    handlers: {
      PATCH: async ({
        request,
        params,
      }: {
        request: Request;
        params: { id: string; rsvpId: string };
      }) => {
        const db = getDb();
        const publishedRows = await db
          .select({ publishedSlug: card.publishedSlug })
          .from(card)
          .where(eq(card.id, params.id))
          .limit(1);
        if (
          publishedRows.length === 0 ||
          publishedRows[0].publishedSlug === null
        ) {
          return new Response("Not found", { status: 404 });
        }
        const rows = await db
          .select()
          .from(rsvpResponse)
          .where(
            and(
              eq(rsvpResponse.id, params.rsvpId),
              eq(rsvpResponse.cardId, params.id),
            ),
          )
          .limit(1);
        if (rows.length === 0)
          return new Response("Not found", { status: 404 });
        const row = rows[0];
        const cookies = parseCookies(request.headers.get("cookie"));
        const token = cookies.get(receiptCookieName(params.id));
        if (!verifyReceipt(token, row.receiptHash)) {
          return new Response(
            "This response can only be edited from the device that submitted it.",
            { status: 403 },
          );
        }
        const body: unknown = await request.json().catch(() => null);
        const parsed = rsvpResponseSchema.safeParse(body);
        if (!parsed.success) {
          return invalidInput(parsed.error.issues[0]?.message);
        }
        const d = parsed.data;
        const [updated] = await db
          .update(rsvpResponse)
          .set({
            guestName: d.guestName,
            phone: d.phone?.trim() || null,
            attending: d.attending,
            pax: d.attending ? d.pax : 0,
            message: d.message ?? null,
          })
          .where(eq(rsvpResponse.id, params.rsvpId))
          .returning();
        return Response.json({
          id: updated.id,
          guestName: updated.guestName,
          phone: updated.phone,
          attending: updated.attending,
          pax: updated.pax,
          message: updated.message,
        });
      },
      DELETE: async ({
        request,
        params,
      }: {
        request: Request;
        params: { id: string; rsvpId: string };
      }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const db = getDb();
        const rows = await db
          .delete(rsvpResponse)
          .where(
            and(
              eq(rsvpResponse.id, params.rsvpId),
              eq(rsvpResponse.cardId, params.id),
            ),
          )
          .returning({ id: rsvpResponse.id });
        if (!rows.length) return notFound();
        return Response.json({ ok: true });
      },
    },
  },
});

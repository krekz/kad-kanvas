import { createFileRoute } from "@tanstack/react-router";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client.server";
import { card, rsvpResponse } from "@/db/schema";
import { getSessionUser } from "@/lib/auth.server";
import { rsvpResponseSchema } from "@/lib/types";
import {
  generateReceiptToken,
  hashReceipt,
  receiptCookie,
} from "@/lib/server/rsvp-receipt.server";
import { clientIp, rateLimit } from "@/lib/server/rate-limit.server";
import { unauthorized, invalidInput } from "@/lib/server/http.server";

export const Route = createFileRoute("/api/cards/$id/rsvp")({
  server: {
    handlers: {
      GET: async ({
        request,
        params,
      }: {
        request: Request;
        params: { id: string };
      }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const db = getDb();
        const rows = await db
          .select()
          .from(rsvpResponse)
          .where(eq(rsvpResponse.cardId, params.id))
          .orderBy(desc(rsvpResponse.submittedAt));
        return Response.json(rows);
      },
      POST: async ({
        request,
        params,
      }: {
        request: Request;
        params: { id: string };
      }) => {
        const ip = clientIp(request);
        if (
          !rateLimit(`rsvp:ip:${ip}`, 6, 60_000) ||
          !rateLimit(`rsvp:card:${params.id}`, 12, 60_000)
        ) {
          return new Response(
            "Too many attempts. Please wait a moment and try again.",
            { status: 429 },
          );
        }
        const db = getDb();
        const cardRows = await db
          .select({ id: card.id, publishedSlug: card.publishedSlug })
          .from(card)
          .where(eq(card.id, params.id))
          .limit(1);
        if (cardRows.length === 0 || cardRows[0].publishedSlug === null)
          return new Response(
            "RSVP is no longer available for this invitation.",
            { status: 404 },
          );
        const body: unknown = await request.json().catch(() => null);
        const parsed = rsvpResponseSchema.safeParse(body);
        if (!parsed.success) {
          return invalidInput(parsed.error.issues[0]?.message);
        }
        const d = parsed.data;
        const token = generateReceiptToken();
        const [row] = await db
          .insert(rsvpResponse)
          .values({
            cardId: params.id,
            guestName: d.guestName,
            phone: d.phone?.trim() || null,
            attending: d.attending,
            pax: d.attending ? d.pax : 0,
            message: d.message ?? null,
            receiptHash: hashReceipt(token),
          })
          .returning();
        return Response.json(
          {
            id: row.id,
            guestName: row.guestName,
            phone: row.phone,
            attending: row.attending,
            pax: row.pax,
            message: row.message,
          },
          {
            status: 201,
            headers: { "Set-Cookie": receiptCookie(token, params.id) },
          },
        );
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
        const db = getDb();
        await db.delete(rsvpResponse).where(eq(rsvpResponse.cardId, params.id));
        return Response.json({ ok: true });
      },
    },
  },
});

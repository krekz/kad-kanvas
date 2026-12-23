import { createFileRoute } from "@tanstack/react-router";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client.server";
import { card, rsvpResponse } from "@/db/schema";
import {
  parseCookies,
  receiptCookieName,
  verifyReceipt,
} from "@/lib/server/rsvp-receipt.server";

export const Route = createFileRoute("/api/cards/$id/rsvp/mine")({
  server: {
    handlers: {
      GET: async ({
        request,
        params,
      }: {
        request: Request;
        params: { id: string };
      }) => {
        const dbPre = getDb();
        const publishedRows = await dbPre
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
        const cookies = parseCookies(request.headers.get("cookie"));
        const token = cookies.get(receiptCookieName(params.id));
        if (!token) return new Response("Not found", { status: 404 });
        const db = getDb();
        const rows = await db
          .select()
          .from(rsvpResponse)
          .where(eq(rsvpResponse.cardId, params.id));
        const mine = rows.find((r) => verifyReceipt(token, r.receiptHash));
        if (!mine) return new Response("Not found", { status: 404 });
        return Response.json({
          id: mine.id,
          guestName: mine.guestName,
          phone: mine.phone,
          attending: mine.attending,
          pax: mine.pax,
          message: mine.message,
        });
      },
    },
  },
});

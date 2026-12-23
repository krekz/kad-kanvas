import { createFileRoute } from "@tanstack/react-router";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client.server";
import { rsvpResponse } from "@/db/schema";
import { getSessionUser } from "@/lib/auth.server";
import { escapeCsv, unauthorized } from "@/lib/server/http.server";

export const Route = createFileRoute("/api/cards/$id/rsvp/export-csv")({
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
        const header = [
          "Guest Name",
          "Phone",
          "Attending",
          "Pax",
          "Message",
          "Submitted At",
        ];
        const lines = rows.map((r) =>
          [
            escapeCsv(r.guestName),
            escapeCsv(r.phone ?? ""),
            r.attending ? "Yes" : "No",
            String(r.pax),
            escapeCsv(r.message ?? ""),
            new Date(r.submittedAt).toISOString(),
          ].join(","),
        );
        const csv = [header.join(","), ...lines].join("\n");
        return new Response(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="rsvp-${params.id}.csv"`,
          },
        });
      },
    },
  },
});

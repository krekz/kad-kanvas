import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { getDb } from "../db/client.server";
import { rsvpResponse } from "../db/schema";
import { getCard } from "./server/cards.server";

export const getCardFn = createServerFn({ method: "GET" })
  .validator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    const card = await getCard(data.id);
    if (!card) throw new Error("Not found");
    return card;
  });

export const listRsvpsFn = createServerFn({ method: "GET" })
  .validator((d: { cardId: string }) => d)
  .handler(async ({ data }) => {
    const db = getDb();
    const rows = await db
      .select()
      .from(rsvpResponse)
      .where(eq(rsvpResponse.cardId, data.cardId))
      .orderBy(desc(rsvpResponse.submittedAt));
    return rows.map((r) => ({
      ...r,
      submittedAt: r.submittedAt.toISOString(),
    }));
  });

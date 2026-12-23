import { createFileRoute } from "@tanstack/react-router";
import { getSessionUser } from "@/lib/auth.server";
import { updateCardFields } from "@/lib/server/cards.server";
import { z } from "zod";
import {
  contactListSchema,
  locationAddressSchema,
  mapsLinkSchema,
  musicUrlSchema,
  navbarConfigSchema,
} from "@/lib/types";
import {
  unauthorized,
  invalidInput,
  notFound,
  conflict,
} from "@/lib/server/http.server";

const schema = z.object({
  expectedDraftVersion: z.number().int().positive(),
  eventDate: z.string().max(40).nullable().optional(),
  duitNowQrImage: z.string().max(10000).nullable().optional(),
  contacts: contactListSchema.optional(),
  locationAddress: locationAddressSchema.nullable().optional(),
  mapsLink: mapsLinkSchema.nullable().optional(),
  musicUrl: z.union([musicUrlSchema, z.literal(""), z.null()]).optional(),
  navbarConfig: navbarConfigSchema.optional(),
});

export const Route = createFileRoute("/api/cards/$id/fields")({
  server: {
    handlers: {
      PATCH: async ({
        request,
        params,
      }: {
        request: Request;
        params: { id: string };
      }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const body: unknown = await request.json().catch(() => null);
        const parsed = schema.safeParse(body);
        if (!parsed.success) {
          return invalidInput(parsed.error.issues[0]?.message);
        }
        const d = parsed.data as Record<string, unknown>;
        const expectedDraftVersion = parsed.data.expectedDraftVersion;
        const updates: Record<string, unknown> = {};
        if ("eventDate" in d) updates.eventDate = d.eventDate || null;
        if ("duitNowQrImage" in d) updates.duitNowQrImage = d.duitNowQrImage;
        if ("contacts" in d) updates.contacts = d.contacts;
        if ("locationAddress" in d)
          updates.locationAddress = d.locationAddress || null;
        if ("mapsLink" in d) updates.mapsLink = d.mapsLink || null;
        if ("musicUrl" in d) updates.musicUrl = d.musicUrl || null;
        if ("navbarConfig" in d) updates.navbarConfig = d.navbarConfig;
        const card = await updateCardFields(
          params.id,
          updates,
          expectedDraftVersion,
        );
        if (!card) return notFound();
        if (card === "conflict") return conflict();
        return Response.json(card);
      },
    },
  },
});

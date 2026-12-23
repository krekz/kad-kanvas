import { createFileRoute } from "@tanstack/react-router";
import { getSessionUser } from "@/lib/auth.server";
import {
  deleteCard,
  getCard,
  updateCardFields,
} from "@/lib/server/cards.server";
import { z } from "zod";
import {
  contactListSchema,
  locationAddressSchema,
  mapsLinkSchema,
  musicUrlSchema,
  navbarConfigSchema,
  slugSchema,
} from "@/lib/types";
import {
  unauthorized,
  invalidInput,
  notFound,
  conflict,
} from "@/lib/server/http.server";

const fieldsSchema = z.object({
  expectedDraftVersion: z.number().int().positive(),
  title: z.string().max(120).optional(),
  slug: z.string().max(80).nullable().optional(),
  eventDate: z.string().nullable().optional(),
  seoDescription: z.string().max(200).nullable().optional(),
  contacts: contactListSchema.optional(),
  locationAddress: locationAddressSchema.nullable().optional(),
  mapsLink: mapsLinkSchema.nullable().optional(),
  musicUrl: z.union([musicUrlSchema, z.literal(""), z.null()]).optional(),
  duitNowQrImage: z.string().max(10000).nullable().optional(),
  navbarConfig: navbarConfigSchema.optional(),
  rsvpConfig: z
    .object({ message: z.string().max(500).optional() })
    .nullable()
    .optional(),
});

export const Route = createFileRoute("/api/cards/$id")({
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
        const card = await getCard(params.id);
        if (!card) return notFound();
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
        const ok = await deleteCard(params.id);
        if (!ok) return notFound();
        return Response.json({ ok: true });
      },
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
        const parsed = fieldsSchema.safeParse(body);
        if (!parsed.success) {
          return invalidInput(parsed.error.issues[0]?.message);
        }
        const d = parsed.data as Record<string, unknown>;
        const expectedDraftVersion = parsed.data.expectedDraftVersion;
        const updates: Record<string, unknown> = {};
        if ("title" in d) updates.title = d.title;
        if ("slug" in d) {
          if (typeof d.slug === "string" && d.slug !== "") {
            const existing = await getCard(params.id);
            if (existing && existing.slug === d.slug) {
              updates.slug = d.slug;
            } else {
              const slugParsed = slugSchema.safeParse(d.slug);
              if (!slugParsed.success) {
                return invalidInput(
                  slugParsed.error.issues[0]?.message ?? "Invalid slug",
                );
              }
              updates.slug = slugParsed.data;
            }
          } else {
            updates.slug = null;
          }
        }
        if ("eventDate" in d) updates.eventDate = d.eventDate;
        if ("seoDescription" in d)
          updates.seoDescription =
            d.seoDescription === "" ? null : d.seoDescription;
        if ("contacts" in d) updates.contacts = d.contacts;
        if ("locationAddress" in d)
          updates.locationAddress = d.locationAddress || null;
        if ("mapsLink" in d) updates.mapsLink = d.mapsLink || null;
        if ("musicUrl" in d) updates.musicUrl = d.musicUrl || null;
        if ("duitNowQrImage" in d) updates.duitNowQrImage = d.duitNowQrImage;
        if ("navbarConfig" in d) updates.navbarConfig = d.navbarConfig;
        if ("rsvpConfig" in d) updates.rsvpConfig = d.rsvpConfig;
        let card;
        try {
          card = await updateCardFields(
            params.id,
            updates,
            expectedDraftVersion,
          );
        } catch (error) {
          if (error instanceof Error && error.name === "PublishError") {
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

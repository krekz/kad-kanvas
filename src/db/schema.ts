import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { nanoid } from "../lib/id";
import type { CanvasData } from "../lib/canvas/canvas.zod";
import type { ContactEntry, NavbarConfig, RsvpConfig } from "../lib/types";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
} as const;

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  ...timestamps,
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamps.createdAt,
    updatedAt: timestamps.updatedAt,
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamps.createdAt,
    updatedAt: timestamps.updatedAt,
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamps.createdAt,
    updatedAt: timestamps.updatedAt,
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const card = pgTable(
  "card",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => nanoid(8)),
    slug: text("slug").unique(),
    title: text("title").notNull().default("Invitation"),
    eventDate: text("event_date"),
    seoDescription: text("seo_description"),
    canvasData: jsonb("canvas_data").$type<CanvasData>().notNull(),
    contacts: jsonb("contacts").$type<ContactEntry[]>().notNull().default([]),
    locationAddress: text("location_address"),
    mapsLink: text("maps_link"),
    musicUrl: text("music_url"),
    duitNowQrImage: text("duitnow_qr_image"),
    navbarConfig: jsonb("navbar_config")
      .$type<NavbarConfig>()
      .notNull()
      .default({}),
    rsvpConfig: jsonb("rsvp_config").$type<RsvpConfig>(),
    draftVersion: integer("draft_version").notNull().default(1),
    publishedData: jsonb("published_data").$type<PublishedCardData>(),
    publishedSlug: text("published_slug"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    publishedDraftVersion: integer("published_draft_version"),
    createdAt: timestamps.createdAt,
    updatedAt: timestamps.updatedAt,
  },
  (table) => [
    index("card_slug_idx").on(table.slug),
    index("card_published_slug_idx").on(table.publishedSlug),
  ],
);

export interface PublishedCardData {
  title: string;
  eventDate: string | null;
  seoDescription: string | null;
  canvasData: CanvasData;
  contacts: ContactEntry[];
  locationAddress: string | null;
  mapsLink: string | null;
  musicUrl: string | null;
  duitNowQrImage: string | null;
  navbarConfig: NavbarConfig;
  rsvpConfig: RsvpConfig | null;
}

export const cardSlugAlias = pgTable(
  "card_slug_alias",
  {
    slug: text("slug").primaryKey(),
    cardId: text("card_id")
      .notNull()
      .references(() => card.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("redirect"),
    createdAt: timestamps.createdAt,
  },
  (table) => [index("card_slug_alias_card_idx").on(table.cardId)],
);

export type CardRow = typeof card.$inferSelect;

export const instanceSettings = pgTable("instance_settings", {
  id: integer("id").primaryKey(),
  storageDriver: text("storage_driver").notNull().default("local"),
  s3Endpoint: text("s3_endpoint"),
  s3Region: text("s3_region"),
  s3Bucket: text("s3_bucket"),
  s3AccessKeyId: text("s3_access_key_id"),
  s3SecretKeyEnc: text("s3_secret_key_enc"),
  s3PublicBaseUrl: text("s3_public_base_url"),
  createdAt: timestamps.createdAt,
  updatedAt: timestamps.updatedAt,
});

export const imageAsset = pgTable(
  "image_asset",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => nanoid(12)),
    fileName: text("file_name").notNull(),
    storageDriver: text("storage_driver").notNull().default("local"),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    byteCount: integer("byte_count").notNull(),
    kind: text("kind").notNull().default("image"),
    createdAt: timestamps.createdAt,
  },
  (table) => [index("image_asset_created_at_idx").on(table.createdAt)],
);

export const rsvpResponse = pgTable(
  "rsvp_response",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => nanoid(12)),
    cardId: text("card_id")
      .notNull()
      .references(() => card.id, { onDelete: "cascade" }),
    guestName: text("guest_name").notNull(),
    phone: text("phone"),
    attending: boolean("attending").notNull(),
    pax: integer("pax").notNull().default(1),
    message: text("message"),
    receiptHash: text("receipt_hash"),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("rsvp_card_idx").on(table.cardId)],
);

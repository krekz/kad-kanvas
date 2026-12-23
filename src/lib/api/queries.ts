import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { z } from "zod";
import type { CardRow } from "../../db/schema";
import { canvasDataSchema, type CanvasData } from "../canvas/canvas.zod";
import {
  contactListSchema,
  navbarConfigSchema,
  type ContactEntry,
  type NavbarConfig,
  type NavbarFeature,
  type RsvpConfig,
  type RsvpListItem,
} from "../types";

export type CardDetail = Omit<
  CardRow,
  | "canvasData"
  | "contacts"
  | "navbarConfig"
  | "rsvpConfig"
  | "createdAt"
  | "updatedAt"
  | "draftVersion"
  | "publishedData"
  | "publishedSlug"
  | "publishedAt"
  | "publishedDraftVersion"
> & {
  createdAt: string;
  updatedAt: string;
  canvasData: CanvasData;
  contacts: ContactEntry[];
  navbarConfig: NavbarConfig;
  rsvpConfig: RsvpConfig | null;
  navbarButtons: NavbarFeature[];
};

export type CardEditorDetail = CardDetail & {
  draftVersion: number;
  publishedSlug: string | null;
  publishedAt: string | null;
  hasPublished: boolean;
  hasUnpublishedChanges: boolean;
};

export const cardDetailSchema = z.object({
  id: z.string(),
  slug: z.string().nullable(),
  title: z.string(),
  eventDate: z.string().nullable(),
  seoDescription: z.string().nullable(),
  canvasData: canvasDataSchema,
  contacts: contactListSchema,
  locationAddress: z.string().nullable(),
  mapsLink: z.string().nullable(),
  musicUrl: z.string().nullable(),
  duitNowQrImage: z.string().nullable(),
  navbarConfig: navbarConfigSchema,
  rsvpConfig: z.object({ message: z.string().optional() }).nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  navbarButtons: z.array(
    z.enum(["calendar", "contact", "giftQr", "location", "music", "rsvp"]),
  ),
});

export const cardEditorSchema = cardDetailSchema.extend({
  draftVersion: z.number(),
  publishedSlug: z.string().nullable(),
  publishedAt: z.string().nullable(),
  hasPublished: z.boolean(),
  hasUnpublishedChanges: z.boolean(),
});

export const rsvpListItemSchema = z.object({
  id: z.string(),
  cardId: z.string(),
  guestName: z.string(),
  phone: z.string().nullable(),
  attending: z.boolean(),
  pax: z.number(),
  message: z.string().nullable(),
  submittedAt: z.string(),
});

function absoluteUrl(path: string): string {
  if (typeof window !== "undefined") return path;
  const base =
    process.env.BETTER_AUTH_URL?.trim() ||
    `http://localhost:${process.env.PORT ?? "3100"}`;
  return `${base.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

export function publicCardUrl(slug: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/c/${slug}`;
}

export async function fetchJson<S extends z.ZodTypeAny>(
  url: string,
  schema: S,
  init?: RequestInit,
  fallback?: string,
): Promise<z.infer<S>> {
  const res = await fetch(absoluteUrl(url), {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const message = text || fallback || `Request failed (${res.status})`;
    if (res.status === 400 && url.includes("/canvas")) {
      throw new CanvasInvalidError(message);
    }
    throw new Error(message);
  }
  const data: unknown = await res.json().catch(() => null);
  return schema.parse(data);
}

export async function fetchOk(
  url: string,
  init?: RequestInit,
  fallback = "Request failed",
): Promise<void> {
  const res = await fetch(absoluteUrl(url), {
    credentials: "include",
    ...init,
  });
  if (!res.ok) throw new Error(fallback);
}

export function invalidateQueries(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
): void {
  void queryClient.invalidateQueries({ queryKey: [...queryKey] });
}

export class CanvasInvalidError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CanvasInvalidError";
  }
}

export function isCanvasInvalid(error: unknown): boolean {
  return (
    error instanceof CanvasInvalidError ||
    (error instanceof Error && error.name === "CanvasInvalidError")
  );
}

const draftVersions = new Map<string, number>();

export function setDraftVersion(cardId: string, version: number): void {
  draftVersions.set(cardId, version);
}

export function getDraftVersion(cardId: string): number {
  return draftVersions.get(cardId) ?? 1;
}

export function adoptDraftVersion(
  cardId: string,
  detail: CardEditorDetail,
): CardEditorDetail {
  setDraftVersion(cardId, detail.draftVersion);
  return detail;
}

let draftWriteTail: Promise<void> = Promise.resolve();

export function enqueueDraftWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = draftWriteTail.then(task);
  draftWriteTail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export class DraftConflictError extends Error {
  constructor() {
    super("This card changed elsewhere. Reload the latest draft.");
    this.name = "DraftConflictError";
  }
}

export function isDraftConflict(error: unknown): boolean {
  return (
    error instanceof DraftConflictError ||
    (error instanceof Error && error.name === "DraftConflictError")
  );
}

export async function fetchEditorJson(
  url: string,
  init: RequestInit,
  fallback?: string,
): Promise<CardEditorDetail> {
  const res = await fetch(absoluteUrl(url), {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  if (res.status === 409) throw new DraftConflictError();
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const message = text || fallback || `Request failed (${res.status})`;
    if (res.status === 400 && url.includes("/canvas")) {
      throw new CanvasInvalidError(message);
    }
    throw new Error(message);
  }
  const data: unknown = await res.json().catch(() => null);
  return cardEditorSchema.parse(data);
}

function draftWrite(
  url: string,
  init: RequestInit,
  fallback?: string,
): Promise<CardEditorDetail> {
  return enqueueDraftWrite(() => fetchEditorJson(url, init, fallback));
}

function versionedBody(cardId: string, extra: Record<string, unknown>): string {
  return JSON.stringify({
    ...extra,
    expectedDraftVersion: getDraftVersion(cardId),
  });
}

export function patchCardFields(
  cardId: string,
  updates: Record<string, unknown>,
  fallback?: string,
): Promise<CardEditorDetail> {
  return draftWrite(
    `/api/cards/${cardId}/fields`,
    { method: "PATCH", body: versionedBody(cardId, updates) },
    fallback,
  );
}

export function patchCardSettings(
  cardId: string,
  values: Record<string, unknown>,
): Promise<CardEditorDetail> {
  return draftWrite(
    `/api/cards/${cardId}`,
    { method: "PATCH", body: versionedBody(cardId, values) },
    "Save failed",
  );
}

export function publishCardRequest(cardId: string): Promise<CardEditorDetail> {
  return draftWrite(
    `/api/cards/${cardId}/publish`,
    { method: "POST", body: versionedBody(cardId, {}) },
    "Publish failed",
  );
}

export function unpublishCardRequest(
  cardId: string,
): Promise<CardEditorDetail> {
  return draftWrite(
    `/api/cards/${cardId}/publish`,
    { method: "DELETE", body: versionedBody(cardId, {}) },
    "Unpublish failed",
  );
}

export function rotateCardRequest(cardId: string): Promise<CardEditorDetail> {
  return draftWrite(
    `/api/cards/${cardId}/rotate`,
    { method: "POST", body: versionedBody(cardId, {}) },
    "Rotate failed",
  );
}

export const imageListItemSchema = z.object({
  id: z.string(),
  fileName: z.string(),
  width: z.number(),
  height: z.number(),
  byteCount: z.number(),
  kind: z.string(),
  createdAt: z.string(),
});

export function cardsListQueryOptions() {
  return queryOptions({
    queryKey: ["cards"],
    queryFn: () => fetchJson("/api/cards", z.array(cardEditorSchema)),
  });
}

export function cardOptions(id: string, fn?: () => Promise<CardEditorDetail>) {
  return queryOptions({
    queryKey: ["card", id],
    queryFn: fn ?? (() => fetchJson(`/api/cards/${id}`, cardEditorSchema)),
    enabled: !!id,
  });
}

export function publicCardOptions(
  slug: string,
  fn?: () => Promise<CardDetail>,
) {
  return queryOptions({
    queryKey: ["public-card", slug],
    queryFn: fn ?? (() => fetchJson(`/api/c/${slug}`, cardDetailSchema)),
    staleTime: 0,
  });
}

export function rsvpListOptions(
  cardId: string,
  fn?: () => Promise<RsvpListItem[]>,
) {
  return queryOptions({
    queryKey: ["rsvp", cardId],
    queryFn:
      fn ??
      (() =>
        fetchJson(`/api/cards/${cardId}/rsvp`, z.array(rsvpListItemSchema))),
  });
}

export const imagesQueryOptions = queryOptions({
  queryKey: ["images"],
  queryFn: () => fetchJson("/api/images", z.array(imageListItemSchema)),
});

export function putCardCanvas(
  cardId: string,
  canvasData: CanvasData,
): Promise<CardEditorDetail> {
  return draftWrite(
    `/api/cards/${cardId}/canvas`,
    {
      method: "PUT",
      body: versionedBody(cardId, { canvasData }),
    },
    "Save failed",
  );
}

export const rsvpMineSchema = z.object({
  attending: z.boolean(),
  guestName: z.string(),
  id: z.string(),
  message: z.string().nullable(),
  pax: z.number(),
  phone: z.string().nullable(),
});

export type OwnRsvp = z.infer<typeof rsvpMineSchema>;

export const RSVP_SUBMIT_FAILED =
  "We couldn't save your RSVP. Please try again.";

export function rsvpErrorMessage(status: number, body: string): string {
  if (status === 403)
    return "This response can only be edited from the device that submitted it.";
  if (status === 429)
    return "Too many attempts. Please wait a moment and try again.";
  return body || RSVP_SUBMIT_FAILED;
}

export async function fetchOwnRsvp(cardId: string): Promise<OwnRsvp | null> {
  const res = await fetch(absoluteUrl(`/api/cards/${cardId}/rsvp/mine`), {
    credentials: "include",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("lookup failed");
  const data: unknown = await res.json().catch(() => null);
  return rsvpMineSchema.parse(data);
}

export interface RsvpSubmitValue {
  attending: boolean;
  guestName: string;
  message: string | undefined;
  pax: number;
  phone: string;
}

export async function submitRsvp(args: {
  cardId: string;
  editId: string | null;
  value: RsvpSubmitValue;
}): Promise<string> {
  const res = await fetch(
    absoluteUrl(
      args.editId
        ? `/api/cards/${args.cardId}/rsvp/${args.editId}`
        : `/api/cards/${args.cardId}/rsvp`,
    ),
    {
      body: JSON.stringify({
        attending: args.value.attending,
        guestName: args.value.guestName,
        message: args.value.message || undefined,
        pax: args.value.attending ? args.value.pax : 0,
        phone: args.value.phone.trim() || undefined,
      }),
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      method: args.editId ? "PATCH" : "POST",
    },
  );
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(rsvpErrorMessage(res.status, body));
  }
  const data: unknown = await res.json().catch(() => null);
  const saved = rsvpMineSchema.pick({ id: true }).parse(data);
  return saved.id;
}

export const storageViewSchema = z.object({
  driver: z.string(),
  detectedKind: z.string(),
  suggestedDriver: z.string(),
  allowedDrivers: z.array(
    z.object({ id: z.string(), recommended: z.boolean() }),
  ),
  s3: z.object({
    endpoint: z.string(),
    region: z.string(),
    bucket: z.string(),
    accessKeyId: z.string(),
    hasSecret: z.boolean(),
    publicBaseUrl: z.string(),
  }),
  blobConfigured: z.boolean(),
  hasStoredConfig: z.boolean(),
});

export type StorageView = z.infer<typeof storageViewSchema>;

export const storageTestResultSchema = z.object({
  ok: z.boolean().optional(),
  error: z.string().optional(),
  message: z.string().optional(),
});

export interface StorageSettingsValues {
  driver: string;
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secret: string;
  publicBaseUrl: string;
}

export function storagePayloadOf(values: StorageSettingsValues) {
  const { driver } = values;
  return {
    driver,
    s3Endpoint: driver === "s3" ? values.endpoint.trim() || null : undefined,
    s3Region: driver === "s3" ? values.region.trim() || null : undefined,
    s3Bucket: driver === "s3" ? values.bucket.trim() || null : undefined,
    s3AccessKeyId:
      driver === "s3" ? values.accessKeyId.trim() || null : undefined,
    s3SecretAccessKey: values.secret || undefined,
    s3PublicBaseUrl:
      driver === "s3" ? values.publicBaseUrl.trim() || null : undefined,
  };
}

export type StoragePayload = ReturnType<typeof storagePayloadOf>;

export function storageSettingsQueryOptions() {
  return queryOptions({
    queryKey: ["storage-settings"],
    queryFn: () =>
      fetchJson(
        "/api/storage-settings",
        storageViewSchema,
        undefined,
        "Failed to load storage settings",
      ),
  });
}

export function storageTestRequest(payload: StoragePayload) {
  return fetchEditorRaw("/api/storage-settings", "POST", payload);
}

export function storageSaveRequest(payload: StoragePayload) {
  return fetchEditorRaw("/api/storage-settings", "PATCH", payload);
}

async function fetchEditorRaw(
  url: string,
  method: "POST" | "PATCH",
  payload: StoragePayload,
): Promise<Response> {
  return fetch(absoluteUrl(url), {
    method,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function resolveSlugRedirect(
  slug: string,
): Promise<string | null> {
  const res = await fetch(
    absoluteUrl(`/api/c/${encodeURIComponent(slug)}/resolve`),
    { credentials: "include" },
  );
  if (!res.ok) return null;
  const data: unknown = await res.json().catch(() => null);
  if (
    data !== null &&
    typeof data === "object" &&
    "slug" in data &&
    typeof data.slug === "string" &&
    data.slug !== slug
  ) {
    return data.slug;
  }
  return null;
}

import type { CanvasData } from "../canvas/canvas.zod";
import { parseCanvasData } from "../canvas/canvas.zod";
import type { CardDetail, CardEditorDetail } from "../api/queries";
import { resolvedNavbarButtons } from "../types";
import type { CardRow, PublishedCardData } from "../../db/schema";

export function emptyCanvas(): CanvasData {
  return {
    backgroundImage: { front: null, content: null },
    objects: [],
  };
}

export function normalizeLegacyFileUrls(
  value: string | null | undefined,
): string | null | undefined {
  if (!value) return value;
  return value.replace(/(^|["'\s(,])\/files\//g, "$1/api/files/");
}

function normalizeCanvasFileUrls(data: CanvasData): CanvasData {
  const normalizeUrl = (url: string | null | undefined) =>
    normalizeLegacyFileUrls(url) ?? null;
  const normalizeObject = (
    obj: CanvasData["objects"][number],
  ): CanvasData["objects"][number] => {
    const props = obj.props as Record<string, unknown>;
    let changed = false;
    const next: Record<string, unknown> = { ...props };
    if (typeof props.src === "string") {
      const fixed = normalizeLegacyFileUrls(props.src);
      if (fixed !== props.src) {
        next.src = fixed;
        changed = true;
      }
    }
    if (obj.props.type === "group") {
      next.children = obj.props.children.map((c) => normalizeObject(c));
      changed = true;
    }
    if (!changed) return obj;
    const rebuilt = parseCanvasData({
      backgroundImage: { front: null, content: null },
      objects: [{ ...obj, props: next }],
    });
    return rebuilt.value?.objects[0] ?? obj;
  };
  return {
    ...data,
    backgroundImage: {
      front: normalizeUrl(data.backgroundImage.front),
      content: normalizeUrl(data.backgroundImage.content),
    },
    objects: data.objects.map((o) => normalizeObject(o)),
  };
}

export function draftSnapshot(row: CardRow): PublishedCardData {
  return {
    title: row.title,
    eventDate: row.eventDate,
    seoDescription: row.seoDescription,
    canvasData: row.canvasData,
    contacts: row.contacts,
    locationAddress: row.locationAddress,
    mapsLink: row.mapsLink,
    musicUrl: row.musicUrl,
    duitNowQrImage: row.duitNowQrImage,
    navbarConfig: row.navbarConfig,
    rsvpConfig: row.rsvpConfig,
  };
}

export function toEditorDetail(
  row: CardRow,
  canvasOverride?: CanvasData,
): CardEditorDetail {
  const parsed = canvasOverride
    ? { value: canvasOverride, dropped: 0 }
    : parseCanvasData(row.canvasData);
  const canvasData = normalizeCanvasFileUrls(parsed.value ?? emptyCanvas());
  const hasPublished = row.publishedData !== null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    eventDate: row.eventDate,
    seoDescription: row.seoDescription,
    canvasData,
    contacts: row.contacts,
    locationAddress: row.locationAddress,
    mapsLink: row.mapsLink,
    musicUrl: row.musicUrl,
    duitNowQrImage: normalizeLegacyFileUrls(row.duitNowQrImage) ?? null,
    navbarConfig: row.navbarConfig,
    rsvpConfig: row.rsvpConfig ?? null,
    navbarButtons: resolvedNavbarButtons(row.navbarConfig),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    draftVersion: row.draftVersion,
    publishedSlug: row.publishedSlug,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    hasPublished,
    hasUnpublishedChanges:
      hasPublished && row.publishedDraftVersion !== row.draftVersion,
  };
}

export function toPublicDetail(row: CardRow): CardDetail | null {
  if (!row.publishedData || !row.publishedSlug || !row.publishedAt) {
    return null;
  }
  const published = row.publishedData;
  const parsed = parseCanvasData(published.canvasData);
  const canvasData = normalizeCanvasFileUrls(parsed.value ?? emptyCanvas());
  return {
    id: row.id,
    slug: row.publishedSlug,
    title: published.title,
    eventDate: published.eventDate,
    seoDescription: published.seoDescription,
    canvasData,
    contacts: published.contacts,
    locationAddress: published.locationAddress,
    mapsLink: published.mapsLink,
    musicUrl: published.musicUrl,
    duitNowQrImage: normalizeLegacyFileUrls(published.duitNowQrImage) ?? null,
    navbarConfig: published.navbarConfig,
    rsvpConfig: published.rsvpConfig ?? null,
    navbarButtons: resolvedNavbarButtons(published.navbarConfig),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.publishedAt.toISOString(),
  };
}

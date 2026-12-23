import { and, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { getDb } from "../../db/client.server";
import {
  card,
  cardSlugAlias,
  imageAsset,
  type CardRow,
  type PublishedCardData,
} from "../../db/schema";
import type { CanvasData } from "../canvas/canvas.zod";
import { parseCanvasData } from "../canvas/canvas.zod";
import type { CardDetail, CardEditorDetail } from "../api/queries";
import { renderableCanvasResourceIssue } from "../canvas/resource-issue";
import { slugSchema } from "../types";
import {
  draftSnapshot,
  emptyCanvas,
  normalizeLegacyFileUrls,
  toEditorDetail,
  toPublicDetail,
} from "./card-detail";
import { nanoid } from "../id";

export class PublishError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function listCards(): Promise<CardEditorDetail[]> {
  const db = getDb();
  const rows = await db.select().from(card).orderBy(desc(card.createdAt));
  return rows.map((r) => toEditorDetail(r));
}

async function getRowWhere(
  condition: ReturnType<typeof eq>,
): Promise<CardRow | null> {
  const db = getDb();
  const rows = await db.select().from(card).where(condition).limit(1);
  if (rows.length === 0) return null;
  return rows[0];
}

export async function getCard(id: string): Promise<CardEditorDetail | null> {
  const row = await getRowWhere(eq(card.id, id));
  return row ? toEditorDetail(row) : null;
}

export async function getCardBySlug(slug: string): Promise<CardDetail | null> {
  const row = await getRowWhere(eq(card.publishedSlug, slug));
  return row ? toPublicDetail(row) : null;
}

export type SlugResolution =
  | { kind: "published"; slug: string; card: CardDetail }
  | { kind: "redirect"; slug: string }
  | { kind: "none" };

export async function resolvePublicSlug(slug: string): Promise<SlugResolution> {
  const db = getDb();
  const retired = await db
    .select({ cardId: cardSlugAlias.cardId, kind: cardSlugAlias.kind })
    .from(cardSlugAlias)
    .where(eq(cardSlugAlias.slug, slug))
    .limit(1);
  if (retired[0]?.kind === "retired") return { kind: "none" };
  const row = await getRowWhere(eq(card.publishedSlug, slug));
  if (row) {
    const published = toPublicDetail(row);
    if (published) return { kind: "published", slug, card: published };
  }
  if (retired[0]?.kind === "redirect") {
    const owner = await getRowWhere(eq(card.id, retired[0].cardId));
    const publishedSlug = owner?.publishedSlug ?? null;
    if (publishedSlug) return { kind: "redirect", slug: publishedSlug };
  }
  return { kind: "none" };
}

async function slugOwner(
  slug: string,
): Promise<{ cardId: string; kind: "draft" | "published" | "alias" } | null> {
  const db = getDb();
  const draft = await db
    .select({ id: card.id })
    .from(card)
    .where(eq(card.slug, slug))
    .limit(1);
  if (draft[0]) return { cardId: draft[0].id, kind: "draft" };
  const published = await db
    .select({ id: card.id })
    .from(card)
    .where(eq(card.publishedSlug, slug))
    .limit(1);
  if (published[0]) return { cardId: published[0].id, kind: "published" };
  const alias = await db
    .select({ cardId: cardSlugAlias.cardId, kind: cardSlugAlias.kind })
    .from(cardSlugAlias)
    .where(eq(cardSlugAlias.slug, slug))
    .limit(1);
  if (alias[0]) {
    return { cardId: alias[0].cardId, kind: "alias" };
  }
  return null;
}

export async function assertDraftSlugAvailable(
  cardId: string,
  slug: string,
): Promise<void> {
  const owner = await slugOwner(slug);
  if (!owner || owner.cardId === cardId) {
    if (owner?.cardId === cardId) {
      const db = getDb();
      const alias = await db
        .select({ kind: cardSlugAlias.kind })
        .from(cardSlugAlias)
        .where(eq(cardSlugAlias.slug, slug))
        .limit(1);
      if (alias[0]?.kind === "retired") {
        throw new PublishError("That slug was retired and cannot be reused.");
      }
    }
    return;
  }
  throw new PublishError("That slug is already in use.");
}

export function validatePublishSlug(
  slug: string | null,
  publishedSlug: string | null,
): string {
  if (!slug) throw new PublishError("Set a slug before publishing.");
  if (slug === publishedSlug) return slug;
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success || !parsed.data) {
    throw new PublishError(
      parsed.success
        ? "Set a slug before publishing."
        : (parsed.error.issues[0]?.message ?? "Invalid slug"),
    );
  }
  return parsed.data;
}

export function collectLocalFileNames(data: PublishedCardData): Set<string> {
  const canvasData: unknown = data.canvasData;
  if (
    canvasData === null ||
    typeof canvasData !== "object" ||
    !("backgroundImage" in canvasData)
  )
    return new Set<string>();
  const names = new Set<string>();
  const add = (value: string | null | undefined) => {
    const fixed = normalizeLegacyFileUrls(value) ?? null;
    if (fixed?.startsWith("/api/files/")) {
      names.add(fixed.slice("/api/files/".length));
    }
  };
  add(data.canvasData.backgroundImage.front);
  add(data.canvasData.backgroundImage.content);
  add(data.duitNowQrImage);
  const walk = (objects: CanvasData["objects"]) => {
    for (const object of objects) {
      const props = object.props;
      if (props.type === "image" || props.type === "element") add(props.src);
      if (props.type === "group") walk(props.children);
    }
  };
  walk(data.canvasData.objects);
  return names;
}

async function assertLocalImagesExist(data: PublishedCardData): Promise<void> {
  const names = collectLocalFileNames(data);
  if (names.size === 0) return;
  const db = getDb();
  const rows = await db
    .select({ fileName: imageAsset.fileName })
    .from(imageAsset)
    .where(inArray(imageAsset.fileName, [...names]));
  const found = new Set(rows.map((r) => r.fileName));
  for (const name of names) {
    if (!found.has(name)) {
      throw new PublishError(`A referenced image is missing: ${name}`);
    }
  }
}

function imageUrlMatches(
  value: string | null | undefined,
  fileName: string,
): boolean {
  const fixed = normalizeLegacyFileUrls(value) ?? null;
  return fixed === `/api/files/${fileName}`;
}

function removeImageFromObjects(
  objects: CanvasData["objects"],
  fileName: string,
): CanvasData["objects"] {
  const kept: CanvasData["objects"] = [];
  for (const object of objects) {
    const props = object.props;
    if (props.type === "image" || props.type === "element") {
      if (imageUrlMatches(props.src, fileName)) continue;
    }
    if (props.type === "group") {
      kept.push({
        ...object,
        props: {
          ...props,
          children: removeImageFromObjects(props.children, fileName),
        },
      });
      continue;
    }
    kept.push(object);
  }
  return kept;
}

function removeImageFromSnapshot(
  data: PublishedCardData,
  fileName: string,
): PublishedCardData {
  const canvasData: unknown = data.canvasData;
  const backgroundImage: { front?: unknown; content?: unknown } = (() => {
    if (canvasData === null || typeof canvasData !== "object") {
      return { front: null, content: null };
    }
    if (!("backgroundImage" in canvasData)) {
      return { front: null, content: null };
    }
    const bg: unknown = canvasData.backgroundImage;
    if (bg === null || typeof bg !== "object") {
      return { front: null, content: null };
    }
    return {
      front: "front" in bg ? bg.front : null,
      content: "content" in bg ? bg.content : null,
    };
  })();
  const parsedObjects = parseCanvasData(data.canvasData);
  const objects: CanvasData["objects"] = parsedObjects.value?.objects ?? [];
  return {
    ...data,
    canvasData: {
      ...data.canvasData,
      backgroundImage: {
        front: imageUrlMatches(
          typeof backgroundImage.front === "string"
            ? backgroundImage.front
            : null,
          fileName,
        )
          ? null
          : typeof backgroundImage.front === "string"
            ? backgroundImage.front
            : null,
        content: imageUrlMatches(
          typeof backgroundImage.content === "string"
            ? backgroundImage.content
            : null,
          fileName,
        )
          ? null
          : typeof backgroundImage.content === "string"
            ? backgroundImage.content
            : null,
      },
      objects: removeImageFromObjects(objects, fileName),
    },
    duitNowQrImage: imageUrlMatches(data.duitNowQrImage, fileName)
      ? null
      : data.duitNowQrImage,
  };
}

export async function removeImageReferences(fileName: string): Promise<void> {
  const db = getDb();
  const rows = await db.select().from(card);
  const updates = rows.flatMap((row) => {
    const draft = draftSnapshot(row);
    const cleanedDraft = removeImageFromSnapshot(draft, fileName);
    const draftChanged =
      JSON.stringify(cleanedDraft.canvasData) !==
        JSON.stringify(draft.canvasData) ||
      cleanedDraft.duitNowQrImage !== draft.duitNowQrImage;
    const cleanedPublished = row.publishedData
      ? removeImageFromSnapshot(row.publishedData, fileName)
      : null;
    const publishedChanged =
      cleanedPublished !== null &&
      JSON.stringify(cleanedPublished) !== JSON.stringify(row.publishedData);
    if (!draftChanged && !publishedChanged) return [];
    return [
      db
        .update(card)
        .set({
          ...(draftChanged
            ? {
                canvasData: cleanedDraft.canvasData,
                duitNowQrImage: cleanedDraft.duitNowQrImage,
                draftVersion: sql`${card.draftVersion} + 1`,
              }
            : {}),
          ...(publishedChanged ? { publishedData: cleanedPublished } : {}),
          updatedAt: new Date(),
        })
        .where(eq(card.id, row.id)),
    ];
  });
  await Promise.all(updates);
}

export async function imageIsReferenced(fileName: string): Promise<boolean> {
  const target = `/api/files/${fileName}`;
  const db = getDb();
  const rows = await db.select().from(card);
  const legacy = `/files/${fileName}`;
  for (const row of rows) {
    const drafts = [draftSnapshot(row), row.publishedData].filter(
      (data): data is PublishedCardData =>
        data !== null && typeof data === "object" && "canvasData" in data,
    );
    for (const data of drafts) {
      if (collectLocalFileNames(data).has(fileName)) return true;
      const text = JSON.stringify(data.canvasData);
      if (text.includes(target) || text.includes(legacy)) return true;
    }
  }
  return false;
}

export async function createCard(input?: {
  title?: string;
  slug?: string | null;
  eventDate?: string | null;
}): Promise<CardEditorDetail> {
  const db = getDb();
  const id = nanoid(8);
  const [row] = await db
    .insert(card)
    .values({
      id,
      title: input?.title?.trim() || "Invitation",
      slug: null,
      eventDate: input?.eventDate ?? null,
      canvasData: emptyCanvas(),
    })
    .returning();
  return toEditorDetail(row);
}

export type CardFieldUpdates = Partial<{
  title: string;
  slug: string | null;
  eventDate: string | null;
  seoDescription: string | null;
  contacts: CardRow["contacts"];
  locationAddress: string | null;
  mapsLink: string | null;
  musicUrl: string | null;
  duitNowQrImage: string | null;
  navbarConfig: CardRow["navbarConfig"];
  rsvpConfig: CardRow["rsvpConfig"];
}>;

export async function updateCardFields(
  id: string,
  updates: CardFieldUpdates,
  expectedDraftVersion: number,
): Promise<CardEditorDetail | null | "conflict"> {
  const db = getDb();
  if ("slug" in updates && updates.slug) {
    await assertDraftSlugAvailable(id, updates.slug);
  }
  const rows = await db
    .update(card)
    .set({
      ...updates,
      draftVersion: sql`${card.draftVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(and(eq(card.id, id), eq(card.draftVersion, expectedDraftVersion)))
    .returning();
  if (rows.length === 0) {
    const exists = await getRowWhere(eq(card.id, id));
    return exists ? "conflict" : null;
  }
  return toEditorDetail(rows[0]);
}

export async function updateCardCanvas(
  id: string,
  canvasData: CanvasData,
  expectedDraftVersion: number,
): Promise<CardEditorDetail | null | "conflict"> {
  const db = getDb();
  const rows = await db
    .update(card)
    .set({
      canvasData,
      draftVersion: sql`${card.draftVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(and(eq(card.id, id), eq(card.draftVersion, expectedDraftVersion)))
    .returning();
  if (rows.length === 0) {
    const exists = await getRowWhere(eq(card.id, id));
    return exists ? "conflict" : null;
  }
  return toEditorDetail(rows[0], canvasData);
}

function snapshotFromDraft(
  row: CardRow,
  canvasData: CanvasData,
): PublishedCardData {
  return {
    ...draftSnapshot(row),
    canvasData,
  };
}

export async function publishCard(
  id: string,
  expectedDraftVersion: number,
): Promise<CardEditorDetail | null | "conflict"> {
  const db = getDb();
  const row = await getRowWhere(eq(card.id, id));
  if (!row) return null;
  const slug = validatePublishSlug(row.slug, row.publishedSlug);
  await assertDraftSlugAvailable(id, slug);
  const parsed = parseCanvasData(row.canvasData);
  if (!parsed.value || parsed.dropped > 0) {
    throw new PublishError(
      "Canvas data is invalid. Fix the highlighted objects and save again.",
    );
  }
  const snapshot = snapshotFromDraft(row, parsed.value);
  const resourceIssue = renderableCanvasResourceIssue(
    snapshot.canvasData.objects,
  );
  if (resourceIssue) throw new PublishError(resourceIssue);
  await assertLocalImagesExist(snapshot);

  const previousPublishedSlug = row.publishedSlug;
  const rows = await db
    .update(card)
    .set({
      publishedData: snapshot,
      publishedSlug: slug,
      publishedAt: new Date(),
      publishedDraftVersion: expectedDraftVersion,
      updatedAt: new Date(),
    })
    .where(and(eq(card.id, id), eq(card.draftVersion, expectedDraftVersion)))
    .returning();
  if (rows.length === 0) return "conflict";

  if (previousPublishedSlug && previousPublishedSlug !== slug) {
    await db
      .insert(cardSlugAlias)
      .values({ slug: previousPublishedSlug, cardId: id, kind: "redirect" })
      .onConflictDoUpdate({
        target: cardSlugAlias.slug,
        set: { cardId: id, kind: "redirect" },
      });
  }
  await db
    .delete(cardSlugAlias)
    .where(and(eq(cardSlugAlias.slug, slug), eq(cardSlugAlias.cardId, id)));
  return toEditorDetail(rows[0]);
}

export async function unpublishCard(
  id: string,
  expectedDraftVersion: number,
): Promise<CardEditorDetail | null | "conflict"> {
  const db = getDb();
  const rows = await db
    .update(card)
    .set({
      publishedData: null,
      publishedSlug: null,
      publishedAt: null,
      publishedDraftVersion: null,
      updatedAt: new Date(),
    })
    .where(and(eq(card.id, id), eq(card.draftVersion, expectedDraftVersion)))
    .returning();
  if (rows.length === 0) {
    const exists = await getRowWhere(eq(card.id, id));
    return exists ? "conflict" : null;
  }
  return toEditorDetail(rows[0]);
}

function randomSlug(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export async function rotateCardSlug(
  id: string,
  expectedDraftVersion: number,
): Promise<CardEditorDetail | null | "conflict"> {
  const db = getDb();
  const row = await getRowWhere(eq(card.id, id));
  if (!row || !row.publishedSlug) return null;

  let slug = randomSlug();
  for (let attempt = 0; attempt < 10; attempt++) {
    const owner = await slugOwner(slug);
    if (!owner) break;
    slug = randomSlug();
    if (attempt === 9)
      throw new PublishError("Could not generate a fresh link. Try again.");
  }

  const parsed = parseCanvasData(row.canvasData);
  if (!parsed.value || parsed.dropped > 0) {
    throw new PublishError(
      "Canvas data is invalid. Fix the highlighted objects and save again.",
    );
  }
  const snapshot = snapshotFromDraft(row, parsed.value);
  const resourceIssue = renderableCanvasResourceIssue(
    snapshot.canvasData.objects,
  );
  if (resourceIssue) throw new PublishError(resourceIssue);
  await assertLocalImagesExist(snapshot);

  const rows = await db
    .update(card)
    .set({
      slug,
      draftVersion: sql`${card.draftVersion} + 1`,
      publishedData: snapshot,
      publishedSlug: slug,
      publishedAt: new Date(),
      publishedDraftVersion: expectedDraftVersion + 1,
      updatedAt: new Date(),
    })
    .where(and(eq(card.id, id), eq(card.draftVersion, expectedDraftVersion)))
    .returning();
  if (rows.length === 0) return "conflict";

  await db
    .update(cardSlugAlias)
    .set({ kind: "retired" })
    .where(eq(cardSlugAlias.cardId, id));
  await db
    .insert(cardSlugAlias)
    .values([{ slug: row.publishedSlug, cardId: id, kind: "retired" }])
    .onConflictDoUpdate({
      target: cardSlugAlias.slug,
      set: { cardId: id, kind: "retired" },
    });
  return toEditorDetail(rows[0]);
}

export async function deleteCard(id: string): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .delete(card)
    .where(eq(card.id, id))
    .returning({ id: card.id });
  return rows.length > 0;
}

export async function cardIsPublished(id: string): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .select({ publishedSlug: card.publishedSlug })
    .from(card)
    .where(eq(card.id, id))
    .limit(1);
  if (rows.length === 0) return false;
  return rows[0].publishedSlug !== null;
}

export async function listPublishedCardIds(): Promise<string[]> {
  const db = getDb();
  const rows = await db
    .select({ id: card.id })
    .from(card)
    .where(isNotNull(card.publishedSlug));
  return rows.map((r) => r.id);
}

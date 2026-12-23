import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { getDb, dbReady } from "../../src/db/client.server";
import { cardSlugAlias, imageAsset } from "../../src/db/schema";
import type { CardEditorDetail } from "../../src/lib/api/queries";
import {
  createCard,
  deleteCard,
  getCard,
  getCardBySlug,
  publishCard,
  resolvePublicSlug,
  rotateCardSlug,
  unpublishCard,
  updateCardCanvas,
  updateCardFields,
  imageIsReferenced,
  removeImageReferences,
  PublishError,
} from "../../src/lib/server/cards.server";

const createdIds: string[] = [];
const createdAssets: string[] = [];

function track(detail: CardEditorDetail): CardEditorDetail {
  createdIds.push(detail.id);
  return detail;
}

beforeAll(async () => {
  await dbReady();
});

afterAll(async () => {
  const db = getDb();
  for (const id of createdAssets) {
    await db.delete(imageAsset).where(eq(imageAsset.id, id));
  }
  for (const id of createdIds) {
    await deleteCard(id);
  }
});

describe("publish lifecycle (integration)", () => {
  test("new card starts draft-only and invisible publicly", async () => {
    const made = track(await createCard({ title: "Lifecycle One" }));
    expect(made.slug).toBeNull();
    expect(made.hasPublished).toBe(false);
    expect(made.draftVersion).toBe(1);
    expect(await getCardBySlug("anything")).toBeNull();
  });

  test("publish without slug is rejected", async () => {
    const made = track(await createCard({ title: "No Slug" }));
    await expect(publishCard(made.id, made.draftVersion)).rejects.toThrow(
      PublishError,
    );
  });

  test("draft edits stay invisible until publish; publish snapshots them", async () => {
    const made = track(await createCard({ title: "Lifecycle Two" }));
    const withSlug = await updateCardFields(
      made.id,
      { slug: "life-two" },
      made.draftVersion,
    );
    expect(withSlug).not.toBe("conflict");
    if (!withSlug || withSlug === "conflict")
      throw new Error("slug save failed");

    const publishedResult = await publishCard(made.id, withSlug.draftVersion);
    expect(publishedResult).not.toBe("conflict");
    if (!publishedResult || publishedResult === "conflict")
      throw new Error("publish failed");
    expect(publishedResult.hasPublished).toBe(true);
    expect(publishedResult.hasUnpublishedChanges).toBe(false);
    expect(publishedResult.publishedSlug).toBe("life-two");

    const live = await getCardBySlug("life-two");
    expect(live?.title).toBe("Lifecycle Two");

    const edited = await updateCardFields(
      made.id,
      { title: "Draft Only Title" },
      publishedResult.draftVersion,
    );
    if (!edited || edited === "conflict") throw new Error("draft edit failed");
    expect(edited.hasUnpublishedChanges).toBe(true);
    const liveAfterEdit = await getCardBySlug("life-two");
    expect(liveAfterEdit?.title).toBe("Lifecycle Two");
  });

  test("stale version returns conflict on fields, canvas, publish, unpublish", async () => {
    const made = track(await createCard({ title: "Lifecycle Three" }));
    const v1 = made.draftVersion;
    const saved = await updateCardFields(made.id, { slug: "life-three" }, v1);
    if (!saved || saved === "conflict") throw new Error("setup save failed");

    expect(await updateCardFields(made.id, { title: "Stale" }, v1)).toBe(
      "conflict",
    );
    expect(
      await updateCardCanvas(
        made.id,
        {
          backgroundImage: { front: null, content: null },
          objects: [],
        },
        v1,
      ),
    ).toBe("conflict");
    expect(await publishCard(made.id, v1)).toBe("conflict");
    expect(await unpublishCard(made.id, v1)).toBe("conflict");
  });

  test("manual rename redirects old slug; rotation retires every old slug", async () => {
    const made = track(await createCard({ title: "Lifecycle Four" }));
    let current = await updateCardFields(
      made.id,
      { slug: "before-rename" },
      made.draftVersion,
    );
    if (!current || current === "conflict") throw new Error("slug save failed");
    const pub1 = await publishCard(made.id, current.draftVersion);
    if (!pub1 || pub1 === "conflict") throw new Error("publish 1 failed");

    current = await updateCardFields(
      made.id,
      { slug: "after-rename" },
      pub1.draftVersion,
    );
    if (!current || current === "conflict")
      throw new Error("rename save failed");
    const pub2 = await publishCard(made.id, current.draftVersion);
    if (!pub2 || pub2 === "conflict") throw new Error("publish 2 failed");

    const alias = await resolvePublicSlug("before-rename");
    expect(alias.kind).toBe("redirect");
    if (alias.kind === "redirect") expect(alias.slug).toBe("after-rename");
    expect(await getCardBySlug("before-rename")).toBeNull();

    const rotated = await rotateCardSlug(made.id, pub2.draftVersion);
    if (!rotated || rotated === "conflict") throw new Error("rotate failed");
    const fresh = rotated.publishedSlug;
    expect(fresh).not.toBeNull();
    expect(fresh).not.toBe("after-rename");
    expect((await resolvePublicSlug("before-rename")).kind).toBe("none");
    expect((await resolvePublicSlug("after-rename")).kind).toBe("none");
    const live = await getCardBySlug(fresh ?? "");
    expect(live?.slug).toBe(fresh);
  });

  test("unpublish hides public card but keeps draft; republish restores", async () => {
    const made = track(await createCard({ title: "Lifecycle Five" }));
    const withSlug = await updateCardFields(
      made.id,
      { slug: "life-five" },
      made.draftVersion,
    );
    if (!withSlug || withSlug === "conflict")
      throw new Error("slug save failed");
    const pub = await publishCard(made.id, withSlug.draftVersion);
    if (!pub || pub === "conflict") throw new Error("publish failed");
    expect(await getCardBySlug("life-five")).not.toBeNull();

    const unpub = await unpublishCard(made.id, pub.draftVersion);
    if (!unpub || unpub === "conflict") throw new Error("unpublish failed");
    expect(unpub.hasPublished).toBe(false);
    expect(await getCardBySlug("life-five")).toBeNull();
    expect((await resolvePublicSlug("life-five")).kind).toBe("none");

    const repub = await publishCard(made.id, unpub.draftVersion);
    if (!repub || repub === "conflict") throw new Error("republish failed");
    expect(await getCardBySlug("life-five")).not.toBeNull();
  });

  test("strict publish blocks missing local images; referenced images cannot be deleted", async () => {
    const made = track(await createCard({ title: "Lifecycle Six" }));
    const withSlug = await updateCardFields(
      made.id,
      { slug: "life-six" },
      made.draftVersion,
    );
    if (!withSlug || withSlug === "conflict")
      throw new Error("slug save failed");
    const canvasSaved = await updateCardCanvas(
      made.id,
      {
        backgroundImage: {
          front: "/api/files/missing-publish-test.webp",
          content: null,
        },
        objects: [],
      },
      withSlug.draftVersion,
    );
    if (!canvasSaved || canvasSaved === "conflict")
      throw new Error("canvas save failed");
    await expect(
      publishCard(made.id, canvasSaved.draftVersion),
    ).rejects.toThrow(PublishError);

    const db = getDb();
    const inserted = await db
      .insert(imageAsset)
      .values({
        fileName: "missing-publish-test.webp",
        storageDriver: "local",
        width: 10,
        height: 10,
        byteCount: 10,
        kind: "image",
      })
      .returning();
    if (inserted.length === 0) throw new Error("asset insert failed");
    createdAssets.push(inserted[0].id);
    expect(await imageIsReferenced("missing-publish-test.webp")).toBe(true);

    const pub = await publishCard(made.id, canvasSaved.draftVersion);
    if (!pub || pub === "conflict")
      throw new Error("publish with asset failed");
    expect(pub.hasPublished).toBe(true);
  });

  test("slug ownership: another card cannot claim a reserved slug", async () => {
    const first = track(await createCard({ title: "Owner One" }));
    const second = track(await createCard({ title: "Owner Two" }));
    const savedFirst = await updateCardFields(
      first.id,
      { slug: "reserved-slug" },
      first.draftVersion,
    );
    if (!savedFirst || savedFirst === "conflict")
      throw new Error("first slug save failed");
    await expect(
      updateCardFields(
        second.id,
        { slug: "reserved-slug" },
        second.draftVersion,
      ),
    ).rejects.toThrow(PublishError);
  });

  test("gift QR persists through shared fields path", async () => {
    const made = track(await createCard({ title: "Lifecycle Seven" }));
    const saved = await updateCardFields(
      made.id,
      { duitNowQrImage: "/api/files/qr-test.webp" },
      made.draftVersion,
    );
    if (!saved || saved === "conflict") throw new Error("qr save failed");
    expect(saved.duitNowQrImage).toBe("/api/files/qr-test.webp");
    const reread = await getCard(made.id);
    expect(reread?.duitNowQrImage).toBe("/api/files/qr-test.webp");
  });

  test("alias rows cascade away with the card", async () => {
    const made = track(await createCard({ title: "Lifecycle Eight" }));
    let current = await updateCardFields(
      made.id,
      { slug: "alias-first" },
      made.draftVersion,
    );
    if (!current || current === "conflict") throw new Error("slug save failed");
    const pub1 = await publishCard(made.id, current.draftVersion);
    if (!pub1 || pub1 === "conflict") throw new Error("publish failed");
    current = await updateCardFields(
      made.id,
      { slug: "alias-second" },
      pub1.draftVersion,
    );
    if (!current || current === "conflict") throw new Error("rename failed");
    const pub2 = await publishCard(made.id, current.draftVersion);
    if (!pub2 || pub2 === "conflict") throw new Error("republish failed");

    const db = getDb();
    const before = await db
      .select()
      .from(cardSlugAlias)
      .where(eq(cardSlugAlias.cardId, made.id));
    expect(before.length).toBeGreaterThan(0);

    await deleteCard(made.id);
    const after = await db
      .select()
      .from(cardSlugAlias)
      .where(eq(cardSlugAlias.cardId, made.id));
    expect(after.length).toBe(0);
    expect(await getCard(made.id)).toBeNull();
  });
});

describe("event date via shared fields path", () => {
  test("eventDate persists to the draft through updateCardFields", async () => {
    const made = track(await createCard({ title: "Date Flow" }));
    const saved = await updateCardFields(
      made.id,
      { eventDate: "2026-12-25T11:00" },
      made.draftVersion,
    );
    if (!saved || saved === "conflict") throw new Error("date save failed");
    expect(saved.eventDate).toBe("2026-12-25T11:00");
    const reread = await getCard(made.id);
    expect(reread?.eventDate).toBe("2026-12-25T11:00");

    const cleared = await updateCardFields(
      made.id,
      { eventDate: null },
      saved.draftVersion,
    );
    if (!cleared || cleared === "conflict")
      throw new Error("date clear failed");
    expect(cleared.eventDate).toBeNull();
  });
});

describe("forced image removal (integration)", () => {
  test("removeImageReferences strips objects, backgrounds, QR, published copy", async () => {
    const fileName = "force-remove-test.webp";
    const src = `/api/files/${fileName}`;
    const made = track(await createCard({ title: "Force Remove" }));
    const withSlug = await updateCardFields(
      made.id,
      { slug: "force-remove", duitNowQrImage: src },
      made.draftVersion,
    );
    if (!withSlug || withSlug === "conflict") throw new Error("setup failed");
    const canvasSaved = await updateCardCanvas(
      made.id,
      {
        backgroundImage: { front: src, content: src },
        objects: [
          {
            id: "img1",
            name: "Photo",
            props: {
              type: "image",
              left: 0,
              top: 0,
              src,
              width: 100,
              height: 50,
            },
          },
          {
            id: "g1",
            name: "Group",
            props: {
              type: "group",
              left: 0,
              top: 0,
              width: 100,
              height: 100,
              children: [
                {
                  id: "img2",
                  name: "Nested",
                  props: {
                    type: "element",
                    left: 0,
                    top: 0,
                    src,
                    width: 10,
                    height: 10,
                  },
                },
                {
                  id: "t1",
                  name: "Keep me",
                  props: {
                    type: "text",
                    left: 0,
                    top: 0,
                    width: 50,
                    height: 20,
                    fill: "#000000",
                    fontFamily: "Manrope",
                    fontSize: 16,
                    fontWeight: "normal",
                    text: "keep",
                    textAlign: "left",
                  },
                },
              ],
            },
          },
        ],
      },
      withSlug.draftVersion,
    );
    if (!canvasSaved || canvasSaved === "conflict")
      throw new Error("canvas setup failed");

    const db = getDb();
    const inserted = await db
      .insert(imageAsset)
      .values({
        fileName,
        storageDriver: "local",
        width: 100,
        height: 50,
        byteCount: 10,
        kind: "image",
      })
      .returning();
    if (inserted.length === 0) throw new Error("asset insert failed");
    createdAssets.push(inserted[0].id);

    const pub = await publishCard(made.id, canvasSaved.draftVersion);
    if (!pub || pub === "conflict") throw new Error("publish failed");
    expect(await imageIsReferenced(fileName)).toBe(true);

    await removeImageReferences(fileName);

    expect(await imageIsReferenced(fileName)).toBe(false);
    const after = await getCard(made.id);
    expect(after?.duitNowQrImage).toBeNull();
    expect(after?.canvasData.backgroundImage.front).toBeNull();
    expect(after?.canvasData.backgroundImage.content).toBeNull();
    expect(after?.draftVersion).toBeGreaterThan(pub.draftVersion);
    const serialized = JSON.stringify(after?.canvasData);
    expect(serialized).not.toContain(fileName);
    expect(serialized).toContain("keep");
    const live = await getCardBySlug("force-remove");
    expect(JSON.stringify(live?.canvasData)).not.toContain(fileName);
    expect(live?.duitNowQrImage).toBeNull();
  });
});

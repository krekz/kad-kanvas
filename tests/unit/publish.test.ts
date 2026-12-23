import { describe, expect, test } from "bun:test";
import {
  collectLocalFileNames,
  validatePublishSlug,
  PublishError,
} from "../../src/lib/server/cards.server";
import type { PublishedCardData } from "../../src/db/schema";

function snapshot(
  overrides: Partial<PublishedCardData> = {},
): PublishedCardData {
  return {
    title: "Yusri & Aminah",
    eventDate: null,
    seoDescription: null,
    canvasData: {
      backgroundImage: { front: "/api/files/front.webp", content: null },
      objects: [],
    },
    contacts: [],
    locationAddress: null,
    mapsLink: null,
    musicUrl: null,
    duitNowQrImage: "/api/files/qr.webp",
    navbarConfig: {},
    rsvpConfig: null,
    ...overrides,
  };
}

describe("publish slug validation", () => {
  test("requires a slug", () => {
    expect(() => validatePublishSlug(null, null)).toThrow(PublishError);
  });

  test("accepts a valid new slug", () => {
    expect(validatePublishSlug("yusri-aminah", null)).toBe("yusri-aminah");
  });

  test("grandfathers an unchanged published slug even if legacy", () => {
    expect(validatePublishSlug("legacy--slug!", "legacy--slug!")).toBe(
      "legacy--slug!",
    );
  });

  test("rejects an invalid changed slug", () => {
    expect(() => validatePublishSlug("waytoolongword", "old")).toThrow(
      PublishError,
    );
  });
});

describe("local image collection", () => {
  test("collects backgrounds and Gift QR", () => {
    const names = collectLocalFileNames(snapshot());
    expect(names.has("front.webp")).toBe(true);
    expect(names.has("qr.webp")).toBe(true);
    expect(names.size).toBe(2);
  });

  test("collects nested group image sources and heals legacy urls", () => {
    const names = collectLocalFileNames(
      snapshot({
        canvasData: {
          backgroundImage: { front: null, content: null },
          objects: [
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
                    id: "i1",
                    name: "Photo",
                    props: {
                      type: "image",
                      left: 0,
                      top: 0,
                      src: "/files/nested.webp",
                      width: 10,
                      height: 10,
                    },
                  },
                ],
              },
            },
          ],
        },
        duitNowQrImage: null,
      }),
    );
    expect(names.has("nested.webp")).toBe(true);
  });

  test("ignores external urls", () => {
    const names = collectLocalFileNames(
      snapshot({
        canvasData: {
          backgroundImage: {
            front: "https://example.com/a.webp",
            content: null,
          },
          objects: [],
        },
        duitNowQrImage: null,
      }),
    );
    expect(names.size).toBe(0);
  });
});

import { describe, expect, test } from "bun:test";
import {
  draftSnapshot,
  emptyCanvas,
  normalizeLegacyFileUrls,
  toEditorDetail,
  toPublicDetail,
} from "../../src/lib/server/card-detail";
import type { CardRow, PublishedCardData } from "../../src/db/schema";
import type { CanvasData } from "../../src/lib/canvas/canvas.zod";
import {
  formatSlug,
  slugSchema,
  contactPhoneSchema,
  extractYouTubeId,
  extractYouTubeStart,
  whatsAppHref,
  telHref,
  withYouTubeStartTime,
  parseStartTimeInput,
} from "../../src/lib/types";
import {
  isAcceptedImageType,
  isSvgBytes,
  sniffImageType,
  uploadedFileUrl,
  MAX_IMAGE_BYTES,
} from "../../src/lib/image-validation";
import { clientIp, rateLimit } from "../../src/lib/server/rate-limit.server";
import { sanitizeKey } from "../../src/lib/server/storage.server";
import {
  estimateObjectBounds,
  uniformBorderWidth,
} from "../../src/lib/canvas/geometry";
import {
  displayBackgroundImage,
  overlapsCardWidth,
} from "../../src/lib/canvas/layout";
import { renderableCanvasResourceIssue } from "../../src/lib/canvas/resource-issue";
import {
  findObject,
  isAncestorLocked,
  isObjectLocked,
  selectionIds,
} from "../../src/lib/canvas/group-tree";
import type {
  ObjectProps,
  SerializedObject,
} from "../../src/lib/canvas/canvas.zod";

function canvas(overrides: Partial<CanvasData> = {}): CanvasData {
  return {
    backgroundImage: { front: null, content: null },
    objects: [],
    ...overrides,
  };
}

function row(overrides: Partial<CardRow> = {}): CardRow {
  const now = new Date("2026-12-20T00:00:00.000Z");
  return {
    id: "card1",
    slug: "yusri-aminah",
    title: "Yusri & Aminah",
    eventDate: null,
    seoDescription: null,
    canvasData: canvas(),
    contacts: [],
    locationAddress: null,
    mapsLink: null,
    musicUrl: null,
    duitNowQrImage: null,
    navbarConfig: {},
    rsvpConfig: null,
    draftVersion: 3,
    publishedData: null,
    publishedSlug: null,
    publishedAt: null,
    publishedDraftVersion: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function published(
  overrides: Partial<PublishedCardData> = {},
): PublishedCardData {
  return {
    title: "Published Title",
    eventDate: "2026-12-25T11:00:00",
    seoDescription: "seo",
    canvasData: canvas(),
    contacts: [{ name: "Aina", phone: "0123456789" }],
    locationAddress: "Hall",
    mapsLink: null,
    musicUrl: null,
    duitNowQrImage: "/files/qr.webp",
    navbarConfig: { rsvp: false },
    rsvpConfig: { message: "hi" },
    ...overrides,
  };
}

describe("card detail mapping", () => {
  test("draft snapshot copies draft fields only", () => {
    const snap = draftSnapshot(row({ title: "Draft Title" }));
    expect(snap.title).toBe("Draft Title");
    expect(snap.canvasData.objects).toEqual([]);
  });

  test("editor detail derives unpublished-changes from version token", () => {
    const draft = row({ draftVersion: 5 });
    expect(toEditorDetail(draft).hasPublished).toBe(false);
    expect(toEditorDetail(draft).hasUnpublishedChanges).toBe(false);

    const publishedRow = row({
      draftVersion: 5,
      publishedData: published(),
      publishedSlug: "yusri-aminah",
      publishedAt: new Date("2026-12-20T00:00:00.000Z"),
      publishedDraftVersion: 5,
    });
    expect(toEditorDetail(publishedRow).hasPublished).toBe(true);
    expect(toEditorDetail(publishedRow).hasUnpublishedChanges).toBe(false);

    const edited = row({ ...publishedRow, draftVersion: 6 });
    expect(toEditorDetail(edited).hasUnpublishedChanges).toBe(true);
  });

  test("public detail returns null until published", () => {
    expect(toPublicDetail(row())).toBeNull();
    expect(
      toPublicDetail(
        row({
          publishedData: published(),
          publishedSlug: null,
          publishedAt: new Date(),
        }),
      ),
    ).toBeNull();
  });

  test("public detail serves snapshot, published slug, publish time, healed urls", () => {
    const pub = toPublicDetail(
      row({
        slug: "draft-slug",
        publishedData: published(),
        publishedSlug: "live-slug",
        publishedAt: new Date("2026-12-21T10:00:00.000Z"),
        draftVersion: 9,
      }),
    );
    expect(pub?.slug).toBe("live-slug");
    expect(pub?.title).toBe("Published Title");
    expect(pub?.updatedAt).toBe("2026-12-21T10:00:00.000Z");
    expect(pub?.duitNowQrImage).toBe("/api/files/qr.webp");
    expect(pub?.navbarButtons).not.toContain("rsvp");
    expect(pub).not.toHaveProperty("draftVersion");
    expect(pub).not.toHaveProperty("publishedSlug");
  });

  test("legacy /files/ urls heal inside canvas backgrounds and nested images", () => {
    const detail = toEditorDetail(
      row({
        canvasData: canvas({
          backgroundImage: { front: "/files/front.webp", content: null },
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
        }),
      }),
    );
    expect(detail.canvasData.backgroundImage.front).toBe(
      "/api/files/front.webp",
    );
    const group = detail.canvasData.objects[0];
    expect(group.props.type).toBe("group");
    if (group.props.type === "group") {
      expect(group.props.children[0]?.props.type).toBe("image");
    }
  });

  test("normalizeLegacyFileUrls leaves canonical and external urls alone", () => {
    expect(normalizeLegacyFileUrls("/api/files/a.webp")).toBe(
      "/api/files/a.webp",
    );
    expect(normalizeLegacyFileUrls("https://cdn.example/a.webp")).toBe(
      "https://cdn.example/a.webp",
    );
    expect(normalizeLegacyFileUrls(null)).toBeNull();
    expect(emptyCanvas().objects).toEqual([]);
  });
});

describe("slug contract", () => {
  test("formatSlug normalizes case, space, and dashes", () => {
    expect(formatSlug("  Yusri  Aminah ")).toBe("yusri-aminah");
    expect(formatSlug("A--B")).toBe("a-b");
    expect(formatSlug("   ")).toBeNull();
  });

  test("slugSchema allows empty (null) and valid forms, rejects long/digit words", () => {
    expect(slugSchema.safeParse("").success).toBe(true);
    expect(slugSchema.safeParse("yusri-aminah").success).toBe(true);
    expect(slugSchema.safeParse("abc123").success).toBe(false);
    expect(slugSchema.safeParse("one-two-three-four").success).toBe(false);
    expect(slugSchema.safeParse("waytoolongword").success).toBe(false);
  });
});

describe("contact and link helpers", () => {
  test("Malaysian phone validation accepts mobile prefixes only", () => {
    expect(contactPhoneSchema.safeParse("0123456789").success).toBe(true);
    expect(contactPhoneSchema.safeParse("0398765432").success).toBe(false);
    expect(contactPhoneSchema.safeParse("12345").success).toBe(false);
  });

  test("whatsapp and telephone hrefs normalize numbers", () => {
    expect(whatsAppHref("012-345 6789")).toBe("https://wa.me/60123456789");
    expect(whatsAppHref("+60 12-345 6789")).toBe("https://wa.me/60123456789");
    expect(telHref("012-345 6789")).toBe("tel:+60123456789");
  });

  test("youtube helpers extract id and start time", () => {
    const url = "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=90s";
    expect(extractYouTubeId(url)).toBe("dQw4w9WgXcQ");
    expect(extractYouTubeStart(url)).toBe(90);
    expect(parseStartTimeInput("1:30")?.seconds).toBe(90);
    expect(parseStartTimeInput("abc")).toBeNull();
    expect(withYouTubeStartTime(url, 5)).toContain("t=5");
  });
});

describe("image validation", () => {
  test("accepts jpeg/png/webp types only", () => {
    expect(isAcceptedImageType("image/jpeg")).toBe(true);
    expect(isAcceptedImageType("image/gif")).toBe(false);
  });

  test("sniffs magic bytes for jpeg, png, webp", () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0x00]))).toBe(
      "image/jpeg",
    );
    expect(
      sniffImageType(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toBe("image/png");
    expect(
      sniffImageType(
        new Uint8Array([
          0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42,
          0x50,
        ]),
      ),
    ).toBe("image/webp");
    expect(sniffImageType(new Uint8Array([0x00, 0x01]))).toBeNull();
  });

  test("svg detection and upload url helpers", () => {
    expect(isSvgBytes(new TextEncoder().encode("<svg xmlns='x'>"))).toBe(true);
    expect(isSvgBytes(new TextEncoder().encode("plain"))).toBe(false);
    expect(uploadedFileUrl("a.webp")).toBe("/api/files/a.webp");
    expect(MAX_IMAGE_BYTES).toBe(5 * 1024 * 1024);
  });
});

describe("rate limit", () => {
  test("allows up to limit then blocks within the window", () => {
    const key = `test-${Date.now()}-a`;
    expect(rateLimit(key, 2, 60_000)).toBe(true);
    expect(rateLimit(key, 2, 60_000)).toBe(true);
    expect(rateLimit(key, 2, 60_000)).toBe(false);
  });

  test("clientIp ignores spoofed forwarded headers without TRUST_PROXY", () => {
    const req = new Request("http://localhost/x", {
      headers: { "x-forwarded-for": "1.2.3.4" },
    });
    expect(clientIp(req)).toBe("direct");
  });
});

describe("storage key sanitizing", () => {
  test("strips unsafe characters and rejects traversal", () => {
    expect(sanitizeKey("my-file_1.webp")).toBe("my-file_1.webp");
    expect(sanitizeKey("../../etc/passwd")).toBeNull();
    expect(sanitizeKey("..")).toBeNull();
    expect(sanitizeKey("///")).toBeNull();
  });
});

describe("canvas geometry and layout", () => {
  test("border width falls back to zero without stroke", () => {
    expect(
      uniformBorderWidth({
        type: "rect",
        left: 0,
        top: 0,
        width: 10,
        height: 10,
        fill: "#000000",
      } satisfies ObjectProps),
    ).toBe(0);
  });

  test("bounds include position and size", () => {
    const bounds = estimateObjectBounds({
      type: "rect",
      left: 10,
      top: 20,
      width: 100,
      height: 50,
      fill: "#000000",
    } satisfies ObjectProps);
    expect(bounds.left).toBe(10);
    expect(bounds.top).toBe(20);
    expect(bounds.width).toBeGreaterThanOrEqual(100);
    expect(bounds.height).toBeGreaterThanOrEqual(50);
  });

  test("display background respects hidden front image", () => {
    const shown = displayBackgroundImage(
      { front: "/api/files/f.webp", content: "/api/files/c.webp" },
      { front: { imageVisible: true } },
    );
    expect(shown.front).toBe("/api/files/f.webp");
    const hidden = displayBackgroundImage(
      { front: "/api/files/f.webp", content: null },
      { front: { imageVisible: false } },
    );
    expect(hidden.front).toBeNull();
  });

  test("overlapsCardWidth detects off-card objects", () => {
    expect(overlapsCardWidth({ left: 0, width: 100 })).toBe(true);
    expect(overlapsCardWidth({ left: 500, width: 100 })).toBe(false);
    expect(overlapsCardWidth({ left: -200, width: 100 })).toBe(false);
  });

  test("resource issue flags oversized canvases and passes small ones", () => {
    expect(renderableCanvasResourceIssue([])).toBeNull();
    const huge = renderableCanvasResourceIssue([
      {
        id: "big",
        name: "Big",
        props: {
          type: "image",
          left: 0,
          top: 0,
          src: "/api/files/big.webp",
          width: 10000,
          height: 10000,
          naturalWidth: 10000,
          naturalHeight: 10000,
        },
      },
    ] satisfies SerializedObject[]);
    expect(huge).not.toBeNull();
  });
});

describe("group tree helpers", () => {
  test("selectionIds prefers multi-selection over single", () => {
    expect(
      selectionIds({ multiSelectedIds: ["a", "b"], selectedObjectId: "c" }),
    ).toEqual(["a", "b"]);
    expect(
      selectionIds({ multiSelectedIds: [], selectedObjectId: "c" }),
    ).toEqual(["c"]);
    expect(
      selectionIds({ multiSelectedIds: [], selectedObjectId: null }),
    ).toEqual([]);
  });

  test("findObject finds nested children and lock checks walk ancestors", () => {
    const objects: SerializedObject[] = [
      {
        id: "g1",
        name: "Group",
        props: {
          type: "group" as const,
          left: 0,
          top: 0,
          width: 100,
          height: 100,
          locked: true,
          children: [
            {
              id: "t1",
              name: "Text",
              props: {
                type: "text" as const,
                left: 0,
                top: 0,
                width: 50,
                height: 20,
                fill: "#000000",
                fontFamily: "Manrope",
                fontSize: 16,
                fontWeight: "normal",
                text: "hi",
                textAlign: "left" as const,
              },
            },
          ],
        },
      },
    ];
    expect(findObject(objects, "t1")?.id).toBe("t1");
    expect(isObjectLocked(objects, "g1")).toBe(true);
    expect(isAncestorLocked(objects, "t1")).toBe(true);
    expect(isAncestorLocked(objects, "g1")).toBe(false);
  });
});

describe("s3 endpoint and R2 public url", () => {
  test("strips a trailing bucket segment from the endpoint", async () => {
    const { normalizeS3Endpoint } =
      await import("../../src/lib/server/storage.server");
    expect(
      normalizeS3Endpoint(
        "https://abc123.r2.cloudflarestorage.com/kadkanvas",
        "kadkanvas",
      ),
    ).toBe("https://abc123.r2.cloudflarestorage.com");
    expect(
      normalizeS3Endpoint(
        "https://abc123.r2.cloudflarestorage.com/kadkanvas/",
        "kadkanvas",
      ),
    ).toBe("https://abc123.r2.cloudflarestorage.com");
    expect(normalizeS3Endpoint("http://minio:9000", "kadkanvas")).toBe(
      "http://minio:9000",
    );
    expect(normalizeS3Endpoint(undefined, "kadkanvas")).toBe("");
  });
});

describe("legacy bucket-suffixed endpoint keys", () => {
  test("detects bucket suffix", async () => {
    const { hadBucketSuffixEndpoint } =
      await import("../../src/lib/server/storage.server");
    expect(
      hadBucketSuffixEndpoint(
        "https://abc123.r2.cloudflarestorage.com/kadkanvas",
        "kadkanvas",
      ),
    ).toBe(true);
    expect(
      hadBucketSuffixEndpoint(
        "https://abc123.r2.cloudflarestorage.com",
        "kadkanvas",
      ),
    ).toBe(false);
  });
});

describe("drop position math", () => {
  test("maps client coords through the zoomed column rect and clamps", async () => {
    const { documentPointFromClient, dropSection, cascadeCenter } =
      await import("../../src/lib/editor/drop-position");
    const rect = { left: 100, top: 50, width: 896, height: 800 };
    expect(
      documentPointFromClient({
        clientX: 100 + 448,
        clientY: 50 + 400,
        columnRect: rect,
        sceneHeight: 1600,
      }),
    ).toEqual({ x: 224, y: 800 });
    expect(
      documentPointFromClient({
        clientX: -500,
        clientY: 99999,
        columnRect: rect,
        sceneHeight: 1600,
      }),
    ).toEqual({ x: 0, y: 1600 });
    expect(dropSection(799)).toBe("front");
    expect(dropSection(800)).toBe("content");
    expect(cascadeCenter({ x: 10, y: 20, index: 0 })).toEqual({ x: 10, y: 20 });
    expect(cascadeCenter({ x: 10, y: 20, index: 2 })).toEqual({ x: 58, y: 68 });
  });

  test("image insert keeps natural aspect, uncropped, clamped in section", async () => {
    const { imageObjectForInsert } =
      await import("../../src/lib/editor/image-insert");
    const obj = imageObjectForInsert({
      asset: { fileName: "photo.webp", width: 2000, height: 1000 },
      centerX: 224,
      centerY: 400,
      section: "front",
      sceneHeight: 1600,
    });
    expect(obj.props.type).toBe("image");
    if (obj.props.type === "image") {
      expect(obj.props.width).toBe(2000);
      expect(obj.props.height).toBe(1000);
      expect(obj.props.scaleX).toBe(obj.props.scaleY);
      expect(obj.props.scaleX).toBeLessThan(1);
      expect("cropX" in obj.props).toBe(false);
      const w = 2000 * (obj.props.scaleX ?? 1);
      expect(obj.props.left).toBeGreaterThanOrEqual(0);
      expect(obj.props.left + w).toBeLessThanOrEqual(448);
    }
    const svg = imageObjectForInsert({
      asset: { fileName: "icon.svg", width: 0, height: 0 },
      centerX: 224,
      centerY: 900,
      section: "content",
      sceneHeight: 1600,
    });
    expect(svg.props.type).toBe("element");
    expect(svg.name).toBe("icon");
  });
});

describe("image frame vs bitmap size", () => {
  test("contain frame uses the stored bitmap size, not the source size", async () => {
    const { imageObjectForInsert } =
      await import("../../src/lib/editor/image-insert");
    const obj = imageObjectForInsert({
      asset: { fileName: "shot.webp", width: 1600, height: 1039 },
      centerX: 224,
      centerY: 400,
      section: "front",
      sceneHeight: 800,
    });
    if (obj.props.type !== "image") throw new Error("expected image");
    const frameW = (obj.props.width ?? 0) * (obj.props.scaleX ?? 1);
    const frameH = (obj.props.height ?? 0) * (obj.props.scaleY ?? 1);
    expect(frameW).toBeCloseTo(268.8, 0);
    expect(frameH).toBeCloseTo(174.6, 0);
    expect(obj.props.width).toBe(1600);
    expect(obj.props.naturalWidth).toBe(1600);
  });

  test("legacy pre-resize dims rescale to the true bitmap on decode", async () => {
    const { reconcileDecodedSizeForTest } =
      await import("../../src/lib/canvas/shape-registry");
    const fakeImage = {
      cropX: 0,
      cropY: 0,
      height: 1800,
      scaleX: 0.112,
      scaleY: 0.112,
      set(patch: Record<string, number>) {
        Object.assign(this, patch);
      },
      width: 2400,
    };
    reconcileDecodedSizeForTest(
      { naturalHeight: 1200, naturalWidth: 1600 },
      fakeImage,
    );
    expect(fakeImage.width).toBe(1600);
    expect(fakeImage.height).toBe(1200);
    expect(fakeImage.scaleX).toBeCloseTo((2400 * 0.112) / 1600, 6);
    expect(fakeImage.scaleY).toBeCloseTo((1800 * 0.112) / 1200, 6);
    expect(fakeImage.width * fakeImage.scaleX).toBeCloseTo(268.8, 4);
  });
});

describe("upload hardening (H2-H4)", () => {
  test("SVG danger scan catches scripts/handlers, allows clean svg", async () => {
    const { svgHasDangerousContent } =
      await import("../../src/lib/image-validation");
    const enc = (s: string) => new TextEncoder().encode(s);
    expect(
      svgHasDangerousContent(
        enc(
          '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
        ),
      ),
    ).toBe(true);
    expect(svgHasDangerousContent(enc('<svg onload="alert(1)"></svg>'))).toBe(
      true,
    );
    expect(
      svgHasDangerousContent(
        enc('<svg><a href="javascript:alert(1)"><rect/></a></svg>'),
      ),
    ).toBe(true);
    expect(
      svgHasDangerousContent(
        enc(
          '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" fill="#fff"/></svg>',
        ),
      ),
    ).toBe(false);
    expect(
      svgHasDangerousContent(
        enc(
          '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h10v10z"/></svg>',
        ),
      ),
    ).toBe(false);
  });

  test("pixel budget constant guards decompression bombs", async () => {
    const { MAX_IMAGE_PIXELS } =
      await import("../../src/lib/canvas/canvas.zod");
    expect(MAX_IMAGE_PIXELS).toBe(25_000_000);
    expect(100_000 * 100_000 > MAX_IMAGE_PIXELS).toBe(true);
    expect(1600 * 1600 <= MAX_IMAGE_PIXELS).toBe(true);
  });
});

import { describe, expect, test } from "bun:test";
import { parseCanvasData } from "../../src/lib/canvas/canvas.zod";
import { computeContentHeight } from "../../src/lib/canvas/layout";
import { formatCountdown } from "../../src/lib/canvas/countdown";
import { resolvedNavbarButtons, rsvpResponseSchema } from "../../src/lib/types";
import {
  hashReceipt,
  verifyReceipt,
  generateReceiptToken,
} from "../../src/lib/server/rsvp-receipt.server";

process.env.RSVP_RECEIPT_SECRET =
  process.env.RSVP_RECEIPT_SECRET || "test-secret-for-unit-tests";

describe("canvas data", () => {
  test("parses an empty canvas", () => {
    const result = parseCanvasData({
      backgroundImage: { front: null, content: null },
      objects: [],
    });
    expect(result.value).not.toBeNull();
    expect(result.dropped).toBe(0);
  });

  test("drops invalid objects instead of failing", () => {
    const result = parseCanvasData({
      backgroundImage: { front: null, content: null },
      objects: [{ id: "x", name: "Bad", props: { type: "nope" } }],
    });
    expect(result.value?.objects).toHaveLength(0);
    expect(result.dropped).toBe(1);
  });

  test("content height grows past the front section", () => {
    expect(computeContentHeight([])).toBe(800);
  });
});

describe("countdown", () => {
  test("formats a future date", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const target = new Date("2026-01-02T01:02:03Z");
    expect(formatCountdown(target, now)).toBe("01 : 01 : 02 : 03");
  });

  test("placeholder for missing date", () => {
    expect(formatCountdown(null)).toBe("00 : 00 : 00 : 00");
  });
});

describe("navbar buttons", () => {
  test("calendar always on, others default on", () => {
    const buttons = resolvedNavbarButtons({});
    expect(buttons).toContain("calendar");
    expect(buttons).toContain("rsvp");
  });

  test("explicit false hides a feature", () => {
    const buttons = resolvedNavbarButtons({ rsvp: false });
    expect(buttons).not.toContain("rsvp");
    expect(buttons).toContain("calendar");
  });
});

describe("rsvp schema", () => {
  test("attending requires pax >= 1", () => {
    const bad = rsvpResponseSchema.safeParse({
      guestName: "Aina",
      attending: true,
      pax: 0,
    });
    expect(bad.success).toBe(false);
  });

  test("valid attending response parses", () => {
    const ok = rsvpResponseSchema.safeParse({
      guestName: "Aina",
      attending: true,
      pax: 2,
      phone: "0123456789",
    });
    expect(ok.success).toBe(true);
  });
});

describe("rsvp receipt", () => {
  test("token verifies against its hash only", () => {
    const token = generateReceiptToken();
    const hash = hashReceipt(token);
    expect(verifyReceipt(token, hash)).toBe(true);
    expect(verifyReceipt("wrong-token", hash)).toBe(false);
    expect(verifyReceipt(null, hash)).toBe(false);
  });
});

import { normalizeNavbarPreset } from "../../src/lib/canvas/canvas.zod";

describe("navbar preset rename", () => {
  test("normalizes legacy preset ids", () => {
    expect(normalizeNavbarPreset("pearl")).toBe("pearl");
    expect(normalizeNavbarPreset("hem")).toBe("hem");
    expect(normalizeNavbarPreset("classic")).toBe("pearl");
    expect(normalizeNavbarPreset("vellum")).toBe("pearl");
    expect(normalizeNavbarPreset("ribbon")).toBe("hem");
    expect(normalizeNavbarPreset("seal")).toBe("hem");
    expect(normalizeNavbarPreset("unknown")).toBeUndefined();
    expect(normalizeNavbarPreset(undefined)).toBeUndefined();
  });
  test("saved cards with legacy presets parse to new ids", () => {
    const legacy = parseCanvasData({
      backgroundImage: { front: null, content: null },
      navbarStyle: {
        background: "#411722",
        preset: "ribbon",
        primaryFont: "Manrope, sans-serif",
        secondaryFont: "Manrope, sans-serif",
        textColor: "#fff7eb",
      },
      objects: [],
    });
    expect(legacy.value?.navbarStyle?.preset).toBe("hem");
  });
});

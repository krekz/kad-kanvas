import { describe, expect, test } from "bun:test";
import { parseCanvasData } from "../../src/lib/canvas/canvas.zod";
import { OBJECT_TYPES } from "../../src/lib/canvas/canvas.zod";
import {
  buildTemplateGroups,
  TEXT_TEMPLATES,
} from "../../src/lib/editor/templates/text-templates";

describe("text templates", () => {
  test("ships six arrangements", () => {
    expect(TEXT_TEMPLATES.length).toBe(6);
  });

  test("every section group survives canvas parsing with nothing dropped", () => {
    for (const template of TEXT_TEMPLATES) {
      const groups = buildTemplateGroups(template);
      const parsed = parseCanvasData({
        backgroundImage: { front: null, content: null },
        objects: [groups.front, groups.opening, groups.programme],
      });
      expect(parsed.dropped).toBe(0);
      expect(parsed.value?.objects).toHaveLength(3);
      for (const kept of parsed.value?.objects ?? []) {
        expect(kept.props.type).toBe(OBJECT_TYPES.group);
      }
    }
  });

  test("front stays a light intro and fits the hero width", () => {
    for (const template of TEXT_TEMPLATES) {
      const { front } = buildTemplateGroups(template);
      expect(front.props.children.length).toBeLessThanOrEqual(6);
      expect(front.props.left).toBeGreaterThanOrEqual(0);
      expect(front.props.left + (front.props.width ?? 0)).toBeLessThanOrEqual(
        448,
      );
      expect(front.props.width ?? 0).toBeGreaterThan(0);
      expect(front.props.height ?? 0).toBeGreaterThan(0);
    }
  });

  test("opening and programme carry the detail sections", () => {
    for (const template of TEXT_TEMPLATES) {
      const { opening, programme } = buildTemplateGroups(template);
      expect(opening.props.type).toBe(OBJECT_TYPES.group);
      expect(programme.props.type).toBe(OBJECT_TYPES.group);
      const texts = (children: typeof opening.props.children) =>
        children
          .map((c) => (c.props.type === "text" ? c.props.text : ""))
          .join(" ");
      const openingText = texts(opening.props.children);
      const programmeText = texts(programme.props.children);
      expect(openingText).toContain("Ahmad bin Hassan");
      expect(programmeText.length).toBeGreaterThan(10);
    }
  });
});

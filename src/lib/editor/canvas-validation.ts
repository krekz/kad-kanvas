import { z } from "zod";
import {
  canvasSectionsSchema,
  navbarStyleSchema,
  parseCanvasData,
} from "../../lib/canvas/canvas.zod";
import { renderableCanvasResourceIssue } from "../../lib/canvas/resource-issue";

function invalidCanvasData(message = "Invalid canvas data") {
  return {
    error: new z.ZodError([{ code: "custom", message, path: [] }]),
    success: false as const,
  };
}

export function isValidCanvasData(
  data: unknown,
  mode: "save" | "render" | "shape" = "save",
) {
  if (data === null || typeof data !== "object" || Array.isArray(data))
    return invalidCanvasData();
  if (!("backgroundImage" in data) || !("objects" in data))
    return invalidCanvasData();
  const background = data.backgroundImage;
  if (
    background === null ||
    typeof background !== "object" ||
    Array.isArray(background) ||
    !("content" in background) ||
    !("front" in background) ||
    (background.content !== null && typeof background.content !== "string") ||
    (background.front !== null && typeof background.front !== "string") ||
    !Array.isArray(data.objects)
  )
    return invalidCanvasData();
  if (
    "navbarStyle" in data &&
    data.navbarStyle !== undefined &&
    !navbarStyleSchema.safeParse(data.navbarStyle).success
  )
    return invalidCanvasData();
  if (
    "sections" in data &&
    data.sections !== undefined &&
    !canvasSectionsSchema.safeParse(data.sections).success
  )
    return invalidCanvasData("Invalid section settings");
  const parsed = parseCanvasData(data);
  if (!parsed.value || parsed.dropped > 0) return invalidCanvasData();
  const resourceIssue =
    mode === "render"
      ? renderableCanvasResourceIssue(parsed.value.objects)
      : null;
  if (resourceIssue) return invalidCanvasData(resourceIssue);
  return { data: parsed.value, success: true as const };
}

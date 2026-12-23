import type { SerializedObject } from "./canvas/canvas.zod";
import { EDITOR_FONT_FAMILIES } from "./canvas/fonts";
import { editorFontsUrlFor } from "./fonts";

function collectFontFamilies(objects: readonly SerializedObject[]): string[] {
  const found = new Set<string>();
  const walk = (nodes: readonly SerializedObject[]) => {
    for (const obj of nodes) {
      if (obj.props.type === "group") walk(obj.props.children);
      if (obj.props.type === "text") found.add(obj.props.fontFamily);
    }
  };
  walk(objects);
  return [...found];
}

export function fontsHeadLink(
  objects: readonly SerializedObject[] | undefined,
) {
  const families = objects
    ? collectFontFamilies(objects)
    : EDITOR_FONT_FAMILIES;
  const href = editorFontsUrlFor(
    families.length ? families : EDITOR_FONT_FAMILIES.slice(0, 8),
  );
  if (!href) return undefined;
  return { href, rel: "stylesheet" } as const;
}

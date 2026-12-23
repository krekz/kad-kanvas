import { OBJECT_TYPES } from "./canvas/canvas.zod";
import type { SerializedObject } from "./canvas/canvas.zod";
import { CANVAS_GOOGLE_FONTS } from "./canvas/fonts";

export function canvasFontRequests(
  objects: readonly SerializedObject[] | undefined,
) {
  const requests = new Map<string, Set<string>>();
  const visit = (nodes: readonly SerializedObject[]) => {
    for (const object of nodes) {
      const props = object.props;
      if (props.type === OBJECT_TYPES.group) visit(props.children);
      if (props.type !== OBJECT_TYPES.text || !props.text) continue;
      const font = `${props.fontStyle ?? "normal"} ${props.fontWeight} 16px ${JSON.stringify(props.fontFamily)}`;
      let glyphs = requests.get(font);
      if (!glyphs) {
        glyphs = new Set();
        requests.set(font, glyphs);
      }
      for (const glyph of props.text) glyphs.add(glyph);
    }
  };
  visit(objects ?? []);
  return requests;
}

export function editorFontsUrlFor(families: Iterable<string>): string | null {
  const url = new URL("https://fonts.googleapis.com/css2");
  let any = false;
  for (const name of families) {
    const faces = CANVAS_GOOGLE_FONTS.get(name);
    if (!faces) continue;
    any = true;
    const { normal, italic, opticalSize } = faces;
    if (!normal && !italic) {
      url.searchParams.append("family", name);
      continue;
    }
    const opticalAxis = opticalSize ? "opsz," : "";
    const opticalValue = opticalSize ? `${opticalSize},` : "";
    const variants = [
      ...(Array.isArray(normal) ? normal : [normal ?? 400]).map(
        (weight) => `${italic ? "0," : ""}${opticalValue}${weight}`,
      ),
      ...(italic
        ? (Array.isArray(italic) ? italic : [italic]).map(
            (weight) => `1,${opticalValue}${weight}`,
          )
        : []),
    ];
    url.searchParams.append(
      "family",
      `${name}:${italic ? "ital," : ""}${opticalAxis}wght@${variants.join(";")}`,
    );
  }
  if (!any) return null;
  url.searchParams.set("display", "swap");
  return url.href;
}

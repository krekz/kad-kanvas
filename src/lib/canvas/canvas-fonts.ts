import type { SerializedObject } from "./canvas.zod";
import { canvasFontRequests } from "../fonts";

const fontLoads = new WeakMap<FontFaceSet, Map<string, Promise<boolean>>>();

export async function ensureFontsForObjects(
  objects: readonly SerializedObject[] | undefined,
): Promise<boolean> {
  const doc: unknown = globalThis.document;
  if (typeof doc !== "object" || doc === null || !("fonts" in doc)) return true;
  const fontsUnknown: unknown = doc.fonts;
  if (!(fontsUnknown instanceof FontFaceSet)) return true;
  const fonts = fontsUnknown;
  const requests = canvasFontRequests(objects);
  let cache = fontLoads.get(fonts);
  if (!cache) {
    cache = new Map();
    fontLoads.set(fonts, cache);
  }
  const pending: Promise<boolean>[] = [];
  for (const [font, glyphs] of requests) {
    const sample = [...glyphs].sort().join("");
    const key = `${font}:${sample}`;
    let load = cache.get(key);
    if (!load) {
      const currentCache = cache;
      load = new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(false), 15000);
        Promise.resolve()
          .then(() => fonts.load(font, sample))
          .then(
            () => {
              clearTimeout(timer);
              resolve(true);
            },
            () => {
              clearTimeout(timer);
              resolve(false);
            },
          );
      }).then((loaded) => {
        if (!loaded) currentCache.delete(key);
        return loaded;
      });
      if (cache.size >= 64) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
      cache.set(key, load);
    }
    pending.push(load);
  }
  return (await Promise.all(pending)).every(Boolean);
}

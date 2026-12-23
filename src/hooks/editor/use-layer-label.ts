import { layerLabel } from "@/lib/editor/layers/layer-label";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { elementDisplayNames } from "@/lib/editor/layers/layer-label";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";

const labelCache = new WeakMap<
  readonly SerializedObject[],
  ReadonlyMap<string, string>
>();

function elementNamesFor(objects: readonly SerializedObject[]) {
  const cached = labelCache.get(objects);
  if (cached) return cached;
  const names = elementDisplayNames(objects);
  labelCache.set(objects, names);
  return names;
}

export function useLayerLabel(
  obj: SerializedObject | null | undefined,
): string {
  const objects = useEditorCanvasStore((s) => s.objects);
  return obj ? layerLabel(obj, elementNamesFor(objects)) : "";
}

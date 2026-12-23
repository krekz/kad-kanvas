import { type CropTargetKind, cropTargetKind } from "@/lib/canvas/gallery-crop";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export type { CropTargetKind };

export function useCropTarget(): {
  kind: CropTargetKind | null;
  selectedId: string | null;
} {
  const objects = useEditorCanvasStore((s) => s.objects);
  const selectedObjectId = useEditorCanvasStore((s) => s.selectedObjectId);
  const multiSelectedIds = useEditorCanvasStore((s) => s.multiSelectedIds);
  if (!selectedObjectId || multiSelectedIds.length > 0) {
    return { kind: null, selectedId: null };
  }
  const selected = objects.find((o) => o.id === selectedObjectId);
  if (!selected) return { kind: null, selectedId: null };
  return { kind: cropTargetKind(selected), selectedId: selectedObjectId };
}

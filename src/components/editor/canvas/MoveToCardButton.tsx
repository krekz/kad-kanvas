import type * as fabric from "fabric";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { recoverSelection } from "@/lib/editor/recover-selection";
import type { OverflowSelection } from "@/types/editor/canvas/overflow-selection-types";
import { CANVAS_WIDTH } from "@/lib/canvas/layout";

export function MoveToCardButton({
  canvas,
  onReveal,
  sceneHeight,
  selection,
  selectionLocked,
}: {
  canvas: fabric.Canvas | null;
  onReveal: (id: string, target: { x: number; y: number }) => void;
  sceneHeight: number;
  selection: OverflowSelection;
  selectionLocked: boolean;
}) {
  const offCard =
    selection.bounds.left + selection.bounds.width <= 0 ||
    selection.bounds.left >= CANVAS_WIDTH ||
    selection.bounds.top + selection.bounds.height <= 0 ||
    selection.bounds.top >= sceneHeight;
  if (!offCard) return null;
  return (
    <Button
      className="absolute top-3 right-3 z-30 rounded-full shadow-md"
      disabled={selectionLocked}
      onClick={() => {
        const target = recoverSelection(
          selection.ids,
          selection.bounds,
          sceneHeight,
          canvas,
        );
        const id = selection.ids[0];
        if (!target || !id) {
          toast.error("This selection cannot be moved within the card limits.");
          return;
        }
        onReveal(id, target);
      }}
      size="sm"
      type="button"
      variant="secondary"
    >
      Move to card
    </Button>
  );
}

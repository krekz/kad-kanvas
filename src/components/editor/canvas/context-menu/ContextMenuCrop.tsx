import { MenuItem } from "@/components/editor/canvas/context-menu/MenuItem";
import { resetCropTarget, startCropTarget } from "@/lib/canvas/gallery-crop";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export function ContextMenuCrop({
  act,
  editReason,
  kind,
  objectId,
}: {
  act: (action: () => void) => void;
  editReason: string | undefined;
  kind: "image";
  objectId: string;
}) {
  return (
    <>
      <MenuItem
        label="Crop"
        onSelect={() =>
          act(() => {
            startCropTarget(objectId, kind, (crop) => {
              const store = useEditorCanvasStore.getState();
              store.runHistoryAction(() => store.updateObject(objectId, crop));
            });
          })
        }
        reason={editReason}
      />
      <MenuItem
        label="Reset crop"
        onSelect={() => act(() => resetCropTarget(objectId, kind))}
        reason={editReason}
      />
    </>
  );
}

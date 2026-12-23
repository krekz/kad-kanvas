import { ClipboardPaste, Copy, Scissors } from "lucide-react";
import { MenuItem } from "@/components/editor/canvas/context-menu/MenuItem";
import {
  copyEditorObjects,
  cutEditorObjects,
  pasteEditorClipboard,
} from "@/lib/editor/editor-clipboard";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export function ContextMenuClipboard({
  activeIds,
  editableIds,
  editReason,
  pasteReason,
  duplicateReason,
  act,
}: {
  activeIds: string[];
  editableIds: string[];
  editReason: string | undefined;
  pasteReason: string | undefined;
  duplicateReason: string | undefined;
  act: (action: () => void) => void;
}) {
  return (
    <>
      <MenuItem
        icon={<Copy size={14} />}
        label="Copy"
        onSelect={() => act(() => copyEditorObjects(activeIds))}
        shortcut="⌘C"
      />
      <MenuItem
        icon={<Scissors size={14} />}
        label="Cut"
        onSelect={() => act(() => cutEditorObjects(editableIds))}
        reason={editReason}
        shortcut="⌘X"
      />
      <MenuItem
        icon={<ClipboardPaste size={14} />}
        label="Paste"
        onSelect={() => act(() => pasteEditorClipboard())}
        reason={pasteReason}
        shortcut="⌘V"
      />
      <MenuItem
        label="Duplicate"
        onSelect={() =>
          act(() =>
            useEditorCanvasStore.getState().duplicateSelected(editableIds),
          )
        }
        reason={duplicateReason}
        shortcut="⌘D"
      />
    </>
  );
}

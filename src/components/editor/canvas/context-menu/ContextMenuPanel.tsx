import { ContextMenuClipboard } from "@/components/editor/canvas/context-menu/ContextMenuClipboard";
import { ContextMenuObjectItems } from "@/components/editor/canvas/context-menu/ContextMenuObjectItems";
import { ContextMenuTransformItems } from "@/components/editor/canvas/context-menu/ContextMenuTransformItems";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { contextMenuSelection } from "@/lib/editor/canvas/context-menu/menu-selection";
import { getEditorClipboardPasteStatus } from "@/lib/editor/editor-clipboard";
import { focusEditorViewport } from "@/lib/editor/editor-viewport";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { ContextMenuContext } from "./context-menu-context";

const pasteReasons: Record<
  ReturnType<typeof getEditorClipboardPasteStatus>,
  string | undefined
> = {
  empty: "Clipboard is empty",
  ready: undefined,
};

export function ContextMenuPanel({
  x,
  y,
  targetId,
  onClose,
  returnFocus,
}: {
  onClose: () => void;
  returnFocus: HTMLElement | null;
  targetId: string;
  x: number;
  y: number;
}) {
  const objects = useEditorCanvasStore((state) => state.objects);
  const multiSelectedIds = useEditorCanvasStore(
    (state) => state.multiSelectedIds,
  );
  const editingGroupId = useEditorCanvasStore((state) => state.editingGroupId);
  const readOnly = useEditorCanvasRuntimeStore((state) => state.readOnly);
  const selection = contextMenuSelection(
    objects,
    editingGroupId,
    multiSelectedIds,
    targetId,
  );
  const { target, activeIds, editableIds, lockedCount, editReason } = selection;
  const pasteReason = pasteReasons[getEditorClipboardPasteStatus()];
  const duplicateReason = editReason ?? undefined;
  const inheritedLockReason =
    "Locked by a parent group; unlock that group first";

  function act(action: () => void) {
    if (!useEditorCanvasRuntimeStore.getState().readOnly) action();
    onClose();
  }
  if (readOnly) return null;
  const header =
    activeIds.length > 1
      ? `${activeIds.length} objects selected`
      : target.props.type.charAt(0).toUpperCase() + target.props.type.slice(1);
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      open
    >
      <DropdownMenuTrigger asChild>
        <button
          aria-label="Element actions"
          style={{
            position: "fixed",
            left: x,
            top: y,
            width: 1,
            height: 1,
            pointerEvents: "none",
            opacity: 0,
          }}
          tabIndex={-1}
          type="button"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        aria-label="Element actions"
        className="w-64"
        collisionPadding={8}
        data-editor-shortcuts-blocked
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnFocus?.isConnected)
            returnFocus.focus({ preventScroll: true });
          else focusEditorViewport();
        }}
        sideOffset={0}
      >
        <div className="px-2 py-1.5 text-muted-foreground text-xs">
          <div className="font-medium">{header}</div>
          {lockedCount > 0 && (
            <div>
              {lockedCount} locked {lockedCount === 1 ? "object" : "objects"}{" "}
              excluded from edits; Copy includes all
            </div>
          )}
          {selection.inheritedLockedCount > 0 && (
            <div>{inheritedLockReason}</div>
          )}
        </div>
        <ContextMenuClipboard
          act={act}
          activeIds={activeIds}
          duplicateReason={duplicateReason}
          editableIds={editableIds}
          editReason={editReason}
          pasteReason={pasteReason}
        />
        <ContextMenuContext.Provider value={{ act, targetId, selection }}>
          <ContextMenuObjectItems />
          <ContextMenuTransformItems />
        </ContextMenuContext.Provider>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

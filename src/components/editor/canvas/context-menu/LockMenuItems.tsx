import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { MenuItem } from "@/components/editor/canvas/context-menu/MenuItem";
import { useContextMenu } from "./context-menu-context";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export function LockMenuItems() {
  const { act, selection } = useContextMenu();
  const { lockIds, unlockIds } = selection;
  const mixedLocks = lockIds.length > 0 && unlockIds.length > 0;
  const inheritedLockReason =
    "Locked by a parent group; unlock that group first";

  if (lockIds.length === 0 && unlockIds.length === 0) {
    return (
      <MenuItem
        icon={<LockKeyholeOpen size={14} />}
        label="Unlock"
        reason={inheritedLockReason}
      />
    );
  }
  return (
    <>
      {lockIds.length > 0 && (
        <MenuItem
          icon={<LockKeyhole size={14} />}
          label={mixedLocks ? "Lock unlocked objects" : "Lock"}
          onSelect={() =>
            act(() => {
              useEditorCanvasStore.getState().setLocked(lockIds, true);
            })
          }
          shortcut={mixedLocks ? undefined : "⌘⇧L"}
        />
      )}
      {unlockIds.length > 0 && (
        <MenuItem
          icon={<LockKeyholeOpen size={14} />}
          label={mixedLocks ? "Unlock locked objects" : "Unlock"}
          onSelect={() =>
            act(() => {
              useEditorCanvasStore.getState().setLocked(unlockIds, false);
            })
          }
          shortcut={mixedLocks ? undefined : "⌘⇧L"}
        />
      )}
    </>
  );
}

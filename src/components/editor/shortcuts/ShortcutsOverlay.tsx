import { X } from "lucide-react";
import { useEffect, useEffectEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { shouldIgnoreEditorShortcut } from "@/lib/editor/keyboard-guard";

const SHORTCUTS: { keys: string; description: string }[] = [
  {
    description: "Open selected element actions",
    keys: "Shift + F10 / Context Menu",
  },
  { description: "Delete selected objects", keys: "Delete / Backspace" },
  { description: "Undo", keys: "Ctrl / Cmd + Z" },
  { description: "Redo", keys: "Ctrl / Cmd + Shift + Z" },
  { description: "Duplicate selected", keys: "Ctrl / Cmd + D" },
  { description: "Select all on active canvas", keys: "Ctrl / Cmd + A" },
  { description: "Copy selected objects", keys: "Ctrl / Cmd + C" },
  { description: "Cut selected objects", keys: "Ctrl / Cmd + X" },
  { description: "Paste copied objects", keys: "Ctrl / Cmd + V" },
  { description: "Group / Ungroup selection", keys: "Ctrl / Cmd + G" },
  { description: "Lock / Unlock selection", keys: "Ctrl / Cmd + Shift + L" },
  { description: "Flip horizontally", keys: "Shift + H" },
  { description: "Flip vertically", keys: "Shift + V" },
  { description: "Deselect all", keys: "Escape" },
  { description: "Nudge selection by 1px", keys: "Arrow keys" },
  { description: "Nudge selection by 10px", keys: "Shift + Arrow keys" },
  { description: "Rotate selection by 5°", keys: "[ / ]" },
  { description: "Resize selection by 5%", keys: "− / +" },
  { description: "Rotate from corner", keys: "Alt/Option + Drag corner" },
];

export function ShortcutsOverlay({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const openShortcuts = useEffectEvent(() => onOpenChange(true));
  useEffect(() => {
    if (open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreEditorShortcut(e)) return;
      if (e.key === "?" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        openShortcuts();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [open]);

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[min(80dvh,42rem)] max-w-sm overflow-y-auto p-4 sm:p-5">
        <DialogHeader className="flex-row items-start justify-between gap-1 text-left">
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-[0.16em]">
              Guide
            </p>
            <DialogTitle className="mt-1 font-serif font-semibold text-base">
              Keyboard shortcuts
            </DialogTitle>
          </div>
          <Button
            aria-label="Close shortcuts"
            onClick={() => onOpenChange(false)}
            size="icon"
            variant="ghost"
          >
            <X size={14} />
          </Button>
        </DialogHeader>
        <div className="space-y-1">
          {SHORTCUTS.map((sc) => (
            <div
              className="flex min-h-9 items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-sm hover:bg-muted"
              key={sc.keys}
            >
              <span className="text-muted-foreground">{sc.description}</span>
              <kbd className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-border bg-muted px-1.5 py-0.5 font-medium text-[10px] text-foreground shadow-xs">
                {sc.keys}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LockedSelectionNotice({ onUnlock }: { onUnlock: () => void }) {
  return (
    <p className="py-12 text-center text-muted-foreground text-sm leading-relaxed">
      <LockKeyhole className="mx-auto mb-2 opacity-50" size={20} />
      This element is locked
      <br />
      <Button
        className="mt-3 text-[10px] text-foreground uppercase tracking-wider hover:underline"
        onClick={onUnlock}
        type="button"
      >
        Unlock to edit
      </Button>
    </p>
  );
}

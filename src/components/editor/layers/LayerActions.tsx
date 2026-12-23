import { LockKeyhole, LockKeyholeOpen, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LayerActions({
  isLocked,
  onDelete,
  onToggleLock,
}: {
  isLocked: boolean;
  onDelete: () => void;
  onToggleLock: () => void;
}) {
  return (
    <div className="ml-auto grid w-[4.25rem] shrink-0 grid-cols-2 gap-1">
      <Button
        aria-label={isLocked ? "Unlock layer" : "Lock layer"}
        className={`relative cursor-pointer after:absolute after:-inset-2 after:content-[''] ${
          isLocked ? "text-muted-foreground hover:bg-muted" : ""
        }`}
        onClick={onToggleLock}
        size="icon-sm"
        title={isLocked ? "Unlock" : "Lock"}
        variant="ghost"
      >
        {isLocked ? <LockKeyhole size={14} /> : <LockKeyholeOpen size={14} />}
      </Button>
      <Button
        aria-label="Delete layer"
        className="relative cursor-pointer after:absolute after:-inset-2 after:content-[''] hover:bg-destructive/10 hover:text-destructive"
        onClick={onDelete}
        size="icon-sm"
        title="Delete"
        variant="ghost"
      >
        <Trash2 size={14} />
      </Button>
    </div>
  );
}

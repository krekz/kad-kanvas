import { Check, CircleAlert } from "lucide-react";

export type SaveStatusKind = "saved" | "saving" | "dirty" | "error";

export function SaveStatus({ status }: { status: SaveStatusKind }) {
  if (status === "saved") {
    return (
      <span
        aria-label="Draft saved"
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 whitespace-nowrap text-[10px] font-medium text-muted-foreground uppercase tracking-[0.08em]"
        role="status"
      >
        <Check size={10} />
        <span className="hidden sm:inline">Draft saved</span>
        <span className="sm:hidden">Saved</span>
      </span>
    );
  }
  if (status === "saving") {
    return (
      <span
        aria-label="Saving draft"
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 whitespace-nowrap text-[10px] font-medium text-muted-foreground uppercase tracking-[0.08em]"
        role="status"
      >
        <span
          aria-hidden="true"
          className="size-2 rounded-full bg-current motion-safe:animate-pulse motion-reduce:animate-none"
        />
        Saving draft
      </span>
    );
  }
  if (status === "error") {
    return (
      <span
        aria-label="Draft save failed"
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-1 whitespace-nowrap text-[10px] font-medium text-destructive uppercase tracking-[0.08em]"
        role="status"
      >
        <CircleAlert size={10} />
        Save failed
      </span>
    );
  }
  return (
    <span
      aria-label="Unsaved draft changes"
      className="shrink-0 rounded-full border border-border bg-muted/60 px-2.5 py-1 whitespace-nowrap text-[10px] font-medium text-muted-foreground uppercase tracking-[0.08em]"
      role="status"
    >
      <span className="hidden sm:inline">Unsaved changes</span>
      <span className="sm:hidden">Draft</span>
    </span>
  );
}

import { Check, Clock3 } from "lucide-react";

export type LiveStatusKind = "published" | "unpublished" | "draftOnly";

export function LiveStatus({ status }: { status: LiveStatusKind }) {
  if (status === "published") {
    return (
      <span
        aria-label="Published"
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 whitespace-nowrap text-[10px] font-medium text-primary uppercase tracking-[0.08em]"
        role="status"
      >
        <Check size={10} />
        Published
      </span>
    );
  }
  if (status === "unpublished") {
    return (
      <span
        aria-label="Live with unpublished changes"
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 whitespace-nowrap text-[10px] font-medium text-amber-700 uppercase tracking-[0.08em] dark:text-amber-300"
        role="status"
      >
        <Clock3 size={10} />
        <span className="hidden sm:inline">Unpublished changes</span>
        <span className="sm:hidden">Live</span>
      </span>
    );
  }
  return (
    <span
      aria-label="Draft only, not published"
      className="shrink-0 rounded-full border border-border bg-muted/60 px-2.5 py-1 whitespace-nowrap text-[10px] font-medium text-muted-foreground uppercase tracking-[0.08em]"
      role="status"
    >
      Draft only
    </span>
  );
}

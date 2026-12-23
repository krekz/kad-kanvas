import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export default function PropertySection({
  title,
  children,
  defaultOpen = true,
}: {
  children: ReactNode;
  defaultOpen?: boolean;
  title: ReactNode;
}) {
  return (
    <details className="group min-w-0" open={defaultOpen}>
      <summary className="flex min-h-10 w-full cursor-pointer list-none items-center justify-between gap-3 rounded-full bg-primary/10 px-3.5 py-2 text-left  hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset motion-reduce:transition-none [&::-webkit-details-marker]:hidden">
        <span className="font-serif font-semibold text-[11px] text-primary uppercase tracking-[0.1em]">
          {title}
        </span>
        <ChevronDown
          className="shrink-0 -rotate-90 text-primary/70 transition-transform group-open:rotate-0 motion-reduce:transition-none"
          size={14}
        />
      </summary>
      <div className="space-y-3 px-1 pt-3">{children}</div>
    </details>
  );
}

import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ToolbarHeader({
  cardTitle,
  children,
}: {
  cardTitle: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-1">
      <Button
        aria-label="Back to cards"
        asChild
        className="size-9 rounded-full"
        size="icon"
        variant="ghost"
      >
        <Link to="/cards">
          <ArrowLeft aria-hidden="true" size={16} />
          <span className="sr-only">Back to cards</span>
        </Link>
      </Button>
      <div className="min-w-0">
        <p
          className="truncate font-serif text-[15px] leading-tight font-semibold"
          title={cardTitle}
        >
          {cardTitle}
        </p>
        <p className="truncate text-[9px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          Invitation editor
        </p>
      </div>
      <div className="ml-auto flex min-w-0 shrink-0 items-center gap-1.5">
        {children}
      </div>
    </div>
  );
}

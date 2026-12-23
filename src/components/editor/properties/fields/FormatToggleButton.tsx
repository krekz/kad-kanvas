import type { LucideIcon } from "lucide-react";

export default function FormatToggleButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className={`flex h-11 w-11 items-center justify-center border border-sidebar-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        active
          ? "border-foreground bg-foreground text-background"
          : "bg-card text-muted-foreground hover:text-foreground"
      }`}
      onClick={onClick}
      title={label}
      type="button"
    >
      <Icon size={14} />
    </button>
  );
}

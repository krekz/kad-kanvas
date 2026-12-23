import { Label } from "@/components/ui/label";

export default function Row({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-1">
      <Label
        className="w-[4.5rem] shrink-0 text-[9px] text-muted-foreground uppercase tracking-[0.1em]"
        htmlFor={htmlFor}
      >
        {label}
      </Label>
      <div className="flex min-w-0 flex-1 items-center gap-1">{children}</div>
    </div>
  );
}

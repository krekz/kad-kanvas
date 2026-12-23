export function Stat({
  figure,
  label,
  qualifier,
}: {
  figure: number;
  label: string;
  qualifier?: string | undefined;
}) {
  return (
    <div className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-sm">
      <p className="font-medium text-muted-foreground text-[10px] uppercase tracking-[0.18em]">
        {label}
      </p>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="font-serif text-4xl font-semibold text-foreground tabular-nums">
          {figure}
        </span>
        {qualifier && (
          <span className="text-xs font-medium text-primary">{qualifier}</span>
        )}
      </div>
    </div>
  );
}

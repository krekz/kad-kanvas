import { Stat } from "@/components/shared/metrics/Stat";

interface RsvpStatsProps {
  rows: Array<{ attending: boolean; pax: number }>;
}

export function RsvpStats({ rows }: RsvpStatsProps) {
  let attending = 0;
  let declining = 0;
  let pax = 0;
  for (const row of rows) {
    if (row.attending) {
      attending += 1;
      pax += row.pax;
    } else {
      declining += 1;
    }
  }
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
      <Stat figure={rows.length} label="Responses" />
      <Stat
        figure={attending}
        label="Attending"
        qualifier={pax > 0 ? `${pax} guests` : undefined}
      />
      <Stat figure={declining} label="Declining" />
    </div>
  );
}

import { createColumnHelper } from "@tanstack/react-table";
import { Checkbox } from "@/components/ui/checkbox";
import type { RsvpListItem } from "@/lib/types";
import type { features } from "./rsvp-table-features";

const formatDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatTime = (d: string | Date) =>
  new Date(d).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

const columnHelper = createColumnHelper<typeof features, RsvpListItem>();

export function makeColumns(onMessageClick: (msg: string) => void) {
  return columnHelper.columns([
    columnHelper.display({
      cell: ({ row }) => (
        <Checkbox
          aria-label={`Select response from ${row.original.guestName}`}
          checked={row.getIsSelected()}
          disabled={!row.getCanSelect()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
        />
      ),
      enableSorting: false,
      header: ({ table }) => (
        <Checkbox
          aria-label="Select all responses on this page"
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        />
      ),
      id: "select",
      size: 40,
    }),
    columnHelper.accessor("guestName", {
      cell: (info) => <span className="font-medium">{info.getValue()}</span>,
      header: "Guest",
    }),
    columnHelper.accessor("phone", {
      cell: (info) => (
        <span className="font-mono text-xs tabular-nums">
          {info.getValue() ?? "—"}{" "}
          {/* em dash here is the empty-cell glyph, not punctuation */}
        </span>
      ),
      header: "Phone",
    }),
    columnHelper.accessor("attending", {
      cell: (info) => {
        const attending = info.getValue();
        return (
          <span className="inline-flex items-center gap-1.5 text-xs">
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${
                attending ? "bg-primary" : "bg-destructive"
              }`}
            />
            {attending ? "Yes" : "No"}
          </span>
        );
      },
      header: "Attending",
    }),
    columnHelper.accessor("pax", {
      cell: (info) => (
        <span className="font-mono text-xs tabular-nums">
          {info.getValue()}
        </span>
      ),
      header: "Pax",
    }),
    columnHelper.accessor("message", {
      cell: (info) => {
        const msg = info.getValue();
        if (!msg)
          return (
            <span className="text-muted-foreground text-xs">No message</span>
          );
        return (
          <button
            className="max-w-[200px] cursor-pointer truncate text-left text-xs outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 active:text-muted-foreground disabled:pointer-events-none disabled:opacity-50"
            onClick={() => onMessageClick(msg)}
            type="button"
          >
            {msg}
          </button>
        );
      },
      header: "Message",
      size: 200,
    }),
    columnHelper.accessor("submittedAt", {
      cell: (info) => (
        <time
          className="font-mono text-muted-foreground text-xs tabular-nums"
          dateTime={new Date(info.getValue()).toISOString()}
        >
          {formatDate(info.getValue())} {formatTime(info.getValue())}
        </time>
      ),
      header: "Submitted",
    }),
    columnHelper.display({
      enableSorting: false,
      id: "actions",
      size: 40,
    }),
  ]);
}

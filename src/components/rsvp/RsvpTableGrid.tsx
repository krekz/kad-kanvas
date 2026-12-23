import { flexRender, type useTable } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { RsvpListItem } from "@/lib/types";
import type { features } from "@/lib/rsvp/rsvp-table-features";

export function RsvpTableGrid({
  onDelete,
  table,
}: {
  onDelete: (id: string) => void;
  table: ReturnType<typeof useTable<typeof features, RsvpListItem>>;
}) {
  return (
    <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
      <table className="w-full table-fixed text-sm">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr
              className="border-border border-b bg-muted/40"
              key={headerGroup.id}
            >
              {headerGroup.headers.map((header) => (
                <th
                  className="px-4 py-2.5 text-left align-middle"
                  key={header.id}
                  style={
                    header.column.getSize() !== 150
                      ? { width: header.column.getSize() }
                      : undefined
                  }
                >
                  {header.column.getCanSort() ? (
                    <button
                      className="inline-flex items-center gap-1 font-medium text-[11px] text-muted-foreground uppercase tracking-[0.12em] outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 active:text-foreground disabled:pointer-events-none disabled:opacity-50"
                      onClick={header.column.getToggleSortingHandler()}
                      type="button"
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                      {header.column.getIsSorted() === "asc" && (
                        <ArrowUp aria-hidden="true" size={10} />
                      )}
                      {header.column.getIsSorted() === "desc" && (
                        <ArrowDown aria-hidden="true" size={10} />
                      )}
                    </button>
                  ) : (
                    flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              className={`border-border border-b last:border-b-0 hover:bg-muted ${row.getIsSelected() ? "bg-muted/70" : ""}`}
              key={row.id}
            >
              {row.getVisibleCells().map((cell) => (
                <td
                  className="break-words px-4 py-3 align-middle"
                  key={cell.id}
                >
                  {cell.column.id === "actions" ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          aria-label={`Actions for ${row.original.guestName}`}
                          className="flex size-11 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/30 active:bg-muted/70 disabled:pointer-events-none disabled:opacity-50"
                          type="button"
                        >
                          <MoreHorizontal aria-hidden="true" size={16} />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          className="text-destructive"
                          onSelect={(event) => {
                            event.preventDefault();
                            requestAnimationFrame(() =>
                              onDelete(row.original.id),
                            );
                          }}
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : (
                    flexRender(cell.column.columnDef.cell, cell.getContext())
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

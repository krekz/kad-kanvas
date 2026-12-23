import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type RowSelectionState, useTable } from "@tanstack/react-table";
import { ChevronLeft, ChevronRight, Download, Inbox } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { RsvpListItem } from "@/lib/types";
import { fetchOk, rsvpListOptions, invalidateQueries } from "@/lib/api/queries";
import { makeColumns } from "@/lib/rsvp/rsvp-table-columns";
import { downloadRsvpExport } from "@/lib/rsvp/rsvp-table-export";
import { features } from "@/lib/rsvp/rsvp-table-features";
import { RsvpTableGrid } from "./RsvpTableGrid";

export function RsvpTable({
  cardId,
  cardSlug,
  rows,
}: {
  cardId: string;
  cardSlug?: string | null;
  rows: RsvpListItem[];
}) {
  const queryClient = useQueryClient();
  const queryKey = rsvpListOptions(cardId).queryKey;

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [globalFilter, setGlobalFilter] = useState("");
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleteRowId, setDeleteRowId] = useState<string | null>(null);
  const [viewMessage, setViewMessage] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const columns = makeColumns(setViewMessage);

  const table = useTable({
    features,
    columns,
    data: rows,
    enableRowSelection: true,
    getRowId: (row) => row.id,
    globalFilterFn: "includesString",
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    state: { globalFilter, rowSelection },
  });

  const selectedIds = useMemo(
    () => table.getSelectedRowModel().rows.map((r) => r.original.id),
    [table],
  );

  async function handleExport() {
    setExporting(true);
    await downloadRsvpExport(cardId, "csv")
      .catch(() => {
        toast.error("Export failed");
      })
      .finally(() => {
        setExporting(false);
      });
  }

  const deleteSelectedMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map((rsvpId) =>
          fetchOk(
            `/api/cards/${cardId}/rsvp/${rsvpId}`,
            { method: "DELETE" },
            "Delete failed",
          ),
        ),
      );
    },
    onSuccess: () => {
      invalidateQueries(queryClient, queryKey);
      setRowSelection({});
      setBulkDeleteOpen(false);
    },
  });

  const deleteRowMutation = useMutation({
    mutationFn: (rsvpId: string) =>
      fetchOk(
        `/api/cards/${cardId}/rsvp/${rsvpId}`,
        { method: "DELETE" },
        "Failed to delete",
      ),
    onSuccess: () => {
      invalidateQueries(queryClient, queryKey);
      setDeleteRowId(null);
    },
  });

  if (rows.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed bg-card/70 p-10 text-center shadow-xs">
        <Inbox
          aria-hidden="true"
          className="mx-auto size-6 text-muted-foreground"
        />
        <p className="mt-3 font-medium text-sm">No RSVP responses yet</p>
        <p className="mt-1 text-muted-foreground text-sm">
          Guests haven't responded to this card yet. Share it to start
          collecting RSVPs.
        </p>
        {cardSlug && (
          <a
            className="mt-4 inline-flex h-8 items-center rounded-full border border-border bg-card px-3.5 text-sm font-medium shadow-xs hover:bg-accent"
            href={`/c/${cardSlug}`}
            target="_blank"
            rel="noreferrer"
          >
            View your card
          </a>
        )}
      </div>
    );
  }

  const { pageIndex, pageSize } = table.state.pagination;
  const shownStart = pageIndex * pageSize + 1;
  const shownEnd = pageIndex * pageSize + table.getRowModel().rows.length;

  return (
    <div className="min-w-0">
      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Input
            aria-label="Search responses"
            className="w-full sm:max-w-xs"
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search responses"
            value={globalFilter}
          />
          <div className="flex flex-wrap items-center gap-1">
            <Button
              disabled={exporting || rows.length === 0}
              onClick={() => void handleExport()}
              size="sm"
              variant="outline"
            >
              <Download className="mr-1.5 size-3.5" />
              {exporting ? "Exporting..." : "Export CSV"}
            </Button>
          </div>
          {selectedIds.length > 0 && (
            <div className="ml-auto flex items-center gap-3">
              <span className="font-mono text-muted-foreground text-xs tabular-nums">
                {selectedIds.length} selected
              </span>
              <Button
                onClick={() => setBulkDeleteOpen(true)}
                size="sm"
                variant="destructive"
              >
                Delete selected
              </Button>
            </div>
          )}
        </div>
      </div>
      <RsvpTableGrid onDelete={(id) => setDeleteRowId(id)} table={table} />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-xs">
        <p className="text-muted-foreground text-xs tabular-nums">
          Showing {shownStart} to {shownEnd} of {rows.length}
        </p>
        <div className="flex items-center gap-1">
          <Button
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            size="sm"
            variant="ghost"
          >
            <ChevronLeft aria-hidden="true" size={14} />
            Previous
          </Button>
          <span className="px-1.5 font-mono text-muted-foreground text-xs tabular-nums">
            {table.state.pagination.pageIndex + 1} / {table.getPageCount()}
          </span>
          <Button
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            size="sm"
            variant="ghost"
          >
            Next
            <ChevronRight aria-hidden="true" size={14} />
          </Button>
        </div>
      </div>

      <ConfirmDialog
        cancelText="Cancel"
        confirmText="Delete"
        description={`This will permanently delete ${selectedIds.length} RSVP response${selectedIds.length !== 1 ? "s" : ""}. This cannot be undone.`}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={() => deleteSelectedMutation.mutate(selectedIds)}
        open={bulkDeleteOpen}
        title="Delete selected responses?"
      />

      <ConfirmDialog
        cancelText="Cancel"
        confirmText="Delete"
        description="This will permanently delete this RSVP response. This cannot be undone."
        onCancel={() => setDeleteRowId(null)}
        onConfirm={() => deleteRowId && deleteRowMutation.mutate(deleteRowId)}
        open={deleteRowId !== null}
        title="Delete response?"
      />

      <Dialog
        onOpenChange={(open) => {
          if (!open) setViewMessage(null);
        }}
        open={viewMessage !== null}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Guest message</DialogTitle>
          </DialogHeader>
          <p className="whitespace-pre-wrap text-sm">{viewMessage}</p>
          <DialogFooter>
            <Button onClick={() => setViewMessage(null)} variant="outline">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { toast } from "sonner";

export async function downloadRsvpExport(cardId: string, kind: "csv") {
  const res = await fetch(`/api/cards/${cardId}/rsvp/export-${kind}`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Export failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `rsvp-${cardId}.${kind}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  toast.success("CSV exported");
}

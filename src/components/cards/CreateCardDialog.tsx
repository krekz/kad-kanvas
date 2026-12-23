import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button, PendingLabel } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  cardEditorSchema,
  fetchJson,
  invalidateQueries,
} from "@/lib/api/queries";

export function CreateCardDialog({
  onOpenChange,
  open,
}: {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");

  const createMutation = useMutation({
    mutationFn: () =>
      fetchJson(
        "/api/cards",
        cardEditorSchema,
        {
          method: "POST",
          body: JSON.stringify({ title: title.trim() || "Invitation" }),
        },
        "Create failed",
      ),
    onSuccess: (card) => {
      invalidateQueries(queryClient, ["cards"]);
      onOpenChange(false);
      setTitle("");
      void navigate({ params: { id: card.id }, to: "/card/$id/edit" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>New card</DialogTitle>
          <DialogDescription>
            Give it a title. You can change the slug and date later in settings.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
        >
          <Field>
            <FieldLabel className="text-xs" htmlFor="new-card-title">
              Title
            </FieldLabel>
            <Input
              autoFocus
              id="new-card-title"
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Yusri & Aminah"
              value={title}
            />
          </Field>
          <div className="flex justify-end gap-1">
            <Button
              onClick={() => onOpenChange(false)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button disabled={createMutation.isPending} type="submit">
              {createMutation.isPending ? (
                <PendingLabel pending widthClassName="w-24" />
              ) : (
                "Create & edit"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  adoptDraftVersion,
  invalidateQueries,
  isDraftConflict,
  patchCardFields,
} from "@/lib/api/queries";
import { useEditorSaveStore } from "@/stores/editor-save-store";
import { lockForConflict } from "./use-card-editor";

export function useUpdateCardFeatures(cardId: string | undefined) {
  const queryClient = useQueryClient();

  return async (updates: Record<string, unknown>): Promise<void> => {
    if (!cardId) return;
    try {
      const saved = await patchCardFields(cardId, updates, "Update failed");
      adoptDraftVersion(cardId, saved);
      invalidateQueries(queryClient, ["card", cardId]);
      invalidateQueries(queryClient, ["cards"]);
    } catch (error) {
      if (isDraftConflict(error)) {
        lockForConflict();
        toast.error("This card changed elsewhere. Reload the latest draft.");
        return;
      }
      toast.error(error instanceof Error ? error.message : "Update failed");
    }
  };
}

export function useEditorReadOnly(): boolean {
  return useEditorSaveStore((s) => s.conflict);
}

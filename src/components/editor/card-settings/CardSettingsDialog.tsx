import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button, PendingLabel } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  adoptDraftVersion,
  isDraftConflict,
  invalidateQueries,
  patchCardSettings,
  publicCardUrl,
  type CardEditorDetail,
} from "@/lib/api/queries";
import { formatSlug, slugSchema } from "@/lib/types";
import { useEditorSaveStore } from "@/stores/editor-save-store";
import {
  cardSettingsDirty,
  initialCardSettingsValues,
  type CardSettingsValues,
} from "./card-settings-values";
import { PublicLinkActions } from "./PublicLinkActions";

function saveCardSettings(
  card: CardEditorDetail,
  values: {
    title: string;
    slug: string | null;
    eventDate: string | null;
    seoDescription: string | null;
    rsvpConfig: CardEditorDetail["rsvpConfig"];
  },
): Promise<CardEditorDetail> {
  return patchCardSettings(card.id, values);
}

export function CardSettingsDialog({
  card,
  open,
  onOpenChange,
}: {
  card: CardEditorDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const conflict = useEditorSaveStore((s) => s.conflict);
  const [values, setValues] = useState<CardSettingsValues>(() =>
    initialCardSettingsValues(card),
  );
  const [error, setError] = useState<string | null>(null);
  const {
    title,
    slugText,
    slugTouched,
    eventDate,
    seoDescription,
    rsvpMessage,
  } = values;
  const settingsDirty = cardSettingsDirty(card, values);
  const slugSuggestion = slugTouched ? null : formatSlug(title);
  const draftSlugPreview = formatSlug(slugText);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const slugParsed = slugSchema.safeParse(slugText);
      if (!slugParsed.success) {
        throw new Error(slugParsed.error.issues[0]?.message ?? "Invalid slug");
      }
      return saveCardSettings(card, {
        title: title.trim() || "Invitation",
        slug: slugParsed.data,
        eventDate: eventDate || null,
        seoDescription: seoDescription.trim() || null,
        rsvpConfig: rsvpMessage.trim() ? { message: rsvpMessage.trim() } : null,
      });
    },
    onSuccess: (detail) => {
      adoptDraftVersion(card.id, detail);
      invalidateQueries(queryClient, ["card", card.id]);
      invalidateQueries(queryClient, ["cards"]);
      toast.success("Card settings saved to draft");
      onOpenChange(false);
    },
    onError: (e: Error) => {
      if (isDraftConflict(e)) {
        useEditorSaveStore.setState({ conflict: true, saveStatus: "error" });
      }
      setError(e.message);
      toast.error(e.message);
    },
  });

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="grid max-h-[calc(100dvh-2rem)] gap-1 overflow-y-auto p-6 sm:max-w-md">
        <DialogHeader className="gap-1.5 text-left">
          <DialogTitle className="font-serif text-xl">
            Card settings
          </DialogTitle>
          <DialogDescription>
            Saved to the draft. Publish from the toolbar to update the live
            card.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="general">
          <TabsList aria-label="Card settings sections">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="link">Public link</TabsTrigger>
          </TabsList>

          <TabsContent value="link" className="grid gap-1">
            <PublicLinkActions card={card} settingsDirty={settingsDirty} />
            <div className="grid gap-1">
              <Field>
                <FieldLabel className="text-xs" htmlFor="card-slug">
                  Draft slug
                </FieldLabel>
                <Input
                  id="card-slug"
                  onChange={(e) =>
                    setValues({
                      ...values,
                      slugText: e.target.value,
                      slugTouched: true,
                    })
                  }
                  placeholder={slugSuggestion ?? "yusri-aminah"}
                  value={slugText}
                />
                <FieldDescription>
                  {draftSlugPreview
                    ? publicCardUrl(draftSlugPreview)
                    : "Up to 3 words, alphabetic only. Leave empty to keep it unset."}
                </FieldDescription>
              </Field>
            </div>
          </TabsContent>

          <TabsContent value="general">
            <form
              className="grid gap-1"
              onSubmit={(e) => {
                e.preventDefault();
                setError(null);
                saveMutation.mutate();
              }}
            >
              <Field>
                <FieldLabel className="text-xs" htmlFor="card-title">
                  Title
                </FieldLabel>
                <Input
                  id="card-title"
                  onChange={(e) =>
                    setValues({ ...values, title: e.target.value })
                  }
                  value={title}
                />
              </Field>
              <Field>
                <FieldLabel className="text-xs" htmlFor="card-event-date">
                  Event date &amp; time
                </FieldLabel>
                <Input
                  id="card-event-date"
                  onChange={(e) =>
                    setValues({ ...values, eventDate: e.target.value })
                  }
                  type="datetime-local"
                  value={eventDate ? eventDate.slice(0, 16) : ""}
                />
              </Field>
              <Field>
                <FieldLabel className="text-xs" htmlFor="card-seo">
                  SEO description (optional)
                </FieldLabel>
                <Textarea
                  id="card-seo"
                  maxLength={200}
                  onChange={(e) =>
                    setValues({ ...values, seoDescription: e.target.value })
                  }
                  rows={2}
                  value={seoDescription}
                />
              </Field>
              <Field>
                <FieldLabel className="text-xs" htmlFor="card-rsvp-message">
                  RSVP intro message (optional)
                </FieldLabel>
                <Textarea
                  id="card-rsvp-message"
                  maxLength={500}
                  onChange={(e) =>
                    setValues({ ...values, rsvpMessage: e.target.value })
                  }
                  rows={2}
                  value={rsvpMessage}
                />
              </Field>
              {error && (
                <p
                  className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive text-sm"
                  role="alert"
                >
                  {error}
                </p>
              )}
              <div className="flex items-center justify-end gap-1 border-t pt-4">
                <Button
                  onClick={() => onOpenChange(false)}
                  type="button"
                  variant="outline"
                >
                  Cancel
                </Button>
                <Button
                  disabled={saveMutation.isPending || conflict}
                  type="submit"
                >
                  {saveMutation.isPending ? (
                    <PendingLabel pending widthClassName="w-24" />
                  ) : (
                    "Save draft settings"
                  )}
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import { Button, PendingLabel } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  extractYouTubeStart,
  parseStartTimeInput,
  withYouTubeStartTime,
} from "@/lib/types";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";
import { musicUrlSchema } from "@/lib/types";

type MusicDrawerUpdate = (field: "musicUrl", value: string) => void;

const validateStartAt = ({ value }: { value: string }) => {
  if (parseStartTimeInput(value) === null) {
    return { message: "Enter seconds like 90, or 1:30 or 1m30s" };
  }
  return undefined;
};

export function MusicEdit({
  musicUrl,
  onUpdateFeature,
}: {
  musicUrl?: string | null | undefined;
  onUpdateFeature?: MusicDrawerUpdate | undefined;
}) {
  const { textColor } = useNavbarStyleStore();
  const [initial] = useState(() => {
    const stored = musicUrl ?? "";
    const storedStart = extractYouTubeStart(stored);
    return {
      musicUrl:
        storedStart !== null ? withYouTubeStartTime(stored, null) : stored,
      musicStartAt: storedStart !== null ? String(storedStart) : "",
    };
  });

  const form = useForm({
    defaultValues: initial,
    onSubmit: ({ value }) => {
      const parsed = parseStartTimeInput(value.musicStartAt);
      onUpdateFeature?.(
        "musicUrl",
        withYouTubeStartTime(value.musicUrl, parsed?.seconds ?? null),
      );
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      style={{ color: textColor }}
    >
      <div className="grid gap-3">
        <form.Field
          name="musicUrl"
          validators={{ onBlur: musicUrlSchema, onSubmit: musicUrlSchema }}
        >
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel className="text-xs" htmlFor={field.name}>
                  YouTube URL
                </FieldLabel>
                <Input
                  aria-invalid={isInvalid}
                  id={field.name}
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(e) => {
                    const next = e.target.value;
                    const detected = extractYouTubeStart(next);
                    if (detected !== null) {
                      form.setFieldValue("musicStartAt", String(detected));
                      field.handleChange(withYouTubeStartTime(next, null));
                      return;
                    }
                    field.handleChange(next);
                  }}
                  placeholder="https://youtu.be/... or https://www.youtube.com/watch?v=..."
                  value={field.state.value}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
        <form.Field
          name="musicStartAt"
          validators={{
            onBlur: validateStartAt,
            onChange: validateStartAt,
            onSubmit: validateStartAt,
          }}
        >
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel className="text-xs" htmlFor={field.name}>
                  Start at
                </FieldLabel>
                <Input
                  aria-invalid={isInvalid}
                  id={field.name}
                  maxLength={12}
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="90 or 1:30"
                  value={field.state.value}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
        <form.Subscribe
          selector={(state) => ({
            canSubmit: state.canSubmit,
            isSubmitting: state.isSubmitting,
          })}
        >
          {({ canSubmit, isSubmitting }) => (
            <Button
              disabled={!canSubmit}
              size="sm"
              type="submit"
              variant="outline"
            >
              {isSubmitting ? (
                <PendingLabel pending widthClassName="w-20" />
              ) : (
                "Save music"
              )}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}

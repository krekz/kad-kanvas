import { useForm } from "@tanstack/react-form";
import { Button, PendingLabel } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";
import { locationAddressSchema, mapsLinkSchema } from "@/lib/types";

export function LocationEdit({
  locationAddress,
  mapsLink,
  onUpdateFeatures,
}: {
  locationAddress?: string | null | undefined;
  mapsLink?: string | null | undefined;
  onUpdateFeatures?: ((updates: Record<string, string>) => void) | undefined;
}) {
  const { textColor } = useNavbarStyleStore();
  const form = useForm({
    defaultValues: {
      locationAddress: locationAddress ?? "",
      mapsLink: mapsLink ?? "",
    },
    onSubmit: ({ value }) => {
      onUpdateFeatures?.({
        locationAddress: value.locationAddress,
        mapsLink: value.mapsLink,
      });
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
          name="locationAddress"
          validators={{
            onBlur: locationAddressSchema,
            onSubmit: locationAddressSchema,
          }}
        >
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid} style={{ color: textColor }}>
                <FieldLabel
                  className="text-inherit text-xs"
                  htmlFor={field.name}
                >
                  Address / venue details
                </FieldLabel>
                <Textarea
                  aria-invalid={isInvalid}
                  id={field.name}
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="Enter the event venue address or directions..."
                  rows={3}
                  value={field.state.value}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
        <form.Field
          name="mapsLink"
          validators={{ onBlur: mapsLinkSchema, onSubmit: mapsLinkSchema }}
        >
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid} style={{ color: textColor }}>
                <FieldLabel
                  className="text-inherit text-xs"
                  htmlFor={field.name}
                >
                  Google Maps link (optional)
                </FieldLabel>
                <Input
                  aria-invalid={isInvalid}
                  id={field.name}
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="https://maps.app.goo.gl/... or https://www.google.com/maps/place/..."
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
                "Save location"
              )}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}

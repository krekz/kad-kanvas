import { Button, PendingLabel } from "@/components/ui/button";
import { MAX_PAX, paxSchema } from "./rsvp-form-shared";
import type { RsvpFormInstance } from "./rsvp-form-shared";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { RsvpConfig } from "@/lib/types";
import { rsvpResponseSchema } from "@/lib/types";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";

export function RsvpFields({
  form,
  cardId,
  formError,
  rsvpConfig,
}: {
  form: RsvpFormInstance;
  cardId?: string | undefined;
  formError: string | null;
  rsvpConfig?: RsvpConfig | null | undefined;
}) {
  const { background, textColor } = useNavbarStyleStore();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <div className="grid gap-3" style={{ color: textColor }}>
        {rsvpConfig?.message && (
          <p className="text-sm" style={{ color: textColor }}>
            {rsvpConfig.message}
          </p>
        )}
        <form.Field
          name="guestName"
          validators={{
            onBlur: rsvpResponseSchema.shape.guestName,
            onSubmit: rsvpResponseSchema.shape.guestName,
          }}
        >
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={invalid} style={{ color: textColor }}>
                <FieldLabel
                  className="text-inherit text-xs"
                  htmlFor={field.name}
                >
                  Name
                </FieldLabel>
                <Input
                  aria-invalid={invalid}
                  id={field.name}
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  value={field.state.value}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
        <form.Field
          name="phone"
          validators={{
            onBlur: rsvpResponseSchema.shape.phone.unwrap(),
            onChange: rsvpResponseSchema.shape.phone.unwrap(),
            onSubmit: rsvpResponseSchema.shape.phone.unwrap(),
          }}
        >
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={invalid} style={{ color: textColor }}>
                <div className="flex items-baseline gap-1 text-xs">
                  <FieldLabel
                    className="text-inherit text-xs"
                    htmlFor={field.name}
                  >
                    Phone
                  </FieldLabel>
                  <span id="rsvp-phone-hint">(optional)</span>
                </div>
                <Input
                  aria-describedby="rsvp-phone-hint"
                  aria-invalid={invalid}
                  autoComplete="tel-national"
                  id={field.name}
                  maxLength={12}
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="0123456789"
                  type="tel"
                  value={field.state.value}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
        <form.Field name="attending">
          {(field) => (
            <div
              className="flex items-center gap-1"
              style={{ color: textColor }}
            >
              <Switch
                checked={field.state.value}
                onCheckedChange={(checked) => field.handleChange(checked)}
              />
              <FieldLabel className="text-inherit text-xs">
                Attending
              </FieldLabel>
            </div>
          )}
        </form.Field>
        <form.Field
          listeners={{
            onChange: ({ value }) => {
              if (!value) form.setFieldValue("pax", 1);
            },
          }}
          name="pax"
          validators={{ onChange: paxSchema }}
        >
          {(field) => (
            <form.Subscribe selector={(state) => state.values.attending}>
              {(attending) =>
                attending ? (
                  <Field
                    data-invalid={
                      field.state.meta.isTouched && !field.state.meta.isValid
                    }
                    style={{ color: textColor }}
                  >
                    <FieldLabel
                      className="text-inherit text-xs"
                      htmlFor={field.name}
                    >
                      Number of guests (pax)
                    </FieldLabel>
                    <select
                      aria-invalid={
                        field.state.meta.isTouched && !field.state.meta.isValid
                      }
                      aria-label="Number of guests (pax)"
                      className="h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-1 font-sans text-base outline-none focus-visible:border-current focus-visible:ring-[3px] focus-visible:ring-current max-md:min-h-11 md:text-sm"
                      id={field.name}
                      name={field.name}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(Number(event.target.value))
                      }
                      style={{
                        backgroundColor: background,
                        borderColor: textColor,
                        color: textColor,
                      }}
                      value={field.state.value}
                    >
                      {Array.from({ length: MAX_PAX }, (_, i) => i + 1).map(
                        (pax) => (
                          <option key={pax} value={pax}>
                            {pax} {pax === 1 ? "guest" : "guests"}
                          </option>
                        ),
                      )}
                    </select>
                    {field.state.meta.isTouched &&
                      field.state.meta.errors.length > 0 && (
                        <FieldError errors={field.state.meta.errors} />
                      )}
                  </Field>
                ) : null
              }
            </form.Subscribe>
          )}
        </form.Field>
        <form.Field
          name="message"
          validators={{ onBlur: rsvpResponseSchema.shape.message }}
        >
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={invalid} style={{ color: textColor }}>
                <FieldLabel
                  className="text-inherit text-xs"
                  htmlFor={field.name}
                >
                  Message (optional)
                </FieldLabel>
                <Textarea
                  aria-invalid={invalid}
                  id={field.name}
                  maxLength={500}
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  rows={3}
                  value={field.state.value ?? ""}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
        {formError && <p className="text-destructive text-xs">{formError}</p>}
        <form.Subscribe
          selector={(state) => ({
            canSubmit: state.canSubmit,
            isSubmitting: state.isSubmitting,
          })}
        >
          {({ canSubmit, isSubmitting }) => (
            <Button
              disabled={!canSubmit || !cardId}
              size="sm"
              type="submit"
              variant="outline"
            >
              {isSubmitting ? (
                <PendingLabel pending widthClassName="w-24" />
              ) : (
                "Submit RSVP"
              )}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}

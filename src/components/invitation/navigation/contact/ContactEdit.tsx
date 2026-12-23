import { useForm } from "@tanstack/react-form";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button, PendingLabel } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";
import type { ZodType } from "zod";
import {
  CONTACT_LIST_MAX,
  type ContactEntry,
  contactListSchema,
  contactNameSchema,
  contactPhoneSchema,
} from "@/lib/types";

function fieldValidator(schema: ZodType<string>) {
  return ({ value }: { value: string }) => {
    if (value.trim() === "") return undefined;
    const message = schema.safeParse(value).error?.issues[0]?.message;
    return message === undefined ? undefined : { message };
  };
}

const validateName = fieldValidator(contactNameSchema);
const validatePhone = fieldValidator(contactPhoneSchema);
type ContactFormEntry = ContactEntry & { formId: number };
let nextContactFormId = 0;

function makeContactFormEntry(contact?: ContactEntry): ContactFormEntry {
  return {
    ...(contact ?? { name: "", phone: "" }),
    formId: nextContactFormId++,
  };
}

export function ContactEdit({
  contacts,
  onUpdateContacts,
}: {
  contacts: ContactEntry[];
  onUpdateContacts?: ((contacts: ContactEntry[]) => void) | undefined;
}) {
  const { textColor } = useNavbarStyleStore();
  const [formError, setFormError] = useState<string | null>(null);
  const initialContacts: ContactFormEntry[] =
    contacts.length > 0
      ? contacts.map(makeContactFormEntry)
      : [makeContactFormEntry()];
  const form = useForm({
    defaultValues: { contacts: initialContacts },
    onSubmit: ({ value }) => {
      const rows = value.contacts.map(
        ({ formId: _formId, ...contact }) => contact,
      );
      if (
        rows.some(
          ({ name, phone }) => (name.trim() === "") !== (phone.trim() === ""),
        )
      ) {
        setFormError("Each contact needs both a name and a phone number.");
        return;
      }
      const parsed = contactListSchema.safeParse(
        rows.filter(
          ({ name, phone }) => name.trim() !== "" && phone.trim() !== "",
        ),
      );
      if (!parsed.success) {
        setFormError(parsed.error.issues[0]?.message ?? "Invalid contact");
        return;
      }
      setFormError(null);
      onUpdateContacts?.(parsed.data);
    },
  });

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      style={{ color: textColor }}
    >
      <div
        className="grid min-h-0 flex-1 gap-3 overflow-y-auto overscroll-contain"
        style={{ touchAction: "pan-y" }}
      >
        <form.Field mode="array" name="contacts">
          {(field) => (
            <div className="grid gap-3">
              {field.state.value.map((contact, index) => (
                <div
                  className="grid gap-1 border border-border p-3"
                  key={contact.formId}
                >
                  <form.Field
                    name={`contacts[${index}].name`}
                    validators={{
                      onBlur: validateName,
                      onChange: validateName,
                      onSubmit: validateName,
                    }}
                  >
                    {(nameField) => {
                      const isInvalid =
                        nameField.state.meta.isTouched &&
                        !nameField.state.meta.isValid;
                      return (
                        <Field
                          data-invalid={isInvalid}
                          style={{ color: textColor }}
                        >
                          <FieldLabel
                            className="text-inherit text-xs"
                            htmlFor={nameField.name}
                          >
                            Name
                          </FieldLabel>
                          <Input
                            aria-invalid={isInvalid}
                            id={nameField.name}
                            maxLength={40}
                            name={nameField.name}
                            onBlur={nameField.handleBlur}
                            onChange={(e) =>
                              nameField.handleChange(e.target.value)
                            }
                            placeholder="Aina"
                            value={nameField.state.value}
                          />
                          {isInvalid && (
                            <FieldError errors={nameField.state.meta.errors} />
                          )}
                        </Field>
                      );
                    }}
                  </form.Field>
                  <form.Field
                    name={`contacts[${index}].phone`}
                    validators={{
                      onBlur: validatePhone,
                      onChange: validatePhone,
                      onSubmit: validatePhone,
                    }}
                  >
                    {(phoneField) => {
                      const isInvalid =
                        phoneField.state.meta.isTouched &&
                        !phoneField.state.meta.isValid;
                      return (
                        <Field
                          data-invalid={isInvalid}
                          style={{ color: textColor }}
                        >
                          <FieldLabel
                            className="text-inherit text-xs"
                            htmlFor={phoneField.name}
                          >
                            Phone
                          </FieldLabel>
                          <Input
                            aria-invalid={isInvalid}
                            id={phoneField.name}
                            inputMode="tel"
                            maxLength={11}
                            name={phoneField.name}
                            onBlur={phoneField.handleBlur}
                            onChange={(e) =>
                              phoneField.handleChange(e.target.value)
                            }
                            placeholder="0123456789"
                            value={phoneField.state.value}
                          />
                          {isInvalid && (
                            <FieldError errors={phoneField.state.meta.errors} />
                          )}
                        </Field>
                      );
                    }}
                  </form.Field>
                  <Button
                    aria-label={`Remove contact ${index + 1}`}
                    className="text-inherit hover:bg-current/10 hover:text-inherit focus-visible:ring-current"
                    disabled={field.state.value.length === 1}
                    onClick={() => field.removeValue(index)}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    <Trash2 className="size-4" />
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                disabled={field.state.value.length >= CONTACT_LIST_MAX}
                onClick={() => field.pushValue(makeContactFormEntry())}
                size="sm"
                type="button"
                variant="outline"
              >
                <Plus className="size-4" />
                Add contact
              </Button>
            </div>
          )}
        </form.Field>
      </div>
      <div className="grid shrink-0 gap-1 pt-3" style={{ touchAction: "none" }}>
        {formError && <p className="text-destructive text-xs">{formError}</p>}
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
                "Save contact"
              )}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}

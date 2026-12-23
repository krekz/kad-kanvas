import { AuthAside } from "@/components/auth/AuthAside";
import { useForm } from "@tanstack/react-form";
import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button, PendingLabel } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signUp } from "@/lib/auth-client";
import { StorageSettingsForm } from "@/components/settings/StorageSettingsForm";
import { getUserCount } from "@/lib/auth-guards";
import { z } from "zod";

export const Route = createFileRoute("/setup")({
  beforeLoad: async ({ context }) => {
    if (context.user) throw redirect({ to: "/cards" });
    const count = await getUserCount();
    if (count > 0) throw redirect({ to: "/login" });
  },
  component: SetupPage,
});

const setupSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

function SetupPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [accountCreated, setAccountCreated] = useState(false);
  const [storageSaved, setStorageSaved] = useState(false);

  useEffect(() => {
    if (storageSaved) void navigate({ to: "/cards" });
  }, [navigate, storageSaved]);

  const form = useForm({
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
    validators: { onSubmit: setupSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      const result = await signUp.email({
        name: value.name.trim(),
        email: value.email.trim(),
        password: value.password,
      });
      if (result.error) {
        setError(
          result.error.message?.includes("closed")
            ? "Registration is closed. An admin account already exists."
            : (result.error.message ?? "Setup failed. Try again."),
        );
        return;
      }
      setAccountCreated(true);
    },
  });

  return (
    <main className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
      <AuthAside />
      <div className="editor-dots grid place-items-center p-6 lg:bg-card lg:bg-none lg:[background-image:none]">
        <div className="w-full max-w-xl">
          {accountCreated ? (
            <div className="grid gap-1">
              <div className="lg:text-left text-center">
                <h2 className="font-serif text-xl font-semibold">
                  Admin created.
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  One last choice remains. Where should uploaded images live?
                  Local disk works with zero setup. You can change this any time
                  in Settings.
                </p>
              </div>
              <StorageSettingsForm afterSave={() => setStorageSaved(true)} />
            </div>
          ) : (
            <>
              <div className="mb-6 lg:text-left text-center">
                <p className="mt-1 text-sm text-muted-foreground">
                  First-time setup. Create the single admin account for this
                  self-hosted instance. Registration closes permanently after
                  this.
                </p>
              </div>
              <form
                className="grid gap-1 rounded-3xl border border-border bg-card p-6 shadow-lg"
                onSubmit={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void form.handleSubmit();
                }}
              >
                <form.Field name="name">
                  {(field) => {
                    const invalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={invalid}>
                        <FieldLabel htmlFor={field.name}>Your name</FieldLabel>
                        <Input
                          aria-invalid={invalid}
                          autoComplete="name"
                          id={field.name}
                          name={field.name}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          placeholder="Admin"
                          value={field.state.value}
                        />
                        {invalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                </form.Field>
                <form.Field name="email">
                  {(field) => {
                    const invalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={invalid}>
                        <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                        <Input
                          aria-invalid={invalid}
                          autoComplete="email"
                          id={field.name}
                          name={field.name}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          placeholder="you@example.com"
                          type="email"
                          value={field.state.value}
                        />
                        {invalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                </form.Field>
                <form.Field name="password">
                  {(field) => {
                    const invalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={invalid}>
                        <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                        <Input
                          aria-invalid={invalid}
                          autoComplete="new-password"
                          id={field.name}
                          name={field.name}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          placeholder="At least 8 characters"
                          type="password"
                          value={field.state.value}
                        />
                        {invalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                </form.Field>
                <form.Field name="confirmPassword">
                  {(field) => {
                    const invalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;
                    return (
                      <Field data-invalid={invalid}>
                        <FieldLabel htmlFor={field.name}>
                          Confirm password
                        </FieldLabel>
                        <Input
                          aria-invalid={invalid}
                          autoComplete="new-password"
                          id={field.name}
                          name={field.name}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          type="password"
                          value={field.state.value}
                        />
                        {invalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                </form.Field>
                {error && (
                  <p className="text-destructive text-sm" role="alert">
                    {error}
                  </p>
                )}
                <form.Subscribe
                  selector={(state) => ({
                    canSubmit: state.canSubmit,
                    isSubmitting: state.isSubmitting,
                  })}
                >
                  {({ canSubmit, isSubmitting }) => (
                    <Button
                      className="w-full rounded-full"
                      disabled={!canSubmit}
                      type="submit"
                    >
                      {isSubmitting ? (
                        <PendingLabel pending widthClassName="w-32" />
                      ) : (
                        "Create admin account"
                      )}
                    </Button>
                  )}
                </form.Subscribe>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

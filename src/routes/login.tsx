import { AuthAside } from "@/components/auth/AuthAside";
import { useForm } from "@tanstack/react-form";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button, PendingLabel } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signIn } from "@/lib/auth-client";
import { getUserCount } from "@/lib/auth-guards";
import { z } from "zod";

export const Route = createFileRoute("/login")({
  beforeLoad: async ({ context }) => {
    if (context.user) throw redirect({ to: "/cards" });
    const count = await getUserCount();
    if (count === 0) throw redirect({ to: "/setup" });
  },
  component: LoginPage,
});

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

function LoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const form = useForm({
    defaultValues: { email: "", password: "" },
    validators: { onSubmit: loginSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      const result = await signIn.email({
        email: value.email.trim(),
        password: value.password,
      });
      if (result.error) {
        setError(result.error.message ?? "Invalid email or password");
        return;
      }
      await navigate({ to: "/cards" });
    },
  });

  return (
    <main className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
      <AuthAside />
      <div className="editor-dots grid place-items-center p-6 lg:bg-card lg:bg-none lg:[background-image:none]">
        <div className="w-full max-w-xl">
          <div className="mb-6 lg:text-left text-center">
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in to manage your invitations.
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
                    {invalid && <FieldError errors={field.state.meta.errors} />}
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
                      autoComplete="current-password"
                      id={field.name}
                      name={field.name}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      type="password"
                      value={field.state.value}
                    />
                    {invalid && <FieldError errors={field.state.meta.errors} />}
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
                    <PendingLabel pending widthClassName="w-20" />
                  ) : (
                    "Sign in"
                  )}
                </Button>
              )}
            </form.Subscribe>
          </form>
        </div>
      </div>
    </main>
  );
}

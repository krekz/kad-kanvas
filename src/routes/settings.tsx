import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowLeft, Database } from "lucide-react";
import { StorageSettingsForm } from "@/components/settings/StorageSettingsForm";

export const Route = createFileRoute("/settings")({
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: "/login" });
  },
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <main className="editor-dots flex-1">
      <div className="mx-auto w-full max-w-3xl p-6 sm:p-10">
        <Link
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          to="/cards"
        >
          <ArrowLeft size={16} /> Back to cards
        </Link>
        <h1 className="mt-4 font-serif text-4xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Where uploaded images live. Public domain and exposure mode are set at
          install time. See the deployment guide.
        </p>

        <section className="mt-8 grid gap-1 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 shrink-0" size={20} />
            <div>
              <h2 className="font-medium">Image storage</h2>
              <p className="text-sm text-muted-foreground">
                On Vercel: Blob (recommended) or S3. Self-hosted: S3
                (recommended) or local disk. Switch any time. Old images keep
                working.
              </p>
            </div>
          </div>
          <StorageSettingsForm />
        </section>
      </div>
    </main>
  );
}

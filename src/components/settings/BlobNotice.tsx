export function BlobNotice({ configured }: { configured: boolean }) {
  return (
    <p className="rounded-2xl border border-border p-4 text-sm text-muted-foreground">
      {configured
        ? "Vercel Blob is connected. New uploads will go to your Blob store."
        : "No Blob store found. Create a public Blob store and connect it to this Vercel project, then redeploy."}
    </p>
  );
}

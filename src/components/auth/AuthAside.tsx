export function AuthAside() {
  return (
    <aside
      aria-hidden="true"
      className="editor-dots relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-10"
    >
      <p className="font-serif text-lg font-semibold">kad-kanvas</p>
      <div>
        <p className="font-serif text-4xl leading-tight font-semibold text-balance">
          Invitations you compose
          <br />
          on a canvas.
        </p>
        <p className="mt-3 max-w-sm text-sm text-muted-foreground">
          One admin manages unlimited cards on your own server, with no plans
          and no expiry.
        </p>
      </div>
      <p className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
        Self-hosted · Single admin
      </p>
    </aside>
  );
}

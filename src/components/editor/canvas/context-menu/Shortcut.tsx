export function Shortcut({ children }: { children: React.ReactNode }) {
  return (
    <span className="ml-auto text-muted-foreground text-xs tracking-widest">
      {children}
    </span>
  );
}

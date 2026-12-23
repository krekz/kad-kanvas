import { Bone } from "@/components/ui/bone";

export function EditorSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading editor"
      className="editor-dots flex h-[100dvh] flex-col p-3"
      role="status"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
        <Bone className="size-9 rounded-full" />
        <div className="grid gap-1">
          <Bone className="h-4 w-40" />
          <Bone className="h-3 w-24" />
        </div>
        <div className="ml-auto flex gap-1">
          <Bone className="h-8 w-24 rounded-full" />
          <Bone className="h-8 w-20 rounded-full" />
        </div>
      </div>
      <div className="mt-3 flex min-h-0 flex-1 gap-3">
        <div className="hidden w-16 shrink-0 rounded-full border border-border bg-card p-2 shadow-sm xl:block">
          <div className="grid gap-1">
            <Bone className="mx-auto size-11 rounded-full" />
            <Bone className="mx-auto size-11 rounded-full" />
            <Bone className="mx-auto size-11 rounded-full" />
          </div>
        </div>
        <div className="hidden w-80 shrink-0 rounded-3xl border border-border bg-card p-4 shadow-xl xl:block">
          <Bone className="h-4 w-32" />
          <div className="mt-4 grid gap-1">
            <Bone className="h-10 w-full rounded-full" />
            <Bone className="h-24 w-full rounded-2xl" />
            <Bone className="h-10 w-full rounded-full" />
          </div>
        </div>
        <div className="mx-auto w-[448px] max-w-full flex-1 rounded-2xl border border-border bg-card shadow-sm" />
        <div className="hidden w-80 shrink-0 rounded-3xl border border-border bg-card p-4 shadow-xl xl:block">
          <Bone className="h-4 w-36" />
          <div className="mt-4 grid gap-3">
            <Bone className="h-11 w-full rounded-full" />
            <Bone className="h-11 w-full rounded-full" />
            <Bone className="h-32 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { SidebarInsertContent } from "./SidebarInsertContent";
import { LayerPanel } from "@/components/editor/layers/LayerPanel";
import { cn } from "@/lib/utils";
import type { SidebarProps } from "@/types/editor/shell/sidebar-props";
import { EditorRail } from "./EditorRail";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";

export function Sidebar({
  insertTab,
  mobilePanel,
  onMobileClose,
  onInsertChange,
}: SidebarProps) {
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const mobileOpen = mobilePanel === "insert" || mobilePanel === "layers";
  const [desktopHidden, setDesktopHidden] = useState(false);
  const closePanel = () => {
    setDesktopHidden(true);
    onInsertChange?.(undefined);
  };
  const showPanel = !mobileOpen && !desktopHidden;

  const insertContent = insertTab ? (
    <SidebarInsertContent insertTab={insertTab} onClose={closePanel} />
  ) : null;

  const layer = (
    <fieldset className="contents" disabled={readOnly}>
      <LayerPanel onClose={closePanel} />
    </fieldset>
  );

  const panel = (
    <div
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-xl",
        mobileOpen
          ? "flex h-full flex-1 flex-col"
          : "hidden h-full max-h-full w-80 shrink-0 xl:flex xl:flex-col xl:shrink-0",
      )}
    >
      {insertTab ? insertContent : layer}
    </div>
  );

  const rail = (
    <EditorRail
      insertTab={insertTab}
      mobilePanel={mobilePanel}
      onInsertChange={(tab) => {
        setDesktopHidden(false);
        onInsertChange?.(tab);
      }}
      onToggleLayers={() => {
        if (mobileOpen && mobilePanel === "layers") onMobileClose?.();
        else if (insertTab !== undefined) {
          setDesktopHidden(false);
          onInsertChange?.(undefined);
        } else if (desktopHidden) {
          setDesktopHidden(false);
        } else {
          closePanel();
        }
      }}
    />
  );

  if (mobileOpen) {
    return (
      <>
        <div
          aria-label="Editor sidebar"
          className="fixed inset-x-2 bottom-20 z-50 flex h-[min(72dvh,40rem)] items-stretch gap-1"
        >
          {rail}
          {panel}
        </div>
        <button
          aria-label="Close editor panel"
          className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[2px] xl:hidden"
          onClick={onMobileClose}
          type="button"
        />
      </>
    );
  }

  return (
    <div className="z-40 editor-dots hidden items-stretch gap-1 py-3 pl-3 xl:flex">
      {rail}
      {showPanel ? (
        <div className="flex h-full max-h-full min-h-0">{panel}</div>
      ) : null}
    </div>
  );
}

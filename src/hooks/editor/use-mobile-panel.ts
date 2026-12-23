import { useNavigate } from "@tanstack/react-router";
import { startTransition, useState, useSyncExternalStore } from "react";
import type { InsertTab } from "@/lib/editor/editor-canvas-schema";
import type { EditorMobilePanel } from "@/types/editor/panels";

const desktopQuery = "(min-width: 80rem)";
function subscribeDesktop(onChange: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function useMobilePanel(insertTab: InsertTab | undefined) {
  const [mobilePanel, setMobilePanel] = useState<EditorMobilePanel | null>(
    null,
  );
  const navigate = useNavigate();
  const desktop = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  );

  const sidebarPanel = mobilePanel === "properties" ? null : mobilePanel;

  const clearInsertTab = () => {
    if (insertTab) {
      startTransition(() => navigate({ search: {}, to: "." }));
    }
  };

  const closeMobilePanel = () => {
    setMobilePanel(null);
    clearInsertTab();
  };

  const openInsertPanel = (tab: InsertTab) => {
    if (insertTab === tab) {
      closeMobilePanel();
      return;
    }
    if (!desktop) setMobilePanel("insert");
    startTransition(() => navigate({ search: { tab }, to: "." }));
  };

  const toggleMobilePanel = (panel: Exclude<EditorMobilePanel, "insert">) => {
    if (mobilePanel === panel) {
      closeMobilePanel();
      return;
    }
    setMobilePanel(panel);
    clearInsertTab();
  };

  return {
    closeMobilePanel,
    mobilePanel,
    openInsertPanel,
    toggleMobilePanel,
    sidebarPanel,
    showSidebar: desktop || sidebarPanel !== null,
    showInspector: desktop || mobilePanel === "properties",
  };
}

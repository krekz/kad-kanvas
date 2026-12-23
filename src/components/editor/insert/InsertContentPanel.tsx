import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { INSERT_TABS, type InsertTab } from "@/lib/editor/editor-canvas-schema";
import { ToolsGrid } from "./ToolsGrid";
import { ImagesPanel } from "./ImagesPanel";
import { BackgroundsPanel } from "./BackgroundsPanel";
import { TemplatesPanel } from "./TemplatesPanel";

const INSERT_TAB_LABELS: Record<InsertTab, string> = {
  [INSERT_TABS.tools]: "Tools",
  [INSERT_TABS.images]: "Images",
  [INSERT_TABS.backgrounds]: "Backgrounds",
  [INSERT_TABS.templates]: "Templates",
};

export function InsertContentPanel({
  activeTab,
  onClose,
}: {
  activeTab: InsertTab;
  onClose: () => void;
}) {
  return (
    <section
      aria-label="Insert panel"
      className="flex h-full w-full min-w-0 flex-1 flex-col overflow-y-auto p-2"
    >
      <div className="flex items-center justify-between border-sidebar-border border-b px-4 py-3">
        <h3 className="text-[10px] text-muted-foreground uppercase tracking-[0.16em]">
          {INSERT_TAB_LABELS[activeTab]}
        </h3>
        <Button
          aria-label="Close panel"
          onClick={onClose}
          size="icon-sm"
          variant="ghost"
        >
          <X size={14} />
        </Button>
      </div>
      {activeTab === INSERT_TABS.tools && <ToolsGrid onClose={onClose} />}
      {activeTab === INSERT_TABS.images && <ImagesPanel />}
      {activeTab === INSERT_TABS.backgrounds && <BackgroundsPanel />}
      {activeTab === INSERT_TABS.templates && <TemplatesPanel />}
    </section>
  );
}

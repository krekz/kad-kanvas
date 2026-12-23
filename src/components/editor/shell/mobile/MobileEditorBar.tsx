import {
  Image as ImageIcon,
  Images,
  Layers,
  LayoutTemplate,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import { MobileToolButton } from "@/components/editor/shell/mobile/MobileToolButton";
import { type InsertTab } from "@/lib/editor/editor-canvas-schema";
import type { EditorMobilePanel } from "@/types/editor/panels";

export function MobileEditorBar({
  activePanel,
  activeTab,
  disabled = false,
  onInsert,
  onToggle,
}: {
  activePanel: EditorMobilePanel | null;
  activeTab?: InsertTab | undefined;
  disabled?: boolean | undefined;
  onInsert: (tab: InsertTab) => void;
  onToggle: (panel: Exclude<EditorMobilePanel, "insert">) => void;
}) {
  const tools: {
    active: boolean;
    allowReadOnly?: boolean;
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
  }[] = [
    {
      active: activePanel === "insert" && activeTab === "tools",
      icon: <Plus aria-hidden="true" size={18} />,
      label: "Add",
      onClick: () => onInsert("tools"),
    },
    {
      active: activePanel === "insert" && activeTab === "images",
      icon: <Images aria-hidden="true" size={18} />,
      label: "Images",
      allowReadOnly: true,
      onClick: () => onInsert("images"),
    },
    {
      active: activePanel === "insert" && activeTab === "backgrounds",
      icon: <ImageIcon aria-hidden="true" size={18} />,
      label: "Backdrops",
      allowReadOnly: true,
      onClick: () => onInsert("backgrounds"),
    },
    {
      active: activePanel === "insert" && activeTab === "templates",
      icon: <LayoutTemplate aria-hidden="true" size={18} />,
      label: "Templates",
      onClick: () => onInsert("templates"),
    },
    {
      active: activePanel === "layers",
      icon: <Layers aria-hidden="true" size={18} />,
      label: "Layers",
      onClick: () => onToggle("layers"),
    },
    {
      active: activePanel === "properties",
      icon: <SlidersHorizontal aria-hidden="true" size={18} />,
      label: "Inspect",
      onClick: () => onToggle("properties"),
    },
  ];

  return (
    <nav
      aria-label="Editor tools"
      className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-border bg-card/95 font-sans shadow-lg backdrop-blur-sm xl:hidden"
    >
      <div className="mx-auto flex min-h-14 w-full max-w-lg items-stretch gap-1 overflow-x-auto rounded-2xl px-2 py-1 pb-[calc(env(safe-area-inset-bottom)+0.25rem)]">
        {tools.map((tool) => (
          <MobileToolButton
            active={tool.active}
            disabled={disabled && !tool.allowReadOnly}
            icon={tool.icon}
            key={tool.label}
            label={tool.label}
            onClick={tool.onClick}
          />
        ))}
      </div>
    </nav>
  );
}

import { useNavigate } from "@tanstack/react-router";
import {
  Image as ImageIcon,
  Images,
  Layers,
  LayoutTemplate,
  Shapes,
} from "lucide-react";
import { startTransition } from "react";
import { cn } from "@/lib/utils";
import type { InsertTab } from "@/lib/editor/editor-canvas-schema";
import { INSERT_TABS } from "@/lib/editor/editor-canvas-schema";
import type { EditorMobilePanel } from "@/types/editor/panels";

const RAIL_TABS: { tab: InsertTab; icon: typeof Shapes; label: string }[] = [
  { tab: INSERT_TABS.tools, icon: Shapes, label: "Tools" },
  { tab: INSERT_TABS.images, icon: Images, label: "Images" },
  { tab: INSERT_TABS.backgrounds, icon: ImageIcon, label: "Backdrops" },
  { tab: INSERT_TABS.templates, icon: LayoutTemplate, label: "Templates" },
];

export function EditorRail({
  insertTab,
  mobilePanel,
  onInsertChange,
  onToggleLayers,
}: {
  insertTab?: InsertTab | undefined;
  mobilePanel?: Exclude<EditorMobilePanel, "properties"> | null | undefined;
  onInsertChange?: ((tab: InsertTab | undefined) => void) | undefined;
  onToggleLayers?: () => void;
}) {
  const navigate = useNavigate();
  const selectTab = (tab: InsertTab) => {
    const next = insertTab === tab ? undefined : tab;
    if (onInsertChange) {
      onInsertChange(next);
      return;
    }
    startTransition(() =>
      navigate({ search: next ? { tab: next } : {}, to: "." }),
    );
  };
  const layersActive =
    mobilePanel === "layers" ||
    (insertTab === undefined && mobilePanel !== "insert");

  return (
    <nav
      aria-label="Editor panels"
      className="flex shrink-0 flex-col items-center gap-1.5 rounded-full border border-border bg-card p-1.5 shadow-md"
    >
      {RAIL_TABS.map(({ tab, icon: Icon, label }) => {
        const active = insertTab === tab;
        return (
          <button
            title={label}
            aria-label={label}
            aria-pressed={active}
            className={cn(
              "flex size-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full font-semibold text-[8px] uppercase tracking-[0.06em]  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
            key={tab}
            onClick={() => selectTab(tab)}
            type="button"
          >
            <Icon size={18} aria-hidden="true" />
          </button>
        );
      })}
      <span aria-hidden="true" className="mx-2 h-px w-6 bg-border" />
      <button
        title="Layers"
        aria-label="Layers"
        aria-pressed={layersActive}
        className={cn(
          "flex size-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full font-semibold text-[8px] uppercase tracking-[0.06em]  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          layersActive
            ? "bg-primary text-primary-foreground shadow-sm"
            : "text-muted-foreground hover:bg-accent hover:text-foreground",
        )}
        onClick={onToggleLayers}
        type="button"
      >
        <Layers size={18} aria-hidden="true" />
      </button>
    </nav>
  );
}

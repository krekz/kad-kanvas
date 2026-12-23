import type { InsertTab } from "@/lib/editor/editor-canvas-schema";
import type { EditorMobilePanel } from "@/types/editor/panels";

export type SidebarProps = {
  insertTab?: InsertTab | undefined;
  mobilePanel?: Exclude<EditorMobilePanel, "properties"> | null | undefined;
  onMobileClose?: (() => void) | undefined;
  onInsertChange?: ((tab: InsertTab | undefined) => void) | undefined;
};

import { InsertContentPanel } from "@/components/editor/insert/InsertContentPanel";
import type { SidebarProps } from "@/types/editor/shell/sidebar-props";

export function SidebarInsertContent({
  insertTab,
  onClose,
}: Pick<SidebarProps, "insertTab"> & {
  onClose: () => void;
}) {
  if (!insertTab) return null;
  return <InsertContentPanel activeTab={insertTab} onClose={onClose} />;
}

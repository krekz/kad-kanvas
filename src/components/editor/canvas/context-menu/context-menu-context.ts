import { createContext, useContext } from "react";
import type { contextMenuSelection } from "@/lib/editor/canvas/context-menu/menu-selection";

export type ContextMenuSelection = ReturnType<typeof contextMenuSelection>;

export interface ContextMenuContextValue {
  act: (action: () => void) => void;
  targetId: string;
  selection: ContextMenuSelection;
}

export const ContextMenuContext = createContext<ContextMenuContextValue | null>(
  null,
);

export function useContextMenu(): ContextMenuContextValue {
  const value = useContext(ContextMenuContext);
  if (!value) {
    throw new Error("useContextMenu must be used within ContextMenuPanel");
  }
  return value;
}

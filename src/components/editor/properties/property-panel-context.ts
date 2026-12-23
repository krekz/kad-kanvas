import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { MultiSelection } from "@/types/editor/properties/multi-selection";
import type { ObjectProps, SerializedObject } from "@/lib/canvas/canvas.zod";

export interface PropertyPanelContextValue {
  elements: boolean;
  fontOptions?: readonly string[] | undefined;
  generalControls?: ReactNode;
  navbarControls?: ReactNode;
  groupLeaf?: SerializedObject | undefined;
  groupLeafHeight: number;
  groupLeaves: SerializedObject[];
  groupLockedContents: number;
  groupSelection: MultiSelection | null;
  isGroupSelection: boolean;
  isMulti: boolean;
  multiSelection: MultiSelection;
  onShadowUpdate: (updates: Partial<ObjectProps>) => void;
  onUpdateFor: (id: string | null, updates: Partial<ObjectProps>) => void;
  selectedObj?: SerializedObject | undefined;
  shadowCaption?: string | undefined;
  shadowIsGroup: boolean;
  shadowShow: boolean;
  shadowValue?: ObjectProps["shadow"] | undefined;
  sizeCapHeight: number;
  singleCommit: () => void;
  toggleLock: (ids: string[]) => void;
}

export const PropertyPanelContext =
  createContext<PropertyPanelContextValue | null>(null);

export function usePropertyPanel(): PropertyPanelContextValue {
  const value = useContext(PropertyPanelContext);
  if (!value) {
    throw new Error("usePropertyPanel must be used within PropertyPanel");
  }
  return value;
}

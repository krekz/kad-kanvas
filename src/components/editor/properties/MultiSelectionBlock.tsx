import type { MultiSelection } from "@/types/editor/properties/multi-selection";
import MultiSelectionProperties from "./multi/MultiSelectionProperties";

export function MultiSelectionBlock({
  elements,
  fontOptions,
  lockedContents,
  mode,
  selection,
}: {
  elements: boolean;
  fontOptions?: readonly string[] | undefined;
  lockedContents?: number;
  mode?: "group" | "multi";
  selection: MultiSelection;
}) {
  const props = {
    elements,
    ...(fontOptions === undefined ? {} : { fontOptions }),
    ...(lockedContents === undefined ? {} : { lockedContents }),
    ...(mode === undefined ? {} : { mode }),
    selection,
  };
  return <MultiSelectionProperties {...props} />;
}

import type { MultiEditSelection } from "@/lib/editor/multi-edit";
import MultiAppearanceSection from "./MultiAppearanceSection";
import MultiArrangeSection from "./MultiArrangeSection";
import MultiTypographySection from "./MultiTypographySection";

export default function MultiSelectionProperties({
  elements = false,
  fontOptions,
  lockedContents = 0,
  mode = "multi",
  selection,
}: {
  elements?: boolean;
  fontOptions?: readonly string[] | undefined;
  lockedContents?: number;
  mode?: "group" | "multi";
  selection: MultiEditSelection;
}) {
  const groupMode = mode === "group";
  const count = groupMode ? selection.leaves.length : selection.units.length;
  const locked = groupMode ? lockedContents : selection.lockedCount;
  return (
    <>
      <p className="text-muted-foreground text-xs">
        {count} editable{groupMode ? " contents" : ""}
        {locked > 0 ? ` · ${locked} locked` : ""}
      </p>
      {!groupMode && selection.units.length >= 2 && <MultiArrangeSection />}
      <MultiAppearanceSection
        elements={elements}
        leafOnly={groupMode}
        selection={selection}
      />
      {selection.capabilities.typography && (
        <MultiTypographySection
          fontOptions={fontOptions}
          selection={selection}
        />
      )}
    </>
  );
}

import type { MultiEditSelection } from "@/lib/editor/multi-edit";
import { useBatchedCommit } from "../../../../hooks/editor/properties/use-batched-commit";
import PropertySection from "../fields/PropertySection";
import MultiFillControls from "./MultiFillControls";
import MultiOpacityShadowControls from "./MultiOpacityShadowControls";
import MultiRadiusControl from "./MultiRadiusControl";
import MultiStrokeControls from "./MultiStrokeControls";

export default function MultiAppearanceSection({
  elements,
  leafOnly = false,
  selection,
}: {
  elements: boolean;
  leafOnly?: boolean;
  selection: MultiEditSelection;
}) {
  const batch = useBatchedCommit(
    selection.units.map((unit) => unit.id).join("|"),
  );
  const { capabilities, leaves } = selection;
  const fillEnabled =
    capabilities.fill &&
    (elements || leaves.every((leaf) => leaf.props.type !== "element"));
  const hasLeafStyle =
    fillEnabled || capabilities.stroke || capabilities.radius;
  if (leafOnly && !hasLeafStyle) return null;
  return (
    <PropertySection title="Appearance">
      {fillEnabled && <MultiFillControls batch={batch} leaves={leaves} />}
      {capabilities.stroke && (
        <MultiStrokeControls batch={batch} leaves={leaves} />
      )}
      {capabilities.radius && (
        <MultiRadiusControl batch={batch} leaves={leaves} />
      )}
      {!leafOnly && (
        <MultiOpacityShadowControls batch={batch} units={selection.units} />
      )}
    </PropertySection>
  );
}

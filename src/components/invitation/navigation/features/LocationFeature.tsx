import { LocationEdit } from "../location/LocationEdit";
import { LocationView } from "../location/LocationView";
import { NAVBAR_MODES } from "@/lib/invitation/navigation/navbar-mode";
import { useNavbarContext } from "../navbar-context";
import { useUpdateCardFeatures } from "@/hooks/card-session/use-update-card-features";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";

export function LocationFeature() {
  const { card, cardId, mode } = useNavbarContext();
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const updateFeatures = useUpdateCardFeatures(cardId);
  const view = mode === NAVBAR_MODES.view || readOnly;
  return view ? (
    <LocationView
      locationAddress={card.locationAddress}
      mapsLink={card.mapsLink}
    />
  ) : (
    <LocationEdit
      locationAddress={card.locationAddress}
      mapsLink={card.mapsLink}
      onUpdateFeatures={(updates) => void updateFeatures(updates)}
    />
  );
}

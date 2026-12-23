import { MusicEdit } from "../music/MusicEdit";
import { MusicView } from "../music/MusicView";
import { NAVBAR_MODES } from "@/lib/invitation/navigation/navbar-mode";
import { useNavbarContext } from "../navbar-context";
import { useUpdateCardFeatures } from "@/hooks/card-session/use-update-card-features";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";

export function MusicFeature() {
  const { card, cardId, mode, isPublicInvitation } = useNavbarContext();
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const updateFeatures = useUpdateCardFeatures(cardId);
  const view = mode === NAVBAR_MODES.view || readOnly;
  return view ? (
    <MusicView
      isPublicInvitation={isPublicInvitation}
      musicUrl={card.musicUrl}
    />
  ) : (
    <MusicEdit
      musicUrl={card.musicUrl}
      onUpdateFeature={(field, value) =>
        void updateFeatures({ [field]: value })
      }
    />
  );
}

import { ContactEdit } from "../contact/ContactEdit";
import { ContactView } from "../contact/ContactView";
import { NAVBAR_MODES } from "@/lib/invitation/navigation/navbar-mode";
import { useNavbarContext } from "../navbar-context";
import { useUpdateCardFeatures } from "@/hooks/card-session/use-update-card-features";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";

export function ContactFeature() {
  const { card, cardId, mode } = useNavbarContext();
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const updateFeatures = useUpdateCardFeatures(cardId);
  const view = mode === NAVBAR_MODES.view || readOnly;
  return view ? (
    <ContactView contacts={card.contacts} />
  ) : (
    <ContactEdit
      contacts={card.contacts}
      onUpdateContacts={(next) => void updateFeatures({ contacts: next })}
    />
  );
}

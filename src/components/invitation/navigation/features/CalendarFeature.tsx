import { CalendarDrawerContent } from "../calendar/CalendarDrawerContent";
import { DateEdit } from "../calendar/DateEdit";
import { NAVBAR_MODES } from "@/lib/invitation/navigation/navbar-mode";
import { useNavbarContext } from "../navbar-context";
import { useUpdateCardFeatures } from "@/hooks/card-session/use-update-card-features";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";

export function CalendarFeature() {
  const { card, cardId, mode } = useNavbarContext();
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const updateFeatures = useUpdateCardFeatures(cardId);
  const editable = mode !== NAVBAR_MODES.view && !readOnly;

  return (
    <div className="grid gap-1">
      {editable && (
        <DateEdit
          eventDate={card.eventDate}
          onUpdate={(updates) => void updateFeatures(updates)}
        />
      )}
      <CalendarDrawerContent eventDate={card.eventDate} />
    </div>
  );
}

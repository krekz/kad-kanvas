import { EditorCanvas } from "@/components/editor/canvas/EditorCanvas";
import { CardNavbarContent } from "@/components/invitation/navigation/CardNavbarContent";
import { navbarCardOf } from "@/types/invitation/navigation";

import type { CardEditorDetail } from "@/lib/api/queries";
import { useCanvasCenterVar } from "@/hooks/editor/use-canvas-center";
import { useState } from "react";

export function CardEditorCanvas({ card }: { card: CardEditorDetail }) {
  useCanvasCenterVar();
  const [fallbackEventDate] = useState(() => new Date().toISOString());
  return (
    <EditorCanvas
      key={card.id}
      eventDate={card.eventDate ?? fallbackEventDate}
      navbar={
        <CardNavbarContent
          card={navbarCardOf(card)}
          cardId={card.id}
          mode="edit"
        />
      }
    />
  );
}

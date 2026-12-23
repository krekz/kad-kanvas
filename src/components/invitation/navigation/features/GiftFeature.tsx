import { useState } from "react";
import { GiftQrEdit } from "../gift-qr/GiftQrEdit";
import { GiftQrView } from "../gift-qr/GiftQrView";
import { NAVBAR_MODES } from "@/lib/invitation/navigation/navbar-mode";
import { useNavbarContext } from "../navbar-context";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";

export function GiftFeature() {
  const { card, cardId, mode } = useNavbarContext();
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const [giftQr, setGiftQr] = useState(card.duitNowQrImage ?? null);
  const [giftQrFor, setGiftQrFor] = useState(card.duitNowQrImage ?? null);
  if (giftQrFor !== (card.duitNowQrImage ?? null)) {
    setGiftQrFor(card.duitNowQrImage ?? null);
    setGiftQr(card.duitNowQrImage ?? null);
  }
  const view = mode === NAVBAR_MODES.view || readOnly;
  if (view) return <GiftQrView duitNowQrImage={giftQr} />;
  if (!cardId) return null;
  return (
    <GiftQrEdit cardId={cardId} duitNowQrImage={giftQr} onUpdated={setGiftQr} />
  );
}

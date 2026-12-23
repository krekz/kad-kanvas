import { useState } from "react";
import { type NavbarMode } from "@/lib/invitation/navigation/navbar-mode";
import type { CardNavbarCard } from "@/types/invitation/navigation";
import { NAVBAR_FEATURES, type NavbarFeature } from "@/lib/types";
import { CardNavbarBar } from "./CardNavbarBar";
import { CardNavbarDrawer } from "./CardNavbarDrawer";
import { NavbarContext } from "./navbar-context";

export function CardNavbarContent({
  mode,
  card,
  cardId,
  isPublicInvitation = false,
}: {
  mode: NavbarMode;
  card: CardNavbarCard;
  cardId?: string | undefined;
  isPublicInvitation?: boolean | undefined;
}) {
  const [openFeature, setOpenFeature] = useState<NavbarFeature | null>(null);
  const musicEnabled = card.navbarButtons.includes(NAVBAR_FEATURES.music);

  return (
    <NavbarContext.Provider value={{ card, cardId, mode, isPublicInvitation }}>
      <CardNavbarBar
        features={card.navbarButtons}
        mode={mode}
        onOpen={setOpenFeature}
      />
      <CardNavbarDrawer
        musicEnabled={musicEnabled}
        musicUrl={card.musicUrl}
        onClose={() => setOpenFeature(null)}
        onOpenChange={(open) => !open && setOpenFeature(null)}
        openFeature={openFeature}
      />
    </NavbarContext.Provider>
  );
}

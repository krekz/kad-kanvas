import type { ContactEntry, NavbarFeature, RsvpConfig } from "@/lib/types";

export type CardNavbarCard = {
  contacts: ContactEntry[];
  duitNowQrImage: string | null;
  eventDate: string | null;
  locationAddress: string | null;
  mapsLink: string | null;
  musicUrl: string | null;
  navbarButtons: NavbarFeature[];
  rsvpConfig: RsvpConfig | null;
};

export function navbarCardOf(card: {
  contacts: ContactEntry[];
  duitNowQrImage: string | null;
  eventDate: string | null;
  locationAddress: string | null;
  mapsLink: string | null;
  musicUrl: string | null;
  navbarButtons: NavbarFeature[];
  rsvpConfig: RsvpConfig | null;
}): CardNavbarCard {
  return {
    contacts: card.contacts,
    duitNowQrImage: card.duitNowQrImage,
    eventDate: card.eventDate,
    locationAddress: card.locationAddress,
    mapsLink: card.mapsLink,
    musicUrl: card.musicUrl,
    navbarButtons: card.navbarButtons,
    rsvpConfig: card.rsvpConfig,
  };
}

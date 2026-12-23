import {
  Calendar,
  Contact,
  MapPin,
  Music,
  PartyPopper,
  QrCode,
  type LucideIcon,
} from "lucide-react";
import type { NavbarFeature } from "@/lib/types";

export const NAVBAR_FEATURE_PRESENTATION: Record<
  NavbarFeature,
  { icon: LucideIcon; label: string }
> = {
  calendar: { icon: Calendar, label: "Date" },
  contact: { icon: Contact, label: "Contact" },
  giftQr: { icon: QrCode, label: "Gift" },
  location: { icon: MapPin, label: "Location" },
  music: { icon: Music, label: "Music" },
  rsvp: { icon: PartyPopper, label: "RSVP" },
};

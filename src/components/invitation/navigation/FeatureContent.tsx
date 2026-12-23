import { FeatureShell } from "./FeatureShell";
import { CalendarFeature } from "./features/CalendarFeature";
import { ContactFeature } from "./features/ContactFeature";
import { GiftFeature } from "./features/GiftFeature";
import { LocationFeature } from "./features/LocationFeature";
import { MusicFeature } from "./features/MusicFeature";
import { RsvpFeature } from "./features/RsvpFeature";
import { NAVBAR_FEATURES, type NavbarFeature } from "@/lib/types";

export function FeatureContent({ feature }: { feature: NavbarFeature }) {
  let body: React.ReactNode = null;
  switch (feature) {
    case NAVBAR_FEATURES.calendar:
      body = <CalendarFeature />;
      break;
    case NAVBAR_FEATURES.contact:
      body = <ContactFeature />;
      break;
    case NAVBAR_FEATURES.location:
      body = <LocationFeature />;
      break;
    case NAVBAR_FEATURES.rsvp:
      body = <RsvpFeature />;
      break;
    case NAVBAR_FEATURES.giftQr:
      body = <GiftFeature />;
      break;
    case NAVBAR_FEATURES.music:
      body = <MusicFeature />;
      break;
  }
  return <FeatureShell feature={feature}>{body}</FeatureShell>;
}

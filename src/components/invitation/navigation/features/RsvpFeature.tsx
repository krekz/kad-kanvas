import { Link } from "@tanstack/react-router";
import { RsvpForm } from "../rsvp/RsvpForm";
import { NAVBAR_MODES } from "@/lib/invitation/navigation/navbar-mode";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";
import { useNavbarContext } from "../navbar-context";

export function RsvpFeature() {
  const { card, cardId, mode } = useNavbarContext();
  const { textColor } = useNavbarStyleStore();
  if (mode === NAVBAR_MODES.view) {
    return <RsvpForm cardId={cardId} rsvpConfig={card.rsvpConfig} />;
  }
  if (!cardId) return null;
  return (
    <div className="grid gap-3" style={{ color: textColor }}>
      <div className="flex items-center gap-1">
        <div
          className="size-2 rounded-full"
          style={{ backgroundColor: "#22c55e" }}
        />
        <p className="text-sm">RSVP is enabled</p>
      </div>
      <p className="text-xs">
        Guests can submit their attendance through the public card link.
      </p>
      <Link
        className="inline-flex h-9 items-center justify-center rounded-full border border-border bg-background px-4 text-sm font-medium shadow-xs hover:bg-accent"
        params={{ id: cardId }}
        target="_blank"
        to="/card/$id/rsvp"
        type="button"
      >
        View respondents
      </Link>
    </div>
  );
}

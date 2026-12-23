import { useNavbarStyleStore } from "@/stores/navbar-style-store";

export function RsvpFormSubmitted({ onEdit }: { onEdit: () => void }) {
  const { textColor } = useNavbarStyleStore();
  return (
    <div className="grid gap-1" style={{ color: textColor }}>
      <p className="text-sm">Thank you for your RSVP!</p>
      <button className="text-xs underline" onClick={onEdit} type="button">
        Edit my response
      </button>
    </div>
  );
}

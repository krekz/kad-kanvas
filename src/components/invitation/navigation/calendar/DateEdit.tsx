import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";

export function DateEdit({
  eventDate,
  onUpdate,
}: {
  eventDate?: string | null | undefined;
  onUpdate: (updates: Record<string, unknown>) => void;
}) {
  const { textColor } = useNavbarStyleStore();
  const [draft, setDraft] = useState(eventDate ? eventDate.slice(0, 16) : "");
  const dirty = draft !== (eventDate ? eventDate.slice(0, 16) : "");

  return (
    <div className="grid gap-1">
      <Field>
        <FieldLabel className="text-xs" htmlFor="navbar-event-date">
          Event date &amp; time
        </FieldLabel>
        <Input
          id="navbar-event-date"
          onChange={(e) => setDraft(e.target.value)}
          type="datetime-local"
          value={draft}
        />
      </Field>
      <div className="flex gap-1">
        <Button
          disabled={!dirty}
          onClick={() => onUpdate({ eventDate: draft || null })}
          size="sm"
          type="button"
        >
          Save date
        </Button>
        <Button
          disabled={!draft}
          onClick={() => onUpdate({ eventDate: null })}
          size="sm"
          type="button"
          variant="outline"
        >
          Clear date
        </Button>
      </div>
      <p className="text-xs" style={{ color: textColor }}>
        Saved to the draft. Publish to update the live card.
      </p>
    </div>
  );
}

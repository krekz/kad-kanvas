import { Phone } from "lucide-react";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { telHref, whatsAppHref } from "@/lib/types";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";
import type { ContactEntry } from "@/lib/types";

export function ContactView({ contacts }: { contacts: ContactEntry[] }) {
  const { textColor } = useNavbarStyleStore();
  if (contacts.length === 0) {
    return (
      <p className="text-sm" style={{ color: textColor }}>
        No contact added yet.
      </p>
    );
  }
  return (
    <div className="grid gap-3">
      {contacts.map((contact) => (
        <div
          className="flex items-center justify-between gap-3"
          key={`${contact.name}-${contact.phone}`}
        >
          <p
            className="min-w-0 break-words text-sm"
            style={{ color: textColor }}
          >
            {contact.name}
          </p>
          <div className="flex shrink-0 items-center">
            <a
              aria-label={`WhatsApp ${contact.name}`}
              className="inline-flex size-10 items-center justify-center"
              href={whatsAppHref(contact.phone)}
              rel="noreferrer"
              style={{ color: textColor }}
              target="_blank"
            >
              <WhatsAppIcon className="size-4" />
            </a>
            <a
              aria-label={`Call ${contact.name}`}
              className="inline-flex size-10 items-center justify-center"
              href={telHref(contact.phone)}
              style={{ color: textColor }}
            >
              <Phone className="size-4" />
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}

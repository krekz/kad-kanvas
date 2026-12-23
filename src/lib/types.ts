import { z } from "zod";

export const NAVBAR_FEATURES = {
  calendar: "calendar",
  contact: "contact",
  giftQr: "giftQr",
  location: "location",
  music: "music",
  rsvp: "rsvp",
} as const;
export type NavbarFeature =
  (typeof NAVBAR_FEATURES)[keyof typeof NAVBAR_FEATURES];

export const NAVBAR_FEATURE_META: ReadonlyArray<{
  key: NavbarFeature;
  toggleable: boolean;
}> = [
  { key: NAVBAR_FEATURES.calendar, toggleable: false },
  { key: NAVBAR_FEATURES.location, toggleable: true },
  { key: NAVBAR_FEATURES.contact, toggleable: true },
  { key: NAVBAR_FEATURES.rsvp, toggleable: true },
  { key: NAVBAR_FEATURES.giftQr, toggleable: true },
  { key: NAVBAR_FEATURES.music, toggleable: true },
];

export const navbarConfigSchema = z.object({
  contact: z.boolean().optional(),
  giftQr: z.boolean().optional(),
  location: z.boolean().optional(),
  music: z.boolean().optional(),
  rsvp: z.boolean().optional(),
});
export type NavbarConfig = z.infer<typeof navbarConfigSchema>;

export function isNavbarConfigKey(key: string): key is keyof NavbarConfig {
  return Object.hasOwn(navbarConfigSchema.shape, key);
}

export interface RsvpConfig {
  message?: string | undefined;
}

export function resolvedNavbarButtons(
  config: NavbarConfig | null | undefined,
): NavbarFeature[] {
  const buttons: NavbarFeature[] = [NAVBAR_FEATURES.calendar];
  const keys: (keyof NavbarConfig)[] = [
    "location",
    "contact",
    "rsvp",
    "giftQr",
    "music",
  ];
  for (const key of keys) {
    if (!config || config[key] !== false) buttons.push(key);
  }
  return buttons;
}

export const CONTACT_LIST_MAX = 3;

export const contactNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(40, "Name too long")
  .regex(/^[A-Za-z\s&'-]+$/, "Name can only contain letters");

const MY_CONTACT_PHONE_RE = /^(?:01[15]\d{8}|019\d{7,8}|01[0234678]\d{7})$/;

export const contactPhoneSchema = z
  .string()
  .trim()
  .regex(MY_CONTACT_PHONE_RE, "Phone must be a valid number");

const contactEntrySchema = z.object({
  name: contactNameSchema,
  phone: contactPhoneSchema,
});
export type ContactEntry = z.infer<typeof contactEntrySchema>;

export const contactListSchema = z
  .array(contactEntrySchema)
  .max(CONTACT_LIST_MAX, "Too many contacts");

export function extractYouTubeId(
  url: string | null | undefined,
): string | null {
  if (!url) return null;
  return (
    url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/)?.[1] ?? null
  );
}

const YOUTUBE_RE =
  /^https?:\/\/(?:www\.)?(?:youtu\.be\/|youtube\.com\/watch\?)[\w=&?#%-]+$/;
export const musicUrlSchema = z
  .string()
  .max(2048)
  .refine((u) => YOUTUBE_RE.test(u) && extractYouTubeId(u) !== null, {
    message: "Enter a playable YouTube link",
  });

const GOOGLE_MAPS_RE =
  /^https?:\/\/(?:maps\.app\.goo\.gl\/|www\.google\.com\/maps\/place\/)/;
export const mapsLinkSchema = z
  .string()
  .refine((u) => u === "" || GOOGLE_MAPS_RE.test(u), {
    message: "Please enter a valid Google Maps link",
  });

const MAX_LOCATION_ADDRESS_LENGTH = 2000;
export const locationAddressSchema = z
  .string()
  .max(MAX_LOCATION_ADDRESS_LENGTH, {
    message: `locationAddress must be at most ${MAX_LOCATION_ADDRESS_LENGTH} characters`,
  });

export function formatSlug(raw: string): string | null {
  const normalized = raw.trim().toLowerCase().replace(/\s+/g, "-");
  const collapsed = normalized.replace(/-+/g, "-").replace(/^-|-$/g, "");
  return collapsed === "" ? null : collapsed;
}

const MAX_SLUG_WORDS = 3;
const MAX_SLUG_LEN = 8;
const slugWord = z
  .string()
  .regex(/^[a-z]+$/, "Slug words must be alphabetic only")
  .max(
    MAX_SLUG_LEN,
    `Each slug word must be at most ${MAX_SLUG_LEN} characters`,
  );
export const slugSchema = z
  .string()
  .max(80)
  .transform((v) => formatSlug(v))
  .nullable()
  .refine((v) => {
    if (v == null) return true;
    const w = v.split("-");
    return (
      w.length <= MAX_SLUG_WORDS &&
      w.every((x) => slugWord.safeParse(x).success)
    );
  }, `Slug must be at most ${MAX_SLUG_WORDS} words, each max ${MAX_SLUG_LEN} alphabetic chars`);

export const APP_TIMEZONE = "Asia/Kuala_Lumpur";

export const RSVP_SUBMIT_FAILED =
  "We couldn't save your RSVP. Please try again.";

export const rsvpResponseSchema = z
  .object({
    attending: z.boolean(),
    guestName: z
      .string()
      .min(1, "Name is required")
      .max(20, "Name too long")
      .regex(/^[A-Za-z\s'-]+$/, "Name can only contain letters"),
    message: z.string().max(500).optional(),
    pax: z.number().int().min(0).max(10, "Maximum 10 pax only"),
    phone: z
      .string()
      .trim()
      .regex(/^(?:01\d{8,10})?$/, "Phone must be a valid number")
      .optional(),
  })
  .refine((d) => !d.attending || d.pax >= 1, {
    message: "At least 1 guest required when attending",
    path: ["pax"],
  });

export type RsvpListItem = {
  id: string;
  cardId: string;
  guestName: string;
  phone: string | null;
  attending: boolean;
  pax: number;
  message: string | null;
  submittedAt: string;
};

function internationalDigits(phone: string): string {
  return phone.replace(/\D/g, "").replace(/^0/, "60");
}
export function whatsAppHref(phone: string): string {
  return `https://wa.me/${internationalDigits(phone)}`;
}
export function telHref(phone: string): string {
  return `tel:+${internationalDigits(phone)}`;
}

export function extractYouTubeStart(url: string): number | null {
  try {
    const parsed = new URL(url);
    for (const key of ["t", "start"]) {
      const raw = parsed.searchParams.get(key);
      if (raw !== null) {
        const seconds = parseStartTimeInput(raw)?.seconds ?? null;
        if (seconds !== null) return seconds;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function parseStartTimeInput(
  value: string,
): { seconds: number | null } | null {
  const text = value.trim();
  if (text === "") return { seconds: null };
  if (/^\d+$/.test(text)) {
    return { seconds: positiveSeconds(Number(text)) };
  }
  const clock = text.match(/^(?:(\d{1,3}):)?(\d{1,2}):(\d{2})$/);
  if (clock) {
    const groups: Array<string | undefined> = clock.slice(1);
    const total =
      Number(groups[0] ?? 0) * 3600 +
      Number(groups[1]) * 60 +
      Number(groups[2]);
    return { seconds: positiveSeconds(total) };
  }
  const parts = text.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (parts) {
    const groups: Array<string | undefined> = parts.slice(1);
    if (groups.some((part) => part !== undefined)) {
      const total =
        Number(groups[0] ?? 0) * 3600 +
        Number(groups[1] ?? 0) * 60 +
        Number(groups[2] ?? 0);
      return { seconds: positiveSeconds(total) };
    }
  }
  return null;
}

export function withYouTubeStartTime(
  url: string,
  seconds: number | null,
): string {
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete("start");
    if (seconds === null) {
      parsed.searchParams.delete("t");
    } else {
      parsed.searchParams.set("t", String(seconds));
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

function positiveSeconds(total: number): number | null {
  return total > 0 ? total : null;
}

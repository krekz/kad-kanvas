import type { CardEditorDetail } from "@/lib/api/queries";

export interface CardSettingsValues {
  title: string;
  slugText: string;
  slugTouched: boolean;
  eventDate: string;
  seoDescription: string;
  rsvpMessage: string;
}

export function initialCardSettingsValues(
  card: CardEditorDetail,
): CardSettingsValues {
  return {
    title: card.title,
    slugText: card.slug ?? "",
    slugTouched: false,
    eventDate: card.eventDate ?? "",
    seoDescription: card.seoDescription ?? "",
    rsvpMessage: card.rsvpConfig?.message ?? "",
  };
}

export function cardSettingsDirty(
  card: CardEditorDetail,
  values: CardSettingsValues,
): boolean {
  return (
    values.title.trim() !== card.title ||
    values.slugText.trim() !== (card.slug ?? "") ||
    values.eventDate !== (card.eventDate ?? "") ||
    values.seoDescription !== (card.seoDescription ?? "") ||
    values.rsvpMessage !== (card.rsvpConfig?.message ?? "")
  );
}

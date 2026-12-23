import { z } from "zod";

export const CARD_SECTIONS = {
  content: "content",
  front: "front",
} as const;

export type CardSection = (typeof CARD_SECTIONS)[keyof typeof CARD_SECTIONS];

export const INSERT_TABS = {
  backgrounds: "backgrounds",
  images: "images",
  templates: "templates",
  tools: "tools",
} as const;

export type InsertTab = (typeof INSERT_TABS)[keyof typeof INSERT_TABS];

const INSERT_TAB_VALUES: [InsertTab, ...InsertTab[]] = [
  INSERT_TABS.backgrounds,
  INSERT_TABS.images,
  INSERT_TABS.templates,
  INSERT_TABS.tools,
];

export const searchSchema = z.object({
  tab: z.enum(INSERT_TAB_VALUES).optional().catch(INSERT_TABS.tools),
});

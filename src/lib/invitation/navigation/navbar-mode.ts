export const NAVBAR_MODES = {
  edit: "edit",
  view: "view",
} as const;

export type NavbarMode = (typeof NAVBAR_MODES)[keyof typeof NAVBAR_MODES];

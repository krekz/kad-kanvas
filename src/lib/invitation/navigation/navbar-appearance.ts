import type { CSSProperties } from "react";
import type { NavbarPreset } from "@/lib/canvas/canvas.zod";

export const NAVBAR_RAIL = {
  pearl: "mx-3 mb-3 rounded-full bg-(--card-nav-bg)",
  hem: "border-t-4 border-current bg-(--card-nav-bg) shadow-[inset_0_1px_0_0_var(--card-nav-bg),inset_0_5px_0_0_color-mix(in_srgb,currentColor_55%,transparent)]",
} satisfies Record<NavbarPreset, string>;

export function navbarColors(background: string, textColor: string) {
  return {
    "--card-nav-bg": background,
    color: textColor,
  } satisfies CSSProperties & { "--card-nav-bg": string };
}

export function navbarItemClass(preset: NavbarPreset) {
  if (preset === "pearl") return "rounded-full";
  return "rounded-none border-current/15 not-last:border-r";
}

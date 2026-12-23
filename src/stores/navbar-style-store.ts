import { useEditorCanvasRuntimeStore } from "./editor-canvas-runtime-store";
import { create } from "zustand";
import type { NavbarStyle } from "../lib/canvas/canvas.zod";
import { DEFAULT_NAVBAR_STYLE } from "../lib/canvas/canvas.zod";

interface NavbarStyleStore extends NavbarStyle {
  loadNavbarStyle: (style: Partial<NavbarStyle> | undefined) => void;
  resetNavbarStyle: () => void;
  updateNavbarStyle: (partial: Partial<NavbarStyle>) => void;
}

export const useNavbarStyleStore = create<NavbarStyleStore>((set) => ({
  ...DEFAULT_NAVBAR_STYLE,
  loadNavbarStyle: (style) =>
    set({ ...DEFAULT_NAVBAR_STYLE, preset: undefined, ...style }),
  resetNavbarStyle: () => set({ ...DEFAULT_NAVBAR_STYLE, preset: undefined }),
  updateNavbarStyle: (partial) => {
    if (!useEditorCanvasRuntimeStore.getState().readOnly) set(partial);
  },
}));

export function navbarStyleSnapshot(): NavbarStyle {
  const s = useNavbarStyleStore.getState();
  return {
    background: s.background,
    ...(s.preset ? { preset: s.preset } : {}),
    primaryFont: s.primaryFont,
    secondaryFont: s.secondaryFont,
    textColor: s.textColor,
  };
}

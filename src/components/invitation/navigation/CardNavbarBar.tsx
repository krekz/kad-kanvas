import { useEffect, useState } from "react";
import {
  NAVBAR_RAIL,
  navbarColors,
} from "@/lib/invitation/navigation/navbar-appearance";
import {
  NAVBAR_MODES,
  type NavbarMode,
} from "@/lib/invitation/navigation/navbar-mode";
import { cn } from "@/lib/utils";
import type { NavbarFeature } from "@/lib/types";
import { CANVAS_WIDTH } from "@/lib/canvas/layout";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { NavbarFeatureButtons } from "./NavbarFeatureButtons";

export function CardNavbarBar({
  features,
  mode,
  onOpen,
}: {
  features: NavbarFeature[];
  mode: NavbarMode;
  onOpen: (feature: NavbarFeature) => void;
}) {
  const { background, preset, primaryFont, textColor } = useNavbarStyleStore();
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const [navRevealed, setNavRevealed] = useState(mode === NAVBAR_MODES.edit);
  useEffect(() => {
    if (mode !== NAVBAR_MODES.view) return;
    const onScroll = () => {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable > 0 && window.scrollY / scrollable >= 0.1) {
        setNavRevealed(true);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mode]);

  return (
    <nav
      aria-label="Card navigation"
      className="sticky bottom-0 z-30 flex justify-center pb-safe"
    >
      <div
        className={cn(
          "w-full transition duration-1000 ease-[cubic-bezier(0.32,0.72,0,1)]",
          mode === NAVBAR_MODES.view && !navRevealed
            ? "pointer-events-none translate-y-full opacity-0"
            : "translate-y-0 opacity-100",
        )}
        style={{
          ...navbarColors(background, textColor),
          fontFamily: primaryFont,
          maxWidth: CANVAS_WIDTH,
          width: `min(${CANVAS_WIDTH}px, 100%)`,
        }}
      >
        <div
          className={cn("flex items-stretch", NAVBAR_RAIL[preset ?? "pearl"])}
          data-navbar-preset={preset ?? "pearl"}
        >
          <NavbarFeatureButtons
            features={features}
            onOpen={onOpen}
            preset={preset ?? "pearl"}
            readOnly={readOnly}
          />
        </div>
      </div>
    </nav>
  );
}

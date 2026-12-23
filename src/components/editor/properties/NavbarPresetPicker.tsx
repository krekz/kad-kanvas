import { CalendarDays, Mail, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  NAVBAR_RAIL,
  navbarColors,
  navbarItemClass,
} from "@/lib/invitation/navigation/navbar-appearance";
import { cn } from "@/lib/utils";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";
import type { NavbarStyle } from "@/lib/canvas/canvas.zod";
import {
  NAVBAR_PRESET_IDS,
  NAVBAR_PRESETS,
  type NavbarPreset,
} from "@/lib/canvas/canvas.zod";

function applyNavbarAppearance(style: Partial<NavbarStyle>) {
  if (useEditorCanvasRuntimeStore.getState().readOnly) return;
  useEditorCanvasStore.getState().pushHistory();
  useNavbarStyleStore.getState().updateNavbarStyle(style);
}

export function NavbarPresetPicker() {
  const { background, textColor, preset = "pearl" } = useNavbarStyleStore();
  const palette = NAVBAR_PRESETS[preset];
  const customBackground = background.toLowerCase() !== palette.background;
  const customTextColor = textColor.toLowerCase() !== palette.textColor;

  function selectPreset(next: NavbarPreset) {
    if (next === preset) return;
    const nextPalette = NAVBAR_PRESETS[next];
    applyNavbarAppearance({
      preset: next,
      background: customBackground ? background : nextPalette.background,
      textColor: customTextColor ? textColor : nextPalette.textColor,
    });
  }

  return (
    <section aria-label="Navbar appearance" className="space-y-2">
      <h4 className="font-medium text-xs">Appearance</h4>
      <div className="grid gap-1">
        {NAVBAR_PRESET_IDS.map((id) => {
          const colors = NAVBAR_PRESETS[id];
          return (
            <button
              aria-pressed={preset === id}
              className="min-w-0 space-y-1.5 rounded-xl border bg-card p-1.5 text-xs shadow-xs focus-visible:outline-2 focus-visible:outline-ring aria-pressed:border-primary"
              key={id}
              onClick={() => selectPreset(id)}
              type="button"
            >
              <span
                aria-hidden
                className="block rounded-lg bg-muted px-2 pt-6 pb-3"
                style={navbarColors(colors.background, colors.textColor)}
              >
                <span
                  className={cn("flex min-h-7 items-stretch", NAVBAR_RAIL[id])}
                >
                  {[CalendarDays, Mail, MapPin].map((Icon, index) => (
                    <span
                      className={cn(
                        "grid flex-1 place-items-center px-2 py-1.5",
                        navbarItemClass(id),
                      )}
                      key={index}
                    >
                      <Icon size={10} />
                    </span>
                  ))}
                </span>
              </span>
              <span className="block leading-tight">{colors.label}</span>
            </button>
          );
        })}
      </div>
      <Button
        disabled={!customBackground && !customTextColor}
        onClick={() =>
          applyNavbarAppearance({
            background: palette.background,
            textColor: palette.textColor,
          })
        }
        size="sm"
        variant="outline"
      >
        Use style colors
      </Button>
    </section>
  );
}

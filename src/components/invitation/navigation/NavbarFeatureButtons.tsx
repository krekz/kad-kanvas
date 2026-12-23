import { NAVBAR_FEATURE_PRESENTATION } from "@/lib/editor/navbar-feature-meta";
import { navbarItemClass } from "@/lib/invitation/navigation/navbar-appearance";
import { cn } from "@/lib/utils";
import type { NavbarFeature } from "@/lib/types";
import type { NavbarPreset } from "@/lib/canvas/canvas.zod";

export function NavbarFeatureButtons({
  features,
  onOpen,
  readOnly,
  preset,
}: {
  features: NavbarFeature[];
  onOpen: (feature: NavbarFeature) => void;
  readOnly: boolean;
  preset: NavbarPreset;
}) {
  return (
    <>
      {features.map((feature) => {
        const meta = NAVBAR_FEATURE_PRESENTATION[feature];
        const Icon = meta.icon;
        return (
          <button
            className={cn(
              "flex w-full min-w-0 flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-2xl px-2 py-3 active:scale-[0.98] enabled:hover:bg-current/10 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
              navbarItemClass(preset),
            )}
            disabled={readOnly}
            key={feature}
            onClick={() => {
              if (!readOnly) onOpen(feature);
            }}
            type="button"
          >
            <Icon aria-hidden size={18} />
            <span className="text-[10px]">{meta.label}</span>
          </button>
        );
      })}
    </>
  );
}

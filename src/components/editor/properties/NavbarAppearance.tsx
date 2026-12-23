import { useId } from "react";
import { Input } from "@/components/ui/input";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";
import type { NavbarStyle } from "@/lib/canvas/canvas.zod";
import { FontSelect } from "./fields/FontSelect";
import Row from "./fields/Row";
import { NavbarPresetPicker } from "./NavbarPresetPicker";

export function NavbarAppearance({
  fontOptions,
}: {
  fontOptions?: readonly string[] | undefined;
} = {}) {
  const { background, textColor, primaryFont, secondaryFont } =
    useNavbarStyleStore();
  const baseId = useId();
  const primaryFontId = `${baseId}-primary-font`;
  const secondaryFontId = `${baseId}-secondary-font`;
  const update = (partial: Partial<NavbarStyle>) =>
    useNavbarStyleStore.getState().updateNavbarStyle(partial);
  return (
    <>
      <NavbarPresetPicker />
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        <div className="flex flex-col gap-1">
          <label
            className="text-[10px] text-muted-foreground uppercase tracking-wider"
            htmlFor={`${baseId}-background`}
          >
            Background
          </label>
          <Input
            className="h-11 w-full cursor-pointer rounded-lg border border-sidebar-border bg-card p-0.5 shadow-xs"
            id={`${baseId}-background`}
            onChange={(e) => update({ background: e.target.value })}
            type="color"
            value={background}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label
            className="text-[10px] text-muted-foreground uppercase tracking-wider"
            htmlFor={`${baseId}-textColor`}
          >
            Text Color
          </label>
          <Input
            className="h-11 w-full cursor-pointer rounded-lg border border-sidebar-border bg-card p-0.5 shadow-xs"
            id={`${baseId}-textColor`}
            onChange={(e) => update({ textColor: e.target.value })}
            type="color"
            value={textColor}
          />
        </div>
      </div>

      <Row htmlFor={primaryFontId} label="Primary">
        <FontSelect
          fontOptions={fontOptions}
          id={primaryFontId}
          onHover={(font) => update({ primaryFont: font })}
          onValueChange={(font) => update({ primaryFont: font })}
          value={primaryFont}
        />
      </Row>

      <Row htmlFor={secondaryFontId} label="Secondary">
        <FontSelect
          fontOptions={fontOptions}
          id={secondaryFontId}
          onHover={(font) => update({ secondaryFont: font })}
          onValueChange={(font) => update({ secondaryFont: font })}
          value={secondaryFont}
        />
      </Row>
    </>
  );
}

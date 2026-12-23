import { useEffect, useRef, useState } from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { containsArabic, isArabicFont } from "@/lib/canvas/fonts";
import {
  ARABIC_FONT_FAMILIES,
  SANS_FONT_FAMILIES,
  SCRIPT_FONT_FAMILIES,
  SERIF_FONT_FAMILIES,
} from "@/lib/canvas/fonts";
import { FontItem } from "./FontItem";

const fontGroups = [
  { label: "Serif", fonts: SERIF_FONT_FAMILIES },
  { label: "Script", fonts: SCRIPT_FONT_FAMILIES },
  { label: "Sans", fonts: SANS_FONT_FAMILIES },
  { label: "Jawi / Arabic", fonts: ARABIC_FONT_FAMILIES },
];

export function FontSelect({
  placeholder,
  id,
  text,
  fontOptions,
  value,
  onOpenChange,
  onHover,
  onHoverEnd,
  onValueChange,
}: {
  placeholder?: string | undefined;
  id?: string | undefined;
  text?: string | undefined;
  fontOptions?: readonly string[] | undefined;
  value?: string | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  onHover?: ((font: string) => void) | undefined;
  onHoverEnd?: (() => void) | undefined;
  onValueChange: (font: string) => void;
}) {
  const [displayValue, setDisplayValue] = useState(value);
  const isOpenRef = useRef(false);

  const restrictedFonts =
    fontOptions && (containsArabic(text) || isArabicFont(value))
      ? ARABIC_FONT_FAMILIES.slice(0, 2)
      : fontOptions;
  const unavailable =
    restrictedFonts !== undefined &&
    displayValue !== undefined &&
    !restrictedFonts.includes(displayValue);
  const selectValue = restrictedFonts
    ? unavailable
      ? ""
      : (displayValue ?? "")
    : displayValue;
  const selectValueProps =
    selectValue !== undefined ? { value: selectValue } : {};

  useEffect(() => {
    if (!isOpenRef.current) {
      setDisplayValue(value);
    }
  }, [value]);

  return (
    <Select
      onOpenChange={(open) => {
        isOpenRef.current = open;
        if (open) {
          setDisplayValue(value);
        }
        onOpenChange?.(open);
      }}
      onValueChange={(font) => {
        setDisplayValue(font);
        onValueChange(font);
      }}
      {...selectValueProps}
    >
      <SelectTrigger className="h-8 min-w-0 flex-1" id={id}>
        <SelectValue placeholder={unavailable ? displayValue : placeholder} />
      </SelectTrigger>
      <SelectContent align="start" onMouseLeave={onHoverEnd} position="popper">
        {restrictedFonts
          ? restrictedFonts.map((font) => (
              <FontItem font={font} key={font} onHover={onHover} />
            ))
          : fontGroups.map(({ label, fonts }) => (
              <SelectGroup key={label}>
                <SelectLabel>{label}</SelectLabel>
                {fonts.map((font) => (
                  <FontItem font={font} key={font} onHover={onHover} />
                ))}
              </SelectGroup>
            ))}
      </SelectContent>
    </Select>
  );
}

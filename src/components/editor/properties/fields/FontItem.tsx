import { useState } from "react";
import { SelectItem } from "@/components/ui/select";
import { isArabicFont } from "@/lib/canvas/fonts";

export function FontItem({
  font,
  onHover,
}: {
  font: string;
  onHover?: ((font: string) => void) | undefined;
}) {
  const [showPreview, setShowPreview] = useState(false);
  const arabic = isArabicFont(font);
  return (
    <SelectItem
      onFocus={() => setShowPreview(true)}
      onMouseEnter={() => {
        setShowPreview(true);
        onHover?.(font);
      }}
      style={showPreview && !arabic ? { fontFamily: font } : undefined}
      value={font}
    >
      {font}
      {arabic && (
        <span
          aria-hidden="true"
          className="ml-2"
          lang="ar"
          style={showPreview ? { fontFamily: font } : undefined}
        >
          دعوة
        </span>
      )}
    </SelectItem>
  );
}

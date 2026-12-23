import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({
  className,
  textColor,
  ...props
}: React.ComponentProps<"textarea"> & { textColor?: string }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-16 max-h-32 w-full resize-none overflow-y-auto rounded-lg border border-input bg-card px-3 py-2 font-sans text-base shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm",
        textColor &&
          "bg-transparent placeholder:text-current focus-visible:border-current focus-visible:ring-current",
        className,
      )}
      style={
        textColor ? { borderColor: textColor, color: textColor } : undefined
      }
      {...props}
    />
  );
}

export { Textarea };

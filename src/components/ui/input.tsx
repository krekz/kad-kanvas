import type * as React from "react";

import { cn } from "@/lib/utils";

function Input({
  className,
  type,
  textColor,
  ...props
}: React.ComponentProps<"input"> & { textColor?: string }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-lg border border-input bg-card px-3 py-1 font-sans text-base shadow-xs outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 max-md:min-h-11 md:text-sm",
        "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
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

export { Input };

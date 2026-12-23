import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";

export function CardDrawerTitle({
  className,
  ...props
}: React.ComponentProps<"h2">) {
  const { textColor } = useNavbarStyleStore();
  return (
    <DialogPrimitive.Title
      className={cn("font-medium text-base", className)}
      style={{ color: textColor }}
      {...props}
    />
  );
}

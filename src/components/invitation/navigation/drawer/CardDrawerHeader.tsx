import { cn } from "@/lib/utils";

export function CardDrawerHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-center justify-between pt-3 pb-2", className)}
      {...props}
    />
  );
}

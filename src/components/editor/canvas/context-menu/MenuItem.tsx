import type { ComponentProps, ReactNode } from "react";
import { useId } from "react";
import { Shortcut } from "@/components/editor/canvas/context-menu/Shortcut";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

type Props = Pick<
  ComponentProps<typeof DropdownMenuItem>,
  "onSelect" | "variant"
> & {
  label: string;
  icon?: ReactNode;
  reason?: string | undefined;
  shortcut?: string | undefined;
};

export function MenuItem({ label, icon, reason, shortcut, ...props }: Props) {
  const reasonId = useId();
  return (
    <DropdownMenuItem
      {...props}
      aria-describedby={reason ? reasonId : undefined}
      aria-label={label}
      className="flex-col items-stretch"
      disabled={Boolean(reason)}
      textValue={label}
    >
      <span className="flex items-center gap-1">
        {icon}
        {label}
        {shortcut && <Shortcut>{shortcut}</Shortcut>}
      </span>
      {reason && (
        <span className="text-muted-foreground text-xs" id={reasonId}>
          {reason}
        </span>
      )}
    </DropdownMenuItem>
  );
}

import { MenuItem } from "@/components/editor/canvas/context-menu/MenuItem";
import {
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import type { DistributeAxis, ObjectAlignment } from "@/lib/editor/multi-edit";

const alignments: { label: string; value: ObjectAlignment }[] = [
  { label: "Align left", value: "left" },
  { label: "Align horizontal center", value: "center" },
  { label: "Align right", value: "right" },
  { label: "Align top", value: "top" },
  { label: "Align vertical center", value: "middle" },
  { label: "Align bottom", value: "bottom" },
];

export function SelectionLayoutSubmenu({
  count,
  onAlign,
  onDistribute,
}: {
  count: number;
  onAlign: (alignment: ObjectAlignment) => void;
  onDistribute: (axis: DistributeAxis) => void;
}) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Align &amp; distribute</DropdownMenuSubTrigger>
      <DropdownMenuSubContent
        className="max-h-(--radix-dropdown-menu-content-available-height) w-64 overflow-y-auto"
        collisionPadding={8}
        data-editor-shortcuts-blocked
      >
        {alignments.map(({ label, value }) => (
          <MenuItem
            key={value}
            label={label}
            onSelect={() => onAlign(value)}
            reason={
              count < 2 ? "Select at least 2 unlocked objects" : undefined
            }
          />
        ))}
        <DropdownMenuSeparator />
        <MenuItem
          label="Distribute horizontally"
          onSelect={() => onDistribute("horizontal")}
          reason={count < 3 ? "Select at least 3 unlocked objects" : undefined}
        />
        <MenuItem
          label="Distribute vertically"
          onSelect={() => onDistribute("vertical")}
          reason={count < 3 ? "Select at least 3 unlocked objects" : undefined}
        />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

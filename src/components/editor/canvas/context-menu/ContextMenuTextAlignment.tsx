import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import { MenuItem } from "@/components/editor/canvas/context-menu/MenuItem";
import {
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import type { TextObjectProps } from "@/lib/canvas/object-types";

export function ContextMenuTextAlignment({
  editReason,
  onAlign,
}: {
  editReason: string | undefined;
  onAlign: (align: TextObjectProps["textAlign"]) => void;
}) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Text alignment</DropdownMenuSubTrigger>
      <DropdownMenuSubContent
        className="max-h-(--radix-dropdown-menu-content-available-height) w-64 overflow-y-auto"
        collisionPadding={8}
        data-editor-shortcuts-blocked
      >
        <MenuItem
          icon={<AlignLeft size={14} />}
          label="Left"
          onSelect={() => onAlign("left")}
          reason={editReason}
        />
        <MenuItem
          icon={<AlignCenter size={14} />}
          label="Center"
          onSelect={() => onAlign("center")}
          reason={editReason}
        />
        <MenuItem
          icon={<AlignRight size={14} />}
          label="Right"
          onSelect={() => onAlign("right")}
          reason={editReason}
        />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

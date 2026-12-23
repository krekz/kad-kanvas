import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { MemberRow } from "@/components/editor/layers/MemberRow";
import { SortableLayerItem } from "@/components/editor/layers/SortableLayerItem";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { GroupObjectProps } from "@/lib/canvas/object-types";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";

export function GroupNode({
  obj,
}: {
  obj: SerializedObject & { props: GroupObjectProps };
}) {
  const [open, setOpen] = useState(true);

  return (
    <Collapsible className="relative" onOpenChange={setOpen} open={open}>
      <div className="flex items-center">
        <CollapsibleTrigger
          aria-label={open ? "Collapse group" : "Expand group"}
          className="z-10 -mr-1 flex shrink-0 cursor-pointer items-center justify-center p-2 text-muted-foreground hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset motion-reduce:transition-none max-md:min-h-11 max-md:min-w-11"
        >
          <ChevronDown
            className={`text-muted-foreground transition-transform motion-reduce:transition-none ${open ? "" : "-rotate-90"}`}
            size={12}
          />
        </CollapsibleTrigger>
        <div className="min-w-0 flex-1">
          <SortableLayerItem obj={obj} />
        </div>
      </div>
      <CollapsibleContent>
        <div className="border-sidebar-border/50 border-l bg-sidebar-accent/20">
          {obj.props.children.map((child) => (
            <MemberRow child={child} key={child.id} />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

import { ChevronDown } from "lucide-react";
import { GroupNode } from "@/components/editor/layers/GroupNode";
import { SortableLayerItem } from "@/components/editor/layers/SortableLayerItem";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  CARD_SECTIONS,
  type CardSection,
} from "@/lib/editor/editor-canvas-schema";
import { isGroupObject } from "@/lib/editor/layers/group-node-helpers";
import type { SerializedObject } from "@/lib/canvas/canvas.zod";

export function LayerSection({
  layers,
  section,
  open,
  onOpenChange,
}: {
  layers: SerializedObject[];
  onOpenChange: (v: boolean) => void;
  open: boolean;
  section: CardSection;
}) {
  return (
    <Collapsible onOpenChange={onOpenChange} open={open}>
      <CollapsibleTrigger className="group flex min-h-11 w-full cursor-pointer items-center gap-1 px-4 py-2.5 text-left hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-sidebar-accent motion-reduce:transition-none">
        <ChevronDown
          className="text-muted-foreground transition-transform group-data-[state=closed]:-rotate-90 motion-reduce:transition-none"
          size={12}
        />
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
          {section === CARD_SECTIONS.front ? "Front card" : "Content card"}
        </span>
        <span className="ml-auto text-[10px] text-muted-foreground tabular-nums">
          {layers.length}
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        {layers.length === 0 ? (
          <p className="px-4 py-3 text-center text-muted-foreground text-xs">
            Nothing here yet. Add shapes from Tools.
          </p>
        ) : (
          layers.map((obj) =>
            isGroupObject(obj) ? (
              <GroupNode key={obj.id} obj={obj} />
            ) : (
              <SortableLayerItem key={obj.id} obj={obj} />
            ),
          )
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

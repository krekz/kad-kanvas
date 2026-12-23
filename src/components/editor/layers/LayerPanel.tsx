import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";
import { useState } from "react";
import { LayerSection } from "@/components/editor/layers/LayerSection";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { sectionOfObject, splitBySection } from "@/lib/editor/card-sections";
import { CARD_SECTIONS } from "@/lib/editor/editor-canvas-schema";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export function LayerPanel({
  onClose,
}: {
  onClose?: (() => void) | undefined;
} = {}) {
  const objects = useEditorCanvasStore((s) => s.objects);
  const activeSection = useEditorCanvasStore((s) => s.activeSection);
  const selectedObjectId = useEditorCanvasStore((s) => s.selectedObjectId);
  const bringForward = useEditorCanvasStore((s) => s.bringForward);
  const sendBackward = useEditorCanvasStore((s) => s.sendBackward);
  const bringToFront = useEditorCanvasStore((s) => s.bringToFront);
  const sendToBack = useEditorCanvasStore((s) => s.sendToBack);
  const reorderObjects = useEditorCanvasStore((s) => s.reorderObjects);

  const split = splitBySection(objects);
  const frontLayers = split.front;
  const contentLayers = split.content;

  const [openSections, setOpenSections] = useState({
    content: true,
    front: true,
  });
  const setFrontOpen = (open: boolean) =>
    setOpenSections((current) => ({ ...current, front: open }));
  const setContentOpen = (open: boolean) =>
    setOpenSections((current) => ({ ...current, content: open }));

  const order: ("front" | "content")[] =
    activeSection === CARD_SECTIONS.front
      ? ["front", "content"]
      : ["content", "front"];
  const sectionMap = {
    front: {
      open: openSections.front,
      sec: frontLayers,
      section: CARD_SECTIONS.front,
      setOpen: setFrontOpen,
    },
    content: {
      open: openSections.content,
      sec: contentLayers,
      section: CARD_SECTIONS.content,
      setOpen: setContentOpen,
    },
  };
  const sections = order.map((k) => sectionMap[k]);

  const displayIds = sections.flatMap((s) =>
    [...s.sec].reverse().map((o) => o.id),
  );

  const [openedFor, setOpenedFor] = useState<string | null>(null);
  if (selectedObjectId && selectedObjectId !== openedFor) {
    const selected = objects.find((o) => o.id === selectedObjectId);
    if (selected) {
      setOpenedFor(selectedObjectId);
      if (sectionOfObject(selected) === CARD_SECTIONS.front) {
        setFrontOpen(true);
      } else {
        setContentOpen(true);
      }
    }
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const zOrderIds = objects.map((o) => o.id);
    const activeId = typeof active.id === "string" ? active.id : "";
    const overId = typeof over.id === "string" ? over.id : "";
    const oldIndex = zOrderIds.indexOf(activeId);
    const newIndex = zOrderIds.indexOf(overId);

    const activeObj = objects[oldIndex];
    const overObj = objects[newIndex];
    const activeIsFront = sectionOfObject(activeObj) === CARD_SECTIONS.front;
    const overIsFront = sectionOfObject(overObj) === CARD_SECTIONS.front;
    if (activeIsFront !== overIsFront) return;

    const reordered = arrayMove(zOrderIds, oldIndex, newIndex);
    reorderObjects(reordered);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-sidebar-border border-b bg-sidebar px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[10px] text-muted-foreground uppercase tracking-[0.16em]">
            Structure
          </p>
          <h3 className="mt-0.5 font-serif font-semibold text-sm">
            Layers{" "}
            <span className="text-muted-foreground text-xs">
              {objects.length}
            </span>
          </h3>
        </div>
        {onClose && (
          <Button
            aria-label="Close layers panel"
            className=""
            onClick={onClose}
            size="icon-sm"
            variant="ghost"
          >
            <X size={15} />
          </Button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          {objects.length === 0 ? (
            <p className="px-4 py-6 text-center text-muted-foreground text-xs">
              No layers yet. Add shapes from Tools to build your card.
            </p>
          ) : (
            <DndContext
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
              sensors={sensors}
            >
              <SortableContext
                items={displayIds}
                strategy={verticalListSortingStrategy}
              >
                {sections.map((s) => (
                  <LayerSection
                    key={s.section}
                    layers={[...s.sec].reverse()}
                    onOpenChange={s.setOpen}
                    open={s.open}
                    section={s.section}
                  />
                ))}
              </SortableContext>
            </DndContext>
          )}
        </ScrollArea>
      </div>
      {selectedObjectId && (
        <div className="flex items-center justify-center gap-0.5 border-sidebar-border border-t bg-sidebar p-2">
          <Button
            aria-label="Bring to front"
            onClick={() => bringToFront(selectedObjectId)}
            size="icon-sm"
            title="Bring to Front"
            variant="ghost"
          >
            <ArrowUpToLine size={14} />
          </Button>
          <Button
            aria-label="Bring forward"
            onClick={() => bringForward(selectedObjectId)}
            size="icon-sm"
            title="Bring Forward"
            variant="ghost"
          >
            <ChevronUp size={14} />
          </Button>
          <Button
            aria-label="Send backward"
            onClick={() => sendBackward(selectedObjectId)}
            size="icon-sm"
            title="Send Backward"
            variant="ghost"
          >
            <ChevronDown size={14} />
          </Button>
          <Button
            aria-label="Send to back"
            onClick={() => sendToBack(selectedObjectId)}
            size="icon-sm"
            title="Send to Back"
            variant="ghost"
          >
            <ArrowDownToLine size={14} />
          </Button>
        </div>
      )}
    </div>
  );
}

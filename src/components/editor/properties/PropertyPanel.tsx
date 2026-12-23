import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { objectName } from "@/lib/editor/layers/layer-label";
import { propertySelection } from "@/lib/editor/properties/property-selection";
import { updateActiveGroupMember } from "@/lib/editor/update-group-member";
import { cn } from "@/lib/utils";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { useEditorDrawingStore } from "@/stores/editor-drawing-store";
import { elementDisplayNames } from "@/lib/editor/layers/layer-label";
import type { ObjectProps, SerializedObject } from "@/lib/canvas/canvas.zod";
import { useBatchedCommit } from "../../../hooks/editor/properties/use-batched-commit";
import { BrushProperties } from "./BrushProperties";
import { PropertyPanelBody } from "./PropertyPanelBody";
import { PropertyPanelContext } from "./property-panel-context";

function panelTitle(
  selectedObj: SerializedObject | undefined,
  multiSelectedIds: string[],
  elementNames: ReadonlyMap<string, string>,
): string {
  if (selectedObj) return objectName(selectedObj, elementNames);
  if (multiSelectedIds.length > 1) return `${multiSelectedIds.length} selected`;
  return "Card settings";
}

export function PropertyPanel({
  elements = false,
  fontOptions,
  generalControls,
  mobileOpen = false,
  onMobileClose,
  navbarControls,
}: {
  elements?: boolean | undefined;
  fontOptions?: readonly string[] | undefined;
  generalControls?: ReactNode;
  mobileOpen?: boolean | undefined;
  onMobileClose?: (() => void) | undefined;
  navbarControls?: ReactNode;
}) {
  const drawingTool = useEditorDrawingStore((state) =>
    state.mode === "drawing" ? state.tool : null,
  );
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const brushActive = drawingTool !== null && !readOnly;
  const objects = useEditorCanvasStore((s) => s.objects);
  const editingGroupId = useEditorCanvasStore((s) => s.editingGroupId);
  const selectedObjectId = useEditorCanvasStore((s) => s.selectedObjectId);
  const multiSelectedIds = useEditorCanvasStore((s) => s.multiSelectedIds);
  const updateObject = useEditorCanvasStore((s) => s.updateObject);
  const toggleLock = useEditorCanvasStore((s) => s.toggleLock);
  const {
    editingGroup,
    groupLeaf,
    groupLeaves,
    groupLockedContents,
    groupSelection,
    isGroupSelection,
    isMulti,
    leafCapHeight,
    multiSelection,
    selectedObj,
    shadowCaption,
    shadowIsGroup,
    shadowShow,
    shadowValue,
    sizeCapHeight,
  } = propertySelection({
    editingGroupId,
    objects,
    selectedObjectId,
    multiSelectedIds,
  });
  const panelSubject = panelTitle(
    selectedObj,
    multiSelectedIds,
    elementDisplayNames(objects),
  );

  const selectionKey = [selectedObjectId ?? "", ...multiSelectedIds].join("|");
  const singleBatch = useBatchedCommit(selectionKey);

  const groupShadowUpdate = (updates: Partial<ObjectProps>) =>
    handleUpdateFor(editingGroup?.id ?? null, updates);

  const handleUpdateFor = (
    objectId: string | null,
    updates: Partial<ObjectProps>,
  ) => {
    if (!objectId) return;
    singleBatch.run(() => {
      if (!updateActiveGroupMember(objectId, updates))
        updateObject(objectId, updates);
    });
  };

  const handleUpdate = (updates: Partial<ObjectProps>) =>
    handleUpdateFor(selectedObjectId, updates);

  const handleCommit = singleBatch.commit;

  const shadowOnUpdate =
    shadowIsGroup && editingGroup ? groupShadowUpdate : handleUpdate;

  return (
    <>
      <aside
        aria-label="Property panel"
        className={cn(
          "min-h-0 w-80 min-w-0 max-w-[calc(100vw-1rem)] shrink-0 flex-col overflow-hidden border-border bg-card font-sans",
          mobileOpen
            ? "fixed right-2 bottom-16 z-50 flex h-[min(76dvh,42rem)] rounded-3xl border shadow-2xl xl:static xl:inset-auto xl:z-auto xl:m-3 xl:flex xl:h-auto xl:max-h-none xl:rounded-3xl xl:border xl:shadow-xl"
            : "hidden xl:flex xl:h-full",
        )}
      >
        <div className="flex shrink-0 items-center gap-3 px-4 pt-4 pb-2">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-[10px] text-muted-foreground uppercase tracking-[0.16em]">
              Refine
            </p>
            <h3 className="mt-0.5 truncate font-serif font-semibold text-base">
              {brushActive ? drawingTool : panelSubject}
            </h3>
          </div>
          {onMobileClose && (
            <Button
              aria-label="Close inspector"
              className="xl:hidden"
              onClick={onMobileClose}
              size="icon-sm"
              variant="ghost"
            >
              <X size={15} />
            </Button>
          )}
        </div>
        {brushActive ? (
          <BrushProperties />
        ) : (
          <PropertyPanelContext.Provider
            value={{
              elements,
              fontOptions,
              generalControls,
              navbarControls,
              groupLeaf,
              groupLeafHeight: leafCapHeight,
              groupLeaves,
              groupLockedContents,
              groupSelection,
              isGroupSelection,
              isMulti,
              multiSelection,
              onShadowUpdate: shadowOnUpdate,
              onUpdateFor: handleUpdateFor,
              selectedObj,
              shadowCaption,
              shadowIsGroup,
              shadowShow,
              shadowValue,
              sizeCapHeight,
              singleCommit: handleCommit,
              toggleLock,
            }}
          >
            <PropertyPanelBody />
          </PropertyPanelContext.Provider>
        )}
      </aside>
      {mobileOpen && (
        <button
          aria-label="Close inspector"
          // z-30 sits below toolbar/mobile bar so chrome stays usable.
          className="fixed inset-0 z-30 bg-foreground/25 backdrop-blur-[2px] xl:hidden"
          onClick={onMobileClose}
          type="button"
        />
      )}
    </>
  );
}

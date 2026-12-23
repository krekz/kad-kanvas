import { useEffect } from "react";
import { DrawingModeBar } from "@/components/editor/canvas/DrawingModeBar";
import { EditorCanvasColumn } from "@/components/editor/canvas/EditorCanvasColumn";
import { OverflowHitRegions } from "@/components/editor/canvas/OverflowHitRegions";
import { useEditorCanvasContext } from "./editor-canvas-context";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { useEditorDrawingStore } from "@/stores/editor-drawing-store";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { CANVAS_WIDTH } from "@/lib/canvas/layout";
import { selectionIds } from "@/lib/canvas/group-tree";
import { isObjectLocked } from "@/lib/canvas/group-tree";
import { elementDisplayNames } from "@/lib/editor/layers/layer-label";
import { findObject } from "@/lib/canvas/group-tree";
import { layerLabel } from "@/lib/editor/layers/layer-label";

export function EditorCanvasWorkspace({ navbar }: { navbar: React.ReactNode }) {
  const { sharedCanvas, selection, workspace, zoom, onViewportReady } =
    useEditorCanvasContext();
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const transformAnnouncement = useEditorCanvasRuntimeStore(
    (s) => s.transformAnnouncement,
  );
  const objects = useEditorCanvasStore((s) => s.objects);
  const selectedObjectId = useEditorCanvasStore((s) => s.selectedObjectId);
  const multiSelectedIds = useEditorCanvasStore((s) => s.multiSelectedIds);

  const selectedIds = selectionIds({ multiSelectedIds, selectedObjectId });
  const elementNames = elementDisplayNames(objects);
  const selectionLabel = selectedIds
    .map((id) => {
      const object = findObject(objects, id);
      return object ? layerLabel(object, elementNames) : "";
    })
    .filter(Boolean)
    .join(", ");
  const selectionLocked =
    selection?.ids.some((id) => isObjectLocked(objects, id)) ?? false;

  const drawingMode = useEditorDrawingStore((state) => state.mode);
  const showDrawingTools =
    drawingMode !== "closed" &&
    !readOnly &&
    sharedCanvas.canvas !== null &&
    sharedCanvas.state.phase !== "error";
  useEffect(() => () => useEditorDrawingStore.setState({ mode: "closed" }), []);
  useEffect(() => {
    if (readOnly) useEditorDrawingStore.setState({ mode: "closed" });
  }, [readOnly]);
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1">
      <section
        aria-describedby="editor-canvas-instructions"
        aria-label="Editor canvas"
        className="editor-dots relative flex min-h-0 min-w-0 flex-1 flex-col overflow-auto"
        data-editor-shortcuts
        id="canvas-scroll-container"
        ref={onViewportReady}
        style={{ containerType: "inline-size" }}
        tabIndex={readOnly || sharedCanvas.state.phase === "ready" ? 0 : -1}
      >
        <p className="sr-only" id="editor-canvas-instructions">
          Select objects in Layers, edit their Properties, or open Element
          actions. Use Shift+F10 for actions on the selected object. Arrow keys
          move the selection.
        </p>
        <p
          aria-atomic="true"
          aria-live="polite"
          className="sr-only"
          role="status"
        >
          {selectionLabel
            ? `Selected: ${selectionLabel}${selectionLocked ? ", locked" : ""}`
            : "No objects selected"}
          {transformAnnouncement ? `, ${transformAnnouncement}` : ""}
        </p>
        <section
          className="relative mx-auto shrink-0"
          data-editor-workspace-top={workspace.top}
          style={{
            width: CANVAS_WIDTH + workspace.horizontal * 2,
            paddingLeft: workspace.horizontal,
            paddingRight: workspace.horizontal,
            paddingTop: workspace.top,
            paddingBottom: workspace.bottom,
            zoom: `calc(min(1, 100cqw / ${CANVAS_WIDTH}px) * ${zoom})`,
          }}
        >
          <EditorCanvasColumn
            drawing={showDrawingTools && drawingMode === "drawing"}
            navbar={navbar}
          />
          <OverflowHitRegions
            canvas={sharedCanvas.canvas}
            horizontal={workspace.horizontal}
            sceneHeight={sharedCanvas.sceneHeight}
            selection={selection}
            top={workspace.top}
          />
        </section>
      </section>
      {showDrawingTools && <DrawingModeBar />}
    </div>
  );
}

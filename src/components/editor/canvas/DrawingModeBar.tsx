import { Eraser, Pencil } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { useEditorDrawingStore } from "@/stores/editor-drawing-store";

const tools = [
  { icon: Pencil, name: "Pencil" },
  { icon: Eraser, name: "Eraser" },
] as const;

function exitDrawing() {
  useEditorDrawingStore.setState({ mode: "closed" });
}

export function DrawingModeBar() {
  const tool = useEditorDrawingStore((state) => state.tool);
  const drawing = useEditorDrawingStore((state) => state.mode === "drawing");
  const section = useEditorCanvasStore((state) => state.activeSection);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      exitDrawing();
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);

  return (
    <div className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 xl:static xl:w-16 xl:shrink-0 xl:translate-x-0 xl:px-1.5 xl:pt-3">
      <div className="pointer-events-auto rounded-2xl border bg-card p-1.5 shadow-lg">
        <section
          aria-label="Drawing tools"
          className="flex items-center gap-1 xl:flex-col"
          id="drawing-mode-picker"
        >
          {tools.map(({ icon: Icon, name }) => (
            <Button
              aria-label={name}
              aria-pressed={drawing && tool === name}
              className="size-10"
              key={name}
              onClick={() =>
                useEditorDrawingStore.setState({ mode: "drawing", tool: name })
              }
              size="icon-sm"
              title={name}
              variant={tool === name ? "secondary" : "ghost"}
            >
              <Icon aria-hidden size={17} />
            </Button>
          ))}
          <Button
            className="size-10 shrink-0 px-1"
            onClick={exitDrawing}
            size="sm"
          >
            Done
          </Button>
        </section>
        <p
          aria-live="polite"
          className="px-1 pt-1 text-center text-muted-foreground text-xs xl:sr-only"
        >
          {drawing
            ? `${tool} · ${section === "front" ? "Front" : "Content"}`
            : "Choose a brush"}
        </p>
      </div>
    </div>
  );
}

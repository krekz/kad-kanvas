import { Eye, EyeOff, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

const sections = [
  { side: "front", label: "Front" },
  { side: "content", label: "Content" },
] as const;

export function SectionAppearanceControls() {
  const appearance = useEditorCanvasStore((state) => state.sections);
  const update = useEditorCanvasStore((state) => state.setSectionStyle);

  return (
    <fieldset className="grid min-w-0 gap-1">
      <legend className="mb-2 text-muted-foreground text-xs">Sections</legend>
      {sections.map(({ side, label }) => {
        const visible = appearance?.[side]?.imageVisible !== false;
        const color = appearance?.[side]?.color;
        return (
          <div
            className="flex items-center justify-between gap-1 rounded-xl bg-muted/50 px-2.5 py-1.5"
            key={side}
          >
            <span className="font-medium text-sm">{label}</span>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                aria-label={`Show ${label.toLowerCase()} background image`}
                aria-pressed={visible}
                onClick={() => update(side, { imageVisible: !visible })}
                size="icon-sm"
                title={
                  visible ? "Hide background image" : "Show background image"
                }
                type="button"
                variant="ghost"
              >
                {visible ? (
                  <Eye aria-hidden="true" />
                ) : (
                  <EyeOff aria-hidden="true" />
                )}
              </Button>
              <Input
                aria-label={`${label} background color`}
                className="size-8 cursor-pointer p-1 max-md:w-11"
                onChange={(event) =>
                  update(side, { color: event.currentTarget.value })
                }
                title="Background color"
                type="color"
                value={color ?? "#ffffff"}
              />
              <Button
                aria-label={`Reset ${label.toLowerCase()} background color`}
                disabled={color === undefined}
                onClick={() => update(side, { color: undefined })}
                size="icon-sm"
                title="Reset background color"
                type="button"
                variant="ghost"
              >
                <RotateCcw aria-hidden="true" size={14} />
              </Button>
            </div>
          </div>
        );
      })}
    </fieldset>
  );
}

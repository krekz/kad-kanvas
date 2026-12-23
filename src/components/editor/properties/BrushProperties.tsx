import { DrawingStroke } from "@/components/editor/canvas/DrawingStroke";
import { cn } from "@/lib/utils";
import { useEditorDrawingStore } from "@/stores/editor-drawing-store";
import {
  type DrawingEraserSettings,
  MAX_ERASER_WIDTH,
  MAX_STROKE_WIDTH,
} from "@/lib/canvas/canvas.zod";
import { EraserSample } from "./EraserSample";
import ColorField from "./fields/ColorField";
import NumberSliderField from "./fields/NumberSliderField";
import PropertySection from "./fields/PropertySection";

function commitBrushSetting() {}

export function BrushProperties() {
  const { color, eraser, hardness, opacity, tool, width } =
    useEditorDrawingStore();
  const erasing = tool === "Eraser";
  const currentWidth = erasing ? eraser.width : width;
  const currentHardness = erasing ? eraser.hardness : hardness;

  function updateSize(settings: Partial<DrawingEraserSettings>) {
    useEditorDrawingStore.setState(
      erasing ? { eraser: { ...eraser, ...settings } } : settings,
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <PropertySection title={erasing ? "Eraser" : "Brush"}>
        {!erasing && (
          <ColorField
            label="Brush color"
            onCommit={commitBrushSetting}
            onUpdate={(color) => useEditorDrawingStore.setState({ color })}
            value={color}
          />
        )}
        <figure className="space-y-1">
          <div
            className={cn(
              "flex items-center justify-center rounded-xl border border-border bg-[repeating-conic-gradient(#e8dfda_0%_25%,#fff_0%_50%)] bg-size-[12px_12px] px-3 shadow-xs",
              erasing ? "min-h-[112px]" : "h-[60px]",
            )}
          >
            {erasing ? (
              <EraserSample {...eraser} />
            ) : (
              <svg
                aria-hidden="true"
                data-brush-width-sample
                height={width}
                width={144}
              >
                <DrawingStroke
                  color={color}
                  hardness={hardness}
                  opacity={opacity}
                  points={`26,${width / 2} 118,${width / 2}`}
                  width={width}
                />
              </svg>
            )}
          </div>
          <figcaption className="flex justify-between text-muted-foreground text-xs">
            <span>{erasing ? "Cut preview" : "Stroke preview"}</span>
            <span className="tabular-nums">{currentWidth} px</span>
          </figcaption>
        </figure>
        <NumberSliderField
          label={erasing ? "Eraser width" : "Brush width"}
          max={erasing ? MAX_ERASER_WIDTH : MAX_STROKE_WIDTH}
          min={1}
          onChange={(width) => updateSize({ width })}
          onCommit={commitBrushSetting}
          value={currentWidth}
        />
        <NumberSliderField
          formatValue={(value) => `${value}%`}
          label="Hardness"
          max={100}
          min={0}
          onChange={(hardness) => updateSize({ hardness })}
          onCommit={commitBrushSetting}
          value={currentHardness}
        />
        {!erasing && (
          <NumberSliderField
            formatValue={(value) => `${value}%`}
            label="Brush opacity"
            max={100}
            min={1}
            onChange={(value) =>
              useEditorDrawingStore.setState({ opacity: value / 100 })
            }
            onCommit={commitBrushSetting}
            value={Math.round(opacity * 100)}
          />
        )}
      </PropertySection>
    </div>
  );
}

import { Button } from "@/components/ui/button";
import type { ShadowProps } from "@/lib/canvas/object-types";
import { DEFAULT_SHADOW } from "@/lib/editor/properties/appearance/shadow-defaults";
import type { ObjectProps } from "@/lib/canvas/canvas.zod";
import ColorField from "../fields/ColorField";
import NumberSliderField from "../fields/NumberSliderField";
import PropertySection from "../fields/PropertySection";

export default function ShadowProperties({
  shadow,
  onUpdate,
  onCommit,
  label = "Shadow",
  caption,
}: {
  shadow: ShadowProps | undefined;
  onCommit: () => void;
  onUpdate: (u: Partial<ObjectProps>, changed?: Partial<ShadowProps>) => void;
  label?: string | undefined;
  caption?: string | undefined;
}) {
  const current = shadow ?? DEFAULT_SHADOW;
  const patch = (partial: Partial<ShadowProps>) =>
    onUpdate({ shadow: { ...current, ...partial } }, partial);
  const add = () => {
    onUpdate({ shadow: DEFAULT_SHADOW });
    onCommit();
  };
  const remove = () => {
    onUpdate({ shadow: undefined });
    onCommit();
  };

  return (
    <PropertySection defaultOpen={false} title={label}>
      {caption && (
        <p className="text-[9px] text-muted-foreground leading-relaxed">
          {caption}
        </p>
      )}
      {!shadow ? (
        <Button
          className="h-8 w-full border-dashed text-muted-foreground"
          onClick={add}
          size="sm"
          type="button"
          variant="outline"
        >
          Add shadow
        </Button>
      ) : (
        <>
          <NumberSliderField
            label="Blur"
            max={100}
            min={0}
            onChange={(blur) => patch({ blur })}
            onCommit={onCommit}
            value={shadow.blur}
          />
          <NumberSliderField
            label="Offset X"
            max={100}
            min={-100}
            onChange={(offsetX) => patch({ offsetX })}
            onCommit={onCommit}
            value={shadow.offsetX}
          />
          <NumberSliderField
            label="Offset Y"
            max={100}
            min={-100}
            onChange={(offsetY) => patch({ offsetY })}
            onCommit={onCommit}
            value={shadow.offsetY}
          />
          <ColorField
            ariaLabel="Shadow color hex value"
            label="Color"
            onCommit={onCommit}
            onUpdate={(color) => patch({ color })}
            value={current.color}
          />
          <Button
            className="h-8 w-full border-dashed text-destructive"
            onClick={remove}
            size="sm"
            type="button"
            variant="outline"
          >
            Remove shadow
          </Button>
        </>
      )}
    </PropertySection>
  );
}

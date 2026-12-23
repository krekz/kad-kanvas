import { Bold, Italic, Timer, Underline } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Label } from "@/components/ui/label";
import { FONT_STYLES, type TextObjectProps } from "@/lib/canvas/object-types";
import { isBoldFontWeight } from "@/lib/editor/text-format";
import type { ObjectProps } from "@/lib/canvas/canvas.zod";
import ColorField from "../fields/ColorField";
import { FontSelect } from "../fields/FontSelect";
import FormatToggleButton from "../fields/FormatToggleButton";
import NumberSliderField from "../fields/NumberSliderField";
import PropertySection from "../fields/PropertySection";
import Row from "../fields/Row";
import { TextAlignField } from "../fields/TextAlignField";

export default function TextProperties({
  props,
  onUpdate,
  onCommit,
  onHoverFont,
  fontOptions,
}: {
  fontOptions?: readonly string[] | undefined;
  onCommit: () => void;
  onHoverFont: (font: string) => void;
  onUpdate: (u: Partial<ObjectProps>) => void;
  props: TextObjectProps;
}) {
  const contentId = useId();
  const fontId = useId();
  const restoreFontRef = useRef<(() => void) | null>(null);
  const restoreFont = () => {
    const restore = restoreFontRef.current;
    restoreFontRef.current = null;
    restore?.();
  };

  useEffect(() => () => restoreFontRef.current?.(), []);

  return (
    <PropertySection title="Text">
      {props.countdown ? (
        <div className="flex items-center gap-1 rounded-xl border border-sidebar-border bg-sidebar-accent/40 px-2 py-1.5 text-muted-foreground text-xs">
          <Timer size={14} />
          Counts down to the event date automatically
        </div>
      ) : (
        <div className="space-y-1.5">
          <Label className="text-muted-foreground text-sm" htmlFor={contentId}>
            Content
          </Label>
          <textarea
            aria-label="Text content"
            className="w-full resize-none rounded-lg border bg-card shadow-xs px-2 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            id={contentId}
            onBlur={onCommit}
            onChange={(e) => onUpdate({ text: e.target.value })}
            rows={3}
            value={props.text}
          />
        </div>
      )}

      <Row htmlFor={fontId} label="Font">
        <FontSelect
          fontOptions={fontOptions}
          id={fontId}
          onHover={(font) => {
            const originalFont = props.fontFamily;
            if (!restoreFontRef.current) {
              restoreFontRef.current = () => onHoverFont(originalFont);
            }
            onHoverFont(font);
          }}
          onHoverEnd={restoreFont}
          onOpenChange={(open) => {
            if (!open) restoreFont();
          }}
          onValueChange={(font) => {
            restoreFont();
            onUpdate({ fontFamily: font });
            onCommit();
          }}
          text={props.text}
          value={props.fontFamily}
        />
      </Row>

      <NumberSliderField
        label="Size"
        max={200}
        min={8}
        onChange={(fontSize) => onUpdate({ fontSize })}
        onCommit={onCommit}
        value={props.fontSize}
      />

      <NumberSliderField
        label="Line height"
        max={10}
        min={0.1}
        onChange={(lineHeight) => onUpdate({ lineHeight })}
        onCommit={onCommit}
        step={0.1}
        value={props.lineHeight ?? 1.4}
      />

      <Row label="Style">
        <div className="flex items-center gap-px">
          <FormatToggleButton
            active={isBoldFontWeight(props.fontWeight)}
            icon={Bold}
            label="Bold"
            onClick={() => {
              onUpdate({
                fontWeight: isBoldFontWeight(props.fontWeight)
                  ? "normal"
                  : "bold",
              });
              onCommit();
            }}
          />
          <FormatToggleButton
            active={
              (props.fontStyle ?? FONT_STYLES.normal) === FONT_STYLES.italic
            }
            icon={Italic}
            label="Italic"
            onClick={() => {
              onUpdate({
                fontStyle:
                  (props.fontStyle ?? FONT_STYLES.normal) === FONT_STYLES.normal
                    ? FONT_STYLES.italic
                    : FONT_STYLES.normal,
              });
              onCommit();
            }}
          />
          <FormatToggleButton
            active={props.underline ?? false}
            icon={Underline}
            label="Underline"
            onClick={() => {
              onUpdate({ underline: !(props.underline ?? false) });
              onCommit();
            }}
          />
        </div>
      </Row>

      <ColorField
        label="Color"
        onCommit={onCommit}
        onUpdate={(fill) => onUpdate({ fill })}
        value={props.fill}
      />

      <Row label="Align">
        <TextAlignField
          onChange={(textAlign) => {
            onUpdate({ textAlign });
            onCommit();
          }}
          value={props.textAlign}
        />
      </Row>

      <NumberSliderField
        label="Spacing"
        max={1000}
        min={-500}
        onChange={(charSpacing) => onUpdate({ charSpacing })}
        onCommit={onCommit}
        value={props.charSpacing ?? 0}
      />
    </PropertySection>
  );
}

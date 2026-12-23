import { Bold, Italic, Underline } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import type { TextObjectProps } from "@/lib/canvas/object-types";
import type { MultiEditSelection } from "@/lib/editor/multi-edit";
import {
  commonValue,
  isTextObject,
} from "@/lib/editor/properties/multi/multi-selection-values";
import { isBoldFontWeight, unifyTextFormat } from "@/lib/editor/text-format";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { useBatchedCommit } from "../../../../hooks/editor/properties/use-batched-commit";
import { FontSelect } from "../fields/FontSelect";
import FormatToggleButton from "../fields/FormatToggleButton";
import NumberSliderField from "../fields/NumberSliderField";
import PropertySection from "../fields/PropertySection";
import Row from "../fields/Row";
import { TextAlignField } from "../fields/TextAlignField";

export default function MultiTypographySection({
  fontOptions,
  selection,
}: {
  fontOptions?: readonly string[] | undefined;
  selection: MultiEditSelection;
}) {
  const fontId = useId();
  const updateObjects = useEditorCanvasStore((state) => state.updateObjects);
  const batch = useBatchedCommit(
    selection.units.map((unit) => unit.id).join("|"),
  );
  const originalFontsRef = useRef<Map<string, string>>(new Map());
  const fontCommittedRef = useRef(false);
  const texts = selection.leaves.filter(isTextObject);
  const setTexts = (updates: Partial<TextObjectProps>) => {
    batch.run(() =>
      updateObjects(texts.map((text) => ({ id: text.id, updates }))),
    );
  };
  const restoreFonts = () => {
    for (const [id, font] of originalFontsRef.current) {
      updateObjects([{ id, updates: { fontFamily: font } }]);
    }
  };

  useEffect(
    () => () => {
      if (!fontCommittedRef.current) {
        const store = useEditorCanvasStore.getState();
        for (const [id, font] of originalFontsRef.current) {
          store.updateObject(id, { fontFamily: font });
        }
      }
    },
    [],
  );

  const fontFamilies = texts.map((text) => text.props.fontFamily);
  const sharedFont = commonValue(fontFamilies);
  const fontSize = commonValue(texts.map((text) => text.props.fontSize));
  const charSpacing = commonValue(
    texts.map((text) => text.props.charSpacing ?? 0),
  );
  const lineHeights = texts.map((text) => text.props.lineHeight);
  const explicitLineHeights = lineHeights.filter(
    (height): height is number => height !== undefined,
  );
  const allLineHeightsUnset = explicitLineHeights.length === 0;
  const lineHeightMixed =
    allLineHeightsUnset ||
    new Set(lineHeights.map((height) => height ?? "unset")).size > 1;
  const lineHeightValue = explicitLineHeights[0] ?? 1.4;
  const allBold = texts.every((text) =>
    isBoldFontWeight(text.props.fontWeight),
  );
  const allItalic = texts.every(
    (text) => (text.props.fontStyle ?? "normal") === "italic",
  );
  const allUnderline = texts.every((text) => text.props.underline === true);
  const alignments = texts.map((text) => text.props.textAlign);
  const sharedAlign = alignments.every(
    (alignment) => alignment === alignments[0],
  )
    ? alignments[0]
    : undefined;
  const toggleStyle = (key: "b" | "i" | "u") => {
    setTexts(
      unifyTextFormat(
        key,
        texts.map((text) => text.props),
      ),
    );
    batch.commit();
  };

  return (
    <PropertySection title="Typography">
      <Row htmlFor={fontId} label="Font">
        <FontSelect
          fontOptions={fontOptions}
          id={fontId}
          onHover={(font) =>
            updateObjects(
              texts.map((text) => ({
                id: text.id,
                updates: { fontFamily: font },
              })),
            )
          }
          onOpenChange={(open) => {
            if (open) {
              fontCommittedRef.current = false;
              originalFontsRef.current = new Map(
                texts.map((text) => [text.id, text.props.fontFamily]),
              );
            } else if (!fontCommittedRef.current) {
              restoreFonts();
            }
          }}
          onValueChange={(font) => {
            fontCommittedRef.current = true;
            setTexts({ fontFamily: font });
            batch.commit();
          }}
          placeholder={sharedFont.mixed ? "Mixed" : undefined}
          text={texts.map((text) => text.props.text).join(" ")}
          value={sharedFont.mixed ? undefined : sharedFont.value}
        />
      </Row>
      <NumberSliderField
        label="Size"
        max={200}
        min={8}
        mixed={fontSize.mixed}
        onChange={(value) => setTexts({ fontSize: value })}
        onCommit={batch.commit}
        value={fontSize.value}
      />
      <Row label="Style">
        <div className="flex items-center gap-px">
          <FormatToggleButton
            active={allBold}
            icon={Bold}
            label="Toggle bold"
            onClick={() => toggleStyle("b")}
          />
          <FormatToggleButton
            active={allItalic}
            icon={Italic}
            label="Toggle italic"
            onClick={() => toggleStyle("i")}
          />
          <FormatToggleButton
            active={allUnderline}
            icon={Underline}
            label="Toggle underline"
            onClick={() => toggleStyle("u")}
          />
        </div>
      </Row>
      <NumberSliderField
        label="Line height"
        max={10}
        min={0.1}
        mixed={lineHeightMixed}
        mixedLabel={allLineHeightsUnset ? "Default" : "Mixed"}
        onChange={(value) => setTexts({ lineHeight: value })}
        onCommit={batch.commit}
        step={0.1}
        value={lineHeightValue}
      />
      <NumberSliderField
        label="Spacing"
        max={1000}
        min={-500}
        mixed={charSpacing.mixed}
        onChange={(value) => setTexts({ charSpacing: value })}
        onCommit={batch.commit}
        value={charSpacing.value}
      />
      <Row label="Align">
        <TextAlignField
          onChange={(textAlign) => {
            setTexts({ textAlign });
            batch.commit();
          }}
          value={sharedAlign}
        />
      </Row>
    </PropertySection>
  );
}

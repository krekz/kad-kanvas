import { updateActiveGroupMember } from "@/lib/editor/update-group-member";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import type { ObjectProps, SerializedObject } from "@/lib/canvas/canvas.zod";
import CircleProperties from "./objects/CircleProperties";
import ElementProperties from "./objects/ElementProperties";
import EllipseProperties from "./objects/EllipseProperties";
import ImageProperties from "./objects/ImageProperties";
import LineProperties from "./objects/LineProperties";
import RectProperties from "./objects/RectProperties";
import TextProperties from "./objects/TextProperties";
import TriangleProperties from "./objects/TriangleProperties";

function previewObjectFont(id: string, font: string) {
  const updates = { fontFamily: font };
  if (!updateActiveGroupMember(id, updates))
    useEditorCanvasStore.getState().updateObject(id, updates);
}

export default function SingleObjectSections({
  elements,
  fontOptions,
  maxHeight,
  object,
  onCommit,
  onUpdate,
}: {
  elements: boolean;
  fontOptions?: readonly string[] | undefined;
  maxHeight: number;
  object: SerializedObject;
  onCommit: () => void;
  onUpdate: (updates: Partial<ObjectProps>) => void;
}) {
  const props = object.props;
  switch (props.type) {
    case "circle":
      return (
        <CircleProperties
          onCommit={onCommit}
          onUpdate={onUpdate}
          props={props}
        />
      );
    case "element":
      return elements ? (
        <ElementProperties
          onCommit={onCommit}
          onUpdate={onUpdate}
          props={props}
        />
      ) : null;
    case "ellipse":
      return (
        <EllipseProperties
          onCommit={onCommit}
          onUpdate={onUpdate}
          props={props}
        />
      );
    case "image":
      return (
        <ImageProperties
          onCommit={onCommit}
          onUpdate={onUpdate}
          props={props}
        />
      );
    case "line":
    case "stroke":
      return (
        <LineProperties onCommit={onCommit} onUpdate={onUpdate} props={props} />
      );
    case "rect":
      return (
        <RectProperties
          maxHeight={maxHeight}
          onCommit={onCommit}
          onUpdate={onUpdate}
          props={props}
        />
      );
    case "text":
      return (
        <TextProperties
          fontOptions={fontOptions}
          key={object.id}
          onCommit={onCommit}
          onHoverFont={(font) => previewObjectFont(object.id, font)}
          onUpdate={onUpdate}
          props={props}
        />
      );
    case "triangle":
      return (
        <TriangleProperties
          maxHeight={maxHeight}
          onCommit={onCommit}
          onUpdate={onUpdate}
          props={props}
        />
      );
    case "group":
      return null;
    default:
      return null;
  }
}

import type { SerializedObject } from "../../../lib/canvas/canvas.zod";

function isGenericElementName(name: string): boolean {
  return /^(element|image|photo)\s*\d*$/i.test(name.trim());
}

export function elementDisplayNames(
  objects: readonly SerializedObject[],
): ReadonlyMap<string, string> {
  const map = new Map<string, string>();
  const walk = (nodes: readonly SerializedObject[]) => {
    for (const obj of nodes) {
      if (obj.props.type === "element") {
        const src = obj.props.src;
        const file = src.split("/").pop() ?? "";
        const label = file.replace(/\.(webp|png|jpe?g|svg)$/i, "");
        map.set(obj.id, label || obj.name);
      }
      if (obj.props.type === "group") walk(obj.props.children);
    }
  };
  walk(objects);
  return map;
}

function elementLabel(
  obj: SerializedObject,
  elementNames?: ReadonlyMap<string, string>,
): string {
  return (
    elementNames?.get(obj.id) ??
    (isGenericElementName(obj.name) ? obj.name : "Element")
  );
}

export function objectName(
  obj: SerializedObject,
  elementNames?: ReadonlyMap<string, string>,
): string {
  return obj.props.type === "element"
    ? elementLabel(obj, elementNames)
    : obj.name;
}

export function layerLabel(
  obj: SerializedObject,
  elementNames?: ReadonlyMap<string, string>,
): string {
  if (obj.props.type === "element") return elementLabel(obj, elementNames);
  if (obj.props.type === "text") {
    return (
      obj.props.text.replace(/\n/g, " ").trim() || obj.name || "Empty text"
    );
  }
  if (obj.props.type === "group") {
    return `${obj.name} (${obj.props.children.length})`;
  }
  return obj.name || obj.props.type;
}

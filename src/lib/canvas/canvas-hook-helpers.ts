import * as fabric from "fabric";
import { applyObjectLock } from "./canvas-lock";
import { COUNTDOWN_DATA_KEY, isCountdownTextProps } from "./countdown";
import { createGroupFromProps } from "./group-fabric";
import { OBJECT_TYPES, type ObjectType } from "./canvas.zod";
import type { GroupObjectProps } from "./object-types";
import {
  bakeShapeScale,
  fabricCreate,
  normalize,
  shapeTypeOf,
  toFabricShadow,
} from "./shape-registry";
import { toStoreTop } from "../editor/card-sections";
import type { CardSection } from "../editor/editor-canvas-schema";
import type { ObjectProps, SerializedObject } from "./canvas.zod";
import { CANVAS_WIDTH } from "./layout";

export function getFabricId(obj: fabric.Object): string {
  const raw: unknown = obj.get("data-id");
  return typeof raw === "string" ? raw : "";
}

function isObjectType(v: unknown): v is ObjectType {
  if (typeof v !== "string") return false;
  for (const val of Object.values(OBJECT_TYPES)) {
    if (val === v) return true;
  }
  return false;
}

export function isObjectProps(v: unknown): v is ObjectProps {
  if (typeof v !== "object" || v === null) return false;
  if (!("type" in v)) return false;
  if (!isObjectType(v.type)) return false;
  if (!("left" in v) || typeof v.left !== "number") return false;
  if (!("top" in v) || typeof v.top !== "number") return false;
  return true;
}

function isGroupObjectProps(v: unknown): v is GroupObjectProps {
  if (!isObjectProps(v)) return false;
  if (v.type !== OBJECT_TYPES.group) return false;
  if (!("children" in v)) return false;
  return Array.isArray(v.children);
}

export { ensureFontsForObjects } from "./canvas-fonts";
const cornerAction = (
  eventData: fabric.TPointerEvent,
  transform: fabric.Transform,
  x: number,
  y: number,
) => {
  if (eventData.altKey) {
    return fabric.controlsUtils.rotationWithSnapping(
      eventData,
      transform,
      x,
      y,
    );
  }
  return fabric.controlsUtils.scalingEqually(eventData, transform, x, y);
};

const SNAP_THRESHOLD = 5;
const RESIZE_SNAP_THRESHOLD = 3;
const SNAP_BREAK_THRESHOLD = 2;
const CENTER_X = CANVAS_WIDTH / 2;

const LAGOON = "#4fb8b2";
const LAGOON_SOFT = "rgba(79, 184, 178, 0.7)";
const LAGOON_HOVER = "rgba(79, 184, 178, 0.55)";

function drawDashedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  dash = [4, 4],
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function createFabricObject(obj: SerializedObject): fabric.FabricObject | null {
  const { props } = obj;
  const fo =
    props.type === OBJECT_TYPES.group
      ? createGroupFromProps(props, (child) => createFabricObject(child))
      : fabricCreate[props.type](props);
  fo.set("data-id", obj.id);
  fo.set({ flipX: props.flipX === true, flipY: props.flipY === true });
  fo.set("data-props", props);
  fo.set(COUNTDOWN_DATA_KEY, isCountdownTextProps(props));
  fo.set({ shadow: toFabricShadow(props.shadow) });
  fo.snapAngle = 90;
  fo.snapThreshold = 8;
  fo.controls.tl.actionHandler = cornerAction;
  fo.controls.tr.actionHandler = cornerAction;
  fo.controls.bl.actionHandler = cornerAction;
  fo.controls.br.actionHandler = cornerAction;
  applyObjectLock(fo, props.locked === true);
  return fo;
}

type SceneBounds = {
  bottom: number;
  centerX: number;
  centerY: number;
  left: number;
  right: number;
  top: number;
};

function getSceneBounds(obj: fabric.FabricObject): SceneBounds {
  const rect = obj.getBoundingRect();
  const right = rect.left + rect.width;
  const bottom = rect.top + rect.height;
  return {
    bottom,
    centerX: rect.left + rect.width / 2,
    centerY: rect.top + rect.height / 2,
    left: rect.left,
    right,
    top: rect.top,
  };
}

type SnapAnchor = "start" | "center" | "end";
type AxisSticky = { anchor: SnapAnchor; target: number } | null;

export type SnapGuides = {
  horizontal: boolean;
  horizontalCenterY: number | null;
  lines: { x1: number; x2: number; y1: number; y2: number }[];
  peerX: AxisSticky;
  peerY: AxisSticky;
  vertical: boolean;
};

type PeerSnapOptions = {
  canvasHeight?: number;
  canvasWidth?: number;
  horizontalCenterY?: number | null;
  zoom?: number;
};

type AxisBest = {
  anchor: SnapAnchor;
  delta: number;
  dist: number;
  span: [number, number];
  target: number;
} | null;

type AnchorPoint = { key: SnapAnchor; value: number };

function axisAnchors(
  start: number,
  center: number,
  end: number,
): AnchorPoint[] {
  return [
    { key: "start", value: start },
    { key: "center", value: center },
    { key: "end", value: end },
  ];
}

function stickyAxisSnap(
  self: AnchorPoint[],
  sticky: AxisSticky,
  breakThreshold: number,
): { delta: number; target: number } | null {
  if (!sticky) return null;
  const anchor = self.find((a) => a.key === sticky.anchor);
  if (!anchor) return null;
  if (Math.abs(anchor.value - sticky.target) >= breakThreshold) return null;
  return { delta: sticky.target - anchor.value, target: sticky.target };
}

function closestAxisSnap(
  self: AnchorPoint[],
  peerAnchors: number[],
  span: [number, number],
  snapThreshold: number,
  current: AxisBest,
): AxisBest {
  let best = current;
  for (const s of self) {
    for (const p of peerAnchors) {
      const dist = Math.abs(s.value - p);
      if (dist < snapThreshold && (!best || dist < best.dist)) {
        best = { anchor: s.key, delta: p - s.value, dist, span, target: p };
      }
    }
  }
  return best;
}

function applyOverlayViewport(
  ctx: CanvasRenderingContext2D,
  viewport:
    readonly [number, number, number, number, number, number] | undefined,
): void {
  if (!viewport) return;
  const [a, b, c, d, e, f] = viewport;
  if (a === 1 && b === 0 && c === 0 && d === 1 && e === 0 && f === 0) return;
  ctx.transform(a, b, c, d, e, f);
}

export function snapPeerObjects(
  canvas: Pick<fabric.Canvas, "getObjects">,
  obj: fabric.FabricObject,
): fabric.FabricObject[] {
  return canvas
    .getObjects()
    .filter((peer) => peer !== obj && !peer.isDescendantOf(obj));
}

function effectiveZoom(zoom: number | undefined): number {
  return zoom && zoom > 0 ? zoom : 1;
}

function snapToPeers(
  obj: fabric.FabricObject,
  peers: fabric.FabricObject[],
  guides: SnapGuides,
  opts?: PeerSnapOptions,
): { left: number; top: number } {
  const zoom = effectiveZoom(opts?.zoom);
  const snapThreshold = SNAP_THRESHOLD / zoom;
  const breakThreshold = SNAP_BREAK_THRESHOLD / zoom;
  const canvasWidth = opts?.canvasWidth ?? CANVAS_WIDTH;
  const canvasHeight = opts?.canvasHeight ?? 0;
  const horizontalCenterY = opts?.horizontalCenterY ?? null;

  obj.setCoords();
  const bounds = getSceneBounds(obj);
  const originLeft = obj.left;
  const originTop = obj.top;
  const selfX = axisAnchors(bounds.left, bounds.centerX, bounds.right);
  const selfY = axisAnchors(bounds.top, bounds.centerY, bounds.bottom);

  let bestX: AxisBest = null;
  let bestY: AxisBest = null;

  for (const peer of peers) {
    if (peer === obj) continue;
    const pb = getSceneBounds(peer);
    bestX = closestAxisSnap(
      selfX,
      [pb.left, pb.centerX, pb.right],
      [pb.top, pb.bottom],
      snapThreshold,
      bestX,
    );
    bestY = closestAxisSnap(
      selfY,
      [pb.top, pb.centerY, pb.bottom],
      [pb.left, pb.right],
      snapThreshold,
      bestY,
    );
  }

  let adjustedX = originLeft;
  let adjustedY = originTop;
  let lineX: { span: [number, number]; target: number } | null = null;
  let lineY: { span: [number, number]; target: number } | null = null;

  if (bestX) {
    adjustedX = originLeft + bestX.delta;
    guides.peerX = { anchor: bestX.anchor, target: bestX.target };
    lineX = { span: bestX.span, target: bestX.target };
  } else {
    const held = stickyAxisSnap(selfX, guides.peerX, breakThreshold);
    if (held) {
      adjustedX = originLeft + held.delta;
      lineX = { span: [bounds.top, bounds.bottom], target: held.target };
    } else {
      guides.peerX = null;
    }
  }

  if (bestY) {
    adjustedY = originTop + bestY.delta;
    guides.peerY = { anchor: bestY.anchor, target: bestY.target };
    lineY = { span: bestY.span, target: bestY.target };
  } else {
    const held = stickyAxisSnap(selfY, guides.peerY, breakThreshold);
    if (held) {
      adjustedY = originTop + held.delta;
      lineY = { span: [bounds.left, bounds.right], target: held.target };
    } else {
      guides.peerY = null;
    }
  }

  if (lineX) {
    guides.lines.push(
      canvasHeight > 0
        ? { x1: lineX.target, x2: lineX.target, y1: 0, y2: canvasHeight }
        : {
            x1: lineX.target,
            x2: lineX.target,
            y1: Math.min(bounds.top, lineX.span[0]),
            y2: Math.max(bounds.bottom, lineX.span[1]),
          },
    );
  }
  if (lineY) {
    guides.lines.push(
      canvasWidth > 0
        ? { x1: 0, x2: canvasWidth, y1: lineY.target, y2: lineY.target }
        : {
            x1: Math.min(bounds.left, lineY.span[0]),
            x2: Math.max(bounds.right, lineY.span[1]),
            y1: lineY.target,
            y2: lineY.target,
          },
    );
  }

  if (adjustedX !== originLeft) {
    const movedCenterX = bounds.centerX + (adjustedX - originLeft);
    if (Math.abs(movedCenterX - CENTER_X) >= snapThreshold) {
      guides.vertical = false;
    }
  }
  if (adjustedY !== originTop && horizontalCenterY !== null) {
    const movedCenterY = bounds.centerY + (adjustedY - originTop);
    if (Math.abs(movedCenterY - horizontalCenterY) >= snapThreshold) {
      guides.horizontal = false;
      guides.horizontalCenterY = null;
    }
  }

  return { left: adjustedX, top: adjustedY };
}

type RotationInfo = { angle: number; x: number; y: number };

function isTransformUnchanged(
  storeObj: SerializedObject | undefined,
  obj: fabric.FabricObject,
  section: CardSection,
): boolean {
  if (!storeObj) return false;
  const newLeft = obj.left;
  const newTop = toStoreTop(obj.top, section);
  const newScaleX = obj.scaleX;
  const newScaleY = obj.scaleY;
  const newAngle = obj.angle;
  const newWidth = obj instanceof fabric.Textbox ? obj.width : undefined;

  const posUnchanged =
    Math.abs(newLeft - storeObj.props.left) < 0.5 &&
    Math.abs(newTop - storeObj.props.top) < 0.5;
  const scaleUnchanged =
    Math.abs(newScaleX - (storeObj.props.scaleX ?? 1)) < 0.005 &&
    Math.abs(newScaleY - (storeObj.props.scaleY ?? 1)) < 0.005;
  const angleUnchanged = Math.abs(newAngle - (storeObj.props.angle ?? 0)) < 0.5;
  const widthUnchanged =
    newWidth === undefined ||
    Math.abs(
      newWidth - ("width" in storeObj.props ? (storeObj.props.width ?? 0) : 0),
    ) < 0.5;

  return posUnchanged && scaleUnchanged && angleUnchanged && widthUnchanged;
}

function buildObjectUpdate(
  obj: fabric.FabricObject,
  section: CardSection,
): Record<string, unknown> {
  const updates: Record<string, unknown> = {
    angle: obj.angle,
    flipX: obj.flipX === true,
    flipY: obj.flipY === true,
    left: obj.left,
    opacity: obj.opacity,
    top: toStoreTop(obj.top, section),
  };
  updates.scaleX = obj.scaleX;
  updates.scaleY = obj.scaleY;
  const type = shapeTypeOf(obj);
  if (type)
    Object.assign(
      updates,
      normalize[type](obj, {
        scaleX: obj.scaleX,
        scaleY: obj.scaleY,
      }),
    );
  return updates;
}

type CenterGuides = Pick<
  SnapGuides,
  "horizontal" | "horizontalCenterY" | "vertical"
>;

function snapToCenter(
  obj: fabric.FabricObject,
  horizontalCenterY: number | null,
  guides: CenterGuides,
  zoom = 1,
) {
  const safeZoom = effectiveZoom(zoom);
  const snapThreshold = SNAP_THRESHOLD / safeZoom;
  const breakThreshold = SNAP_BREAK_THRESHOLD / safeZoom;
  const center = obj.getCenterPoint();
  const distX = Math.abs(center.x - CENTER_X);

  if (distX < snapThreshold) {
    obj.set({ left: obj.left + (CENTER_X - center.x) });
    obj.setCoords();
    guides.vertical = true;
  } else if (guides.vertical && distX > breakThreshold) {
    guides.vertical = false;
  }

  if (horizontalCenterY === null) {
    guides.horizontal = false;
    guides.horizontalCenterY = null;
    return;
  }
  const distY = Math.abs(center.y - horizontalCenterY);
  if (distY < snapThreshold) {
    obj.set({ top: obj.top + (horizontalCenterY - center.y) });
    obj.setCoords();
    guides.horizontal = true;
    guides.horizontalCenterY = horizontalCenterY;
  } else if (guides.horizontal && distY > breakThreshold) {
    guides.horizontal = false;
    guides.horizontalCenterY = null;
  }
}

const SIZE_BADGE_TEXT = "#ffffff";
const SIZE_BADGE_SNAPPED = "#8ef0e8";

type SizeBadgePart = { color: string; text: string };

function sizeBadgeParts(badge: NonNullable<SizeBadge>): SizeBadgePart[] {
  return [
    {
      color: badge.snappedWidth ? SIZE_BADGE_SNAPPED : SIZE_BADGE_TEXT,
      text: `${Math.round(badge.width)}`,
    },
    { color: SIZE_BADGE_TEXT, text: " × " },
    {
      color: badge.snappedHeight ? SIZE_BADGE_SNAPPED : SIZE_BADGE_TEXT,
      text: `${Math.round(badge.height)}`,
    },
  ];
}

export type SizeBadge = {
  height: number;
  snappedHeight: boolean;
  snappedWidth: boolean;
  width: number;
  x: number;
  y: number;
} | null;

type SizeSnapResult = {
  snappedHeight: boolean;
  snappedWidth: boolean;
};

type ResizeTransform = Pick<
  fabric.Transform,
  "originX" | "originY" | "corner"
> &
  Partial<Pick<fabric.Transform, "action">>;

const RESIZE_HANDLES = new Map<string, readonly [number, number]>([
  ["tl", [0, 0]],
  ["tr", [1, 1]],
  ["br", [2, 2]],
  ["bl", [3, 3]],
  ["mt", [0, 1]],
  ["mr", [1, 2]],
  ["mb", [2, 3]],
  ["ml", [3, 0]],
]);

function snapResizeToPeers(
  obj: fabric.FabricObject,
  peers: fabric.FabricObject[],
  guides: SnapGuides,
  transform: ResizeTransform | undefined,
  opts?: PeerSnapOptions,
  commit = false,
): SizeSnapResult {
  const result = { snappedHeight: false, snappedWidth: false };
  const handle = transform && RESIZE_HANDLES.get(transform.corner);
  if (!transform || !handle) return result;

  const [first, second] = handle;
  const corner = first === second;
  const widthHandle = transform.corner === "ml" || transform.corner === "mr";
  const textbox =
    transform.action === "resizing" && obj instanceof fabric.Textbox
      ? obj
      : null;
  const uniform = corner;
  const fixed = obj.getPointByOrigin(transform.originX, transform.originY);
  obj.setCoords();
  const coords = obj.getCoords();
  const from = coords[first];
  const to = coords[second];
  const position = from.midPointFrom(to);
  const delta = position.subtract(fixed);
  const sideAxis = Math.abs(delta.x) >= Math.abs(delta.y) ? "x" : "y";
  const threshold = RESIZE_SNAP_THRESHOLD / effectiveZoom(opts?.zoom);

  type Candidate = {
    axis: "x" | "y";
    distance: number;
    factor: number;
    line: SnapGuides["lines"][number];
  };
  let edge: Candidate | undefined;
  let size: Candidate | undefined;
  const bounds = getSceneBounds(obj);
  for (const peer of peers) {
    if (peer === obj) continue;
    const other = getSceneBounds(peer);
    for (const axis of ["x", "y"] as const) {
      if ((!corner && axis !== sideAxis) || Math.abs(delta[axis]) < 1e-6)
        continue;
      const horizontal = axis === "x";
      const start = horizontal ? other.left : other.top;
      const end = horizontal ? other.right : other.bottom;
      const spanStart = horizontal ? other.top : other.left;
      const spanEnd = horizontal ? other.bottom : other.right;
      const lineAt = (value: number) =>
        horizontal
          ? { x1: value, x2: value, y1: spanStart, y2: spanEnd }
          : { x1: spanStart, x2: spanEnd, y1: value, y2: value };
      const allowed = (factor: number) =>
        factor > 0 &&
        Math.abs(factor - 1) * Math.hypot(delta.x, delta.y) <= threshold &&
        (!textbox || textbox.width * factor >= textbox.getMinWidth());

      for (const target of [start, end]) {
        const distance = Math.abs(target - position[axis]);
        const factor = (target - fixed[axis]) / delta[axis];
        if ((!edge || distance < edge.distance) && allowed(factor)) {
          edge = { axis, distance, factor, line: lineAt(target) };
        }
      }

      const aligned = Math.abs(delta[horizontal ? "y" : "x"]) < 1e-6;
      if (!uniform && !aligned) continue;
      const current = horizontal
        ? bounds.right - bounds.left
        : bounds.bottom - bounds.top;
      if (current <= 0) continue;
      const distance = Math.abs(end - start - current);
      const factor = (end - start) / current;
      if (
        distance <= threshold &&
        (!size || distance < size.distance) &&
        allowed(factor)
      ) {
        size = { axis, distance, factor, line: lineAt((start + end) / 2) };
      }
    }
  }

  const candidate = edge ?? size;
  if (!candidate) return result;
  guides.lines.push(candidate.line);
  result.snappedWidth = corner ? candidate.axis === "x" : widthHandle;
  result.snappedHeight = !result.snappedWidth;
  if (!commit) return result;

  const fixedRelative = obj.getPositionByOrigin(
    transform.originX,
    transform.originY,
  );
  const { factor } = candidate;
  if (textbox) {
    obj.set("width", textbox.width * factor);
  } else {
    obj.set({
      scaleX: obj.scaleX * (uniform || widthHandle ? factor : 1),
      scaleY: obj.scaleY * (uniform || !widthHandle ? factor : 1),
    });
  }
  obj.setPositionByOrigin(fixedRelative, transform.originX, transform.originY);
  obj.setCoords();
  return result;
}

function drawLockBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.setLineDash([]);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#173a40";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, 24, 24, 5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 12, y + 9, 4, Math.PI, 0);
  ctx.lineTo(x + 16, y + 12);
  ctx.moveTo(x + 8, y + 12);
  ctx.lineTo(x + 8, y + 9);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 11, 12, 9, 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 14);
  ctx.lineTo(x + 12, y + 17);
  ctx.stroke();
  ctx.restore();
}

function drawOverlay(
  ctx: CanvasRenderingContext2D,
  canvasHeight: number,
  guides: SnapGuides,
  rotationInfo: RotationInfo | null,
  sizeBadge: SizeBadge,
  hoveredObj: fabric.FabricObject | null,
  viewport: readonly [number, number, number, number, number, number],
  lockedObjects: readonly fabric.FabricObject[],
) {
  const h = canvasHeight;

  ctx.save();
  applyOverlayViewport(ctx, viewport);

  if (guides.vertical) {
    drawDashedLine(ctx, CENTER_X + 0.5, 0, CENTER_X + 0.5, h, LAGOON);
  }

  if (guides.horizontal && guides.horizontalCenterY !== null) {
    const y = guides.horizontalCenterY + 0.5;
    drawDashedLine(ctx, 0, y, CANVAS_WIDTH, y, LAGOON);
  }

  if (guides.lines.length > 0) {
    for (const line of guides.lines) {
      drawDashedLine(ctx, line.x1, line.y1, line.x2, line.y2, LAGOON_SOFT);
    }
  }

  if (rotationInfo) {
    ctx.save();
    const text = `${rotationInfo.angle}°`;
    ctx.font = "bold 11px Manrope, sans-serif";
    const metrics = ctx.measureText(text);
    const padX = 8;
    const padY = 4;
    const boxW = metrics.width + padX * 2;
    const boxH = 14 + padY * 2;
    const bx = rotationInfo.x - boxW / 2;
    const by = rotationInfo.y - boxH / 2;

    ctx.fillStyle = "rgba(23, 58, 64, 0.9)";
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 4);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, rotationInfo.x, rotationInfo.y);
    ctx.restore();
  }

  if (sizeBadge) {
    ctx.save();
    const parts = sizeBadgeParts(sizeBadge);
    ctx.font = "bold 11px Manrope, sans-serif";
    const widths = parts.map((part) => ctx.measureText(part.text).width);
    const padX = 8;
    const padY = 4;
    const boxW = widths.reduce((sum, width) => sum + width, 0) + padX * 2;
    const boxH = 14 + padY * 2;
    const bx = sizeBadge.x - boxW / 2;
    const by = sizeBadge.y - boxH / 2;

    ctx.fillStyle = "rgba(23, 58, 64, 0.9)";
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 4);
    ctx.fill();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    let cursor = bx + padX;
    for (const [index, part] of parts.entries()) {
      ctx.fillStyle = part.color;
      ctx.fillText(part.text, cursor, sizeBadge.y);
      cursor += widths[index] ?? 0;
    }
    ctx.restore();
  }

  if (hoveredObj) {
    ctx.save();
    const [first, ...corners] = hoveredObj.getCoords();
    ctx.strokeStyle = LAGOON_HOVER;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (const corner of corners) ctx.lineTo(corner.x, corner.y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  for (const object of lockedObjects) {
    const bounds = object.getBoundingRect();
    if (
      bounds.left + bounds.width <= 0 ||
      bounds.left >= CANVAS_WIDTH ||
      bounds.top + bounds.height <= 0 ||
      bounds.top >= canvasHeight
    )
      continue;
    const x = Math.max(
      2,
      Math.min(CANVAS_WIDTH - 26, bounds.left + bounds.width - 12),
    );
    const y = Math.max(2, bounds.top - 26);
    drawLockBadge(ctx, x, y);
  }

  ctx.restore();
}

export function bakeGroupChildren(
  g: fabric.Group,
  section: CardSection,
  existingChildren: SerializedObject[],
  parentScaleX = 1,
  parentScaleY = 1,
): SerializedObject[] | null {
  const prevById = new Map<string, SerializedObject>();
  for (const c of existingChildren) prevById.set(c.id, c);
  const groupScaleX = g.scaleX * parentScaleX;
  const groupScaleY = g.scaleY * parentScaleY;
  const baked = g.getObjects().map((child) => {
    const type = shapeTypeOf(child);
    const relXY = child.getRelativeXY();
    const xy = child.group
      ? relXY.transform(child.group.calcTransformMatrix())
      : relXY;
    const absScaleX = child.scaleX * groupScaleX;
    const absScaleY = child.scaleY * groupScaleY;
    const rawId: unknown = child.get("data-id");
    const id = typeof rawId === "string" ? rawId : "";
    const prev = prevById.get(id);
    if (!prev) return null;
    const prevProps = prev.props;
    const baseCandidate: Record<string, unknown> = {
      ...prevProps,
      angle: child.getTotalAngle(),
      left: xy.x,
      opacity: child.opacity,
      top: toStoreTop(xy.y, section),
      type: type ?? OBJECT_TYPES.rect,
    };
    if (child instanceof fabric.Group) {
      if (prevProps.type !== OBJECT_TYPES.group) return null;
      const children = bakeGroupChildren(
        child,
        section,
        prevProps.children,
        groupScaleX,
        groupScaleY,
      );
      if (!children) return null;
      const br = child.getBoundingRect();
      const groupCandidate: Record<string, unknown> = {
        ...baseCandidate,
        angle: 0,
        children,
        height: br.height,
        left: br.left,
        scaleX: 1,
        scaleY: 1,
        top: toStoreTop(br.top, section),
        type: OBJECT_TYPES.group,
        width: br.width,
      };
      if (isGroupObjectProps(groupCandidate)) {
        return { id, name: prev.name, props: groupCandidate };
      }
      return {
        id,
        name: prev.name,
        props: {
          angle: 0,
          children,
          height: br.height,
          left: br.left,
          opacity: 1,
          scaleX: 1,
          scaleY: 1,
          top: toStoreTop(br.top, section),
          type: OBJECT_TYPES.group,
          width: br.width,
        } satisfies GroupObjectProps,
      };
    }
    switch (type) {
      case OBJECT_TYPES.rect:
      case OBJECT_TYPES.triangle: {
        const candidate: Record<string, unknown> = {
          ...baseCandidate,
          ...bakeShapeScale(
            type,
            { height: child.height, width: child.width },
            absScaleX,
            absScaleY,
          ),
        };
        if (isObjectProps(candidate)) {
          return { id, name: prev.name, props: candidate };
        }
        return {
          id,
          name: prev.name,
          props: {
            fill: "#000000",
            height: child.height,
            left: xy.x,
            opacity: 1,
            top: toStoreTop(xy.y, section),
            type,
            width: child.width,
          } satisfies ObjectProps,
        };
      }
      case OBJECT_TYPES.circle: {
        const circle = child instanceof fabric.Circle ? child : null;
        const radius = circle ? circle.radius : 0;
        const candidate: Record<string, unknown> = {
          ...baseCandidate,
          ...bakeShapeScale(type, { radius }, absScaleX, absScaleY),
        };
        if (isObjectProps(candidate)) {
          return { id, name: prev.name, props: candidate };
        }
        return {
          id,
          name: prev.name,
          props: {
            fill: "#000000",
            left: xy.x,
            radius,
            top: toStoreTop(xy.y, section),
            type: OBJECT_TYPES.circle,
          } satisfies ObjectProps,
        };
      }
      case OBJECT_TYPES.ellipse: {
        const ellipse = child instanceof fabric.Ellipse ? child : null;
        const rx = ellipse ? ellipse.rx : 0;
        const ry = ellipse ? ellipse.ry : 0;
        const candidate: Record<string, unknown> = {
          ...baseCandidate,
          ...bakeShapeScale(type, { rx, ry }, absScaleX, absScaleY),
        };
        if (isObjectProps(candidate)) {
          return { id, name: prev.name, props: candidate };
        }
        return {
          id,
          name: prev.name,
          props: {
            fill: "#000000",
            left: xy.x,
            rx,
            ry,
            top: toStoreTop(xy.y, section),
            type: OBJECT_TYPES.ellipse,
          } satisfies ObjectProps,
        };
      }
      case OBJECT_TYPES.group:
      case OBJECT_TYPES.element:
      case OBJECT_TYPES.image:
      case OBJECT_TYPES.line:
      case OBJECT_TYPES.stroke:
      case OBJECT_TYPES.text: {
        const widthProps =
          type === OBJECT_TYPES.text && child instanceof fabric.Textbox
            ? { width: child.width }
            : {};
        const candidate: Record<string, unknown> = {
          ...baseCandidate,
          ...widthProps,
          scaleX: absScaleX,
          scaleY: absScaleY,
        };
        if (isObjectProps(candidate)) {
          return { id, name: prev.name, props: candidate };
        }
        return {
          id,
          name: prev.name,
          props: {
            fill: "#000000",
            fontFamily: "Playfair Display",
            fontSize: 16,
            fontWeight: "normal",
            left: xy.x,
            text: "",
            textAlign: "left",
            top: toStoreTop(xy.y, section),
            type: OBJECT_TYPES.text,
          } satisfies ObjectProps,
        };
      }
      case null: {
        return {
          id,
          name: prev.name,
          props: {
            angle: 0,
            fill: "#000000",
            fontFamily: "Playfair Display",
            fontSize: 16,
            fontWeight: "normal",
            left: xy.x,
            text: "",
            textAlign: "left",
            top: toStoreTop(xy.y, section),
            type: OBJECT_TYPES.text,
          } satisfies ObjectProps,
        };
      }
    }
  });
  const valid = baked.filter(
    (entry): entry is SerializedObject => entry !== null,
  );
  return valid.length === baked.length ? valid : null;
}

export {
  buildObjectUpdate,
  createFabricObject,
  drawLockBadge,
  drawOverlay,
  getSceneBounds,
  isTransformUnchanged,
  snapResizeToPeers,
  snapToCenter,
  snapToPeers,
};

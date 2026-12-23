import * as fabric from "fabric";
import type { ObjectType, SerializedObject } from "./canvas.zod";
import { OBJECT_TYPES } from "./canvas.zod";

declare module "fabric" {
  interface StaticCanvasEvents {
    "editor:reconciled": { target: fabric.StaticCanvas };
  }
}

const COUNTDOWN_PLACEHOLDER = "00 : 00 : 00 : 00";

export function formatCountdown(
  eventDate: Date | string | number | null | undefined,
  now: Date = new Date(),
): string {
  const target = eventDate == null ? null : new Date(eventDate).getTime();
  const current = now.getTime();
  if (target == null || !Number.isFinite(target) || !Number.isFinite(current))
    return COUNTDOWN_PLACEHOLDER;
  const totalSeconds = Math.max(0, Math.floor((target - current) / 1000));
  const totalHours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(totalHours / 24))} : ${pad(totalHours % 24)} : ${pad(minutes)} : ${pad(seconds)}`;
}

export function isCountdownTextProps(props: {
  type?: ObjectType | undefined;
  countdown?: boolean | undefined;
}): boolean {
  return props.type === OBJECT_TYPES.text && props.countdown === true;
}

export const COUNTDOWN_DATA_KEY = "data-countdown";

export function hasCountdownObject(obj: fabric.FabricObject): boolean {
  return (
    obj.get(COUNTDOWN_DATA_KEY) === true ||
    (obj instanceof fabric.Group && obj.getObjects().some(hasCountdownObject))
  );
}

export function hasCountdownProps(obj: SerializedObject): boolean {
  return (
    isCountdownTextProps(obj.props) ||
    (obj.props.type === OBJECT_TYPES.group &&
      obj.props.children.some(hasCountdownProps))
  );
}

function updateCountdownCanvas(
  canvas: fabric.Canvas | fabric.StaticCanvas | null,
  eventDate: Date | string | null | undefined,
): void {
  if (!canvas || canvas.disposed || canvas.destroyed) return;
  const text = formatCountdown(eventDate);
  const update = (obj: fabric.FabricObject): boolean => {
    if (obj instanceof fabric.Group) {
      const changed = obj.getObjects().map(update).some(Boolean);
      if (changed) {
        obj.triggerLayout();
        obj.setCoords();
      }
      return changed;
    }
    if (
      obj.get(COUNTDOWN_DATA_KEY) !== true ||
      !(obj instanceof fabric.Textbox) ||
      obj.text === text
    )
      return false;
    obj.set({ text });
    obj.initDimensions();
    obj.setCoords();
    return true;
  };
  if (canvas.getObjects().map(update).some(Boolean)) canvas.requestRenderAll();
}

export function startCountdownTicker(
  canvases: (fabric.Canvas | fabric.StaticCanvas | null)[],
  eventDate: Date | string | null | undefined,
): () => void {
  const active = [
    ...new Set(
      canvases.filter(
        (canvas): canvas is fabric.Canvas | fabric.StaticCanvas =>
          canvas !== null,
      ),
    ),
  ];
  const target = eventDate == null ? Number.NaN : new Date(eventDate).getTime();
  let stopped = false;
  let updating = false;
  let interval: ReturnType<typeof setInterval> | undefined;
  const tick = () => {
    if (stopped || updating) return;
    updating = true;
    try {
      for (const canvas of active) updateCountdownCanvas(canvas, eventDate);
      const running =
        Number.isFinite(target) &&
        target > Date.now() &&
        active.some(
          (canvas) =>
            !canvas.disposed &&
            !canvas.destroyed &&
            canvas.getObjects().some(hasCountdownObject),
        );
      if (running && interval === undefined) interval = setInterval(tick, 1000);
      if (!running && interval !== undefined) {
        clearInterval(interval);
        interval = undefined;
      }
    } finally {
      updating = false;
    }
  };
  for (const canvas of active) {
    canvas.on("object:added", tick);
    canvas.on("object:removed", tick);
    canvas.on("object:layout:after", tick);
    canvas.on("editor:reconciled", tick);
  }
  tick();
  return () => {
    stopped = true;
    if (interval !== undefined) clearInterval(interval);
    for (const canvas of active) {
      canvas.off("object:added", tick);
      canvas.off("object:removed", tick);
      canvas.off("object:layout:after", tick);
      canvas.off("editor:reconciled", tick);
    }
  };
}

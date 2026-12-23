import type * as fabric from "fabric";
import { useEffect } from "react";
import { startCountdownTicker } from "../../../lib/canvas/countdown";

export function useCountdownTicker(
  canvas: fabric.Canvas | null,
  eventDate: Date | string | null | undefined,
  hasCountdown: boolean,
) {
  useEffect(() => {
    if (!canvas || !hasCountdown) return;
    return startCountdownTicker([canvas], eventDate);
  }, [canvas, eventDate, hasCountdown]);
}

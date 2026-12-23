type NudgeDirection = "ArrowDown" | "ArrowLeft" | "ArrowRight" | "ArrowUp";

export function nudgePosition(
  left: number,
  top: number,
  direction: NudgeDirection,
  distance: number,
): { left: number; top: number } {
  switch (direction) {
    case "ArrowUp":
      return { left, top: top - distance };
    case "ArrowDown":
      return { left, top: top + distance };
    case "ArrowLeft":
      return { left: left - distance, top };
    case "ArrowRight":
      return { left: left + distance, top };
  }
}

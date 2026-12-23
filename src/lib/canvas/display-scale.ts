import { CANVAS_WIDTH } from "./layout";

export function displayScaleForWidth(width: number): number {
  return width > 0 ? width / CANVAS_WIDTH : 1;
}

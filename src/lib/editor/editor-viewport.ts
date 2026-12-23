import { displayScaleForWidth } from "../canvas/display-scale";

let editorViewport: HTMLElement | null = null;
let revealSelection: ((id: string) => void) | null = null;

export function setEditorViewport(element: HTMLElement | null): void {
  editorViewport = element;
}

export function setEditorSelectionReveal(
  reveal: ((id: string) => void) | null,
): void {
  revealSelection = reveal;
}

export function revealEditorSelection(id: string): void {
  revealSelection?.(id);
}

function prefersReducedMotion(): boolean {
  if (typeof globalThis.matchMedia !== "function") return false;
  return globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function viewportMetrics(viewport: HTMLElement) {
  const width =
    viewport
      .querySelector("[data-editor-canvas-column]")
      ?.getBoundingClientRect().width ?? 0;
  const scale = displayScaleForWidth(width);
  let offset = 0;
  let height = viewport.clientHeight;
  const visual = window.visualViewport;
  if (visual && visual.height > 0) {
    const top = viewport.getBoundingClientRect().top;
    offset = Math.min(height, Math.max(0, visual.offsetTop - top));
    const bottom = Math.min(
      height,
      Math.max(0, visual.offsetTop + visual.height - top),
    );
    height = Math.max(0, bottom - offset);
  }
  const origin =
    Number(
      viewport.querySelector<HTMLElement>("[data-editor-workspace-top]")
        ?.dataset.editorWorkspaceTop ?? 0,
    ) * scale;
  return { scale, offset, height, origin };
}

export function getEditorViewportCenterY(fallback: number): number {
  const viewport = editorViewport;
  if (!viewport || viewport.clientHeight <= 0) return fallback;
  const metrics = viewportMetrics(viewport);
  return metrics.height > 0
    ? (viewport.scrollTop +
        metrics.offset +
        metrics.height / 2 -
        metrics.origin) /
        metrics.scale
    : fallback;
}

export function revealEditorObject(top: number, height: number): void {
  const viewport = editorViewport;
  if (!viewport || viewport.clientHeight <= 0) return;
  const metrics = viewportMetrics(viewport);
  if (metrics.height <= 0) return;
  const viewportTop =
    (viewport.scrollTop + metrics.offset - metrics.origin) / metrics.scale;
  const viewportBottom = viewportTop + metrics.height / metrics.scale;
  if (top >= viewportTop && top + height <= viewportBottom) return;
  viewport.scrollTo({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    top: Math.max(
      0,
      (top + height / 2) * metrics.scale +
        metrics.origin -
        metrics.offset -
        metrics.height / 2,
    ),
  });
}

export function focusEditorViewport(): void {
  editorViewport?.focus({ preventScroll: true });
}

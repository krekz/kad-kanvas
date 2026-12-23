import { useLayoutEffect } from "react";
import { useEditorCanvasRuntimeStore } from "../../stores/editor-canvas-runtime-store";

/* CSS zoom resizes the rendered box without firing ResizeObserver; re-measure on zoom change. */
export function useCanvasCenterVar() {
  const zoom = useEditorCanvasRuntimeStore((state) => state.zoom);

  useLayoutEffect(() => {
    const rootEl = document.documentElement;
    let raf = 0;
    let retryRaf = 0;
    let scroller: Element | null = null;

    const measure = () => {
      const column = document.querySelector<HTMLElement>(
        "[data-editor-canvas-column]",
      );
      if (!column) return;
      const rect = column.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      rootEl.style.setProperty("--card-canvas-center", `${center}px`);
      rootEl.style.setProperty("--card-canvas-zoom", `${rect.width / 448}`);
    };

    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };

    const observer = new ResizeObserver(update);

    const syncColumn = document.querySelector<HTMLElement>(
      "[data-editor-canvas-column]",
    );
    const syncScroller = document.querySelector("#canvas-scroll-container");
    scroller = syncScroller;
    if (syncColumn) observer.observe(syncColumn);
    if (syncColumn?.parentElement) observer.observe(syncColumn.parentElement);
    if (scroller) {
      observer.observe(scroller);
      scroller.addEventListener("scroll", update, { passive: true });
    }
    update();

    const deadline = performance.now() + 3000;
    const retryUntilMounted = () => {
      const column = document.querySelector<HTMLElement>(
        "[data-editor-canvas-column]",
      );
      const nextScroller = document.querySelector("#canvas-scroll-container");
      if (scroller && scroller !== nextScroller) {
        scroller.removeEventListener("scroll", update);
      }
      scroller = nextScroller;
      if (column) observer.observe(column);
      if (column?.parentElement) observer.observe(column.parentElement);
      if (scroller) {
        observer.observe(scroller);
        scroller.addEventListener("scroll", update, { passive: true });
      }
      update();
      if (performance.now() < deadline) {
        retryRaf = requestAnimationFrame(retryUntilMounted);
      }
    };
    retryRaf = requestAnimationFrame(retryUntilMounted);
    window.addEventListener("resize", update);

    return () => {
      cancelAnimationFrame(retryRaf);
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", update);
      scroller?.removeEventListener("scroll", update);
      rootEl.style.removeProperty("--card-canvas-center");
      rootEl.style.removeProperty("--card-canvas-zoom");
    };
  }, [zoom]);
}

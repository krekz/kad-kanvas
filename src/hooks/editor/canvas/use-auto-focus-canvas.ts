import { useEffect, useRef } from "react";
import {
  CARD_SECTIONS,
  type CardSection,
} from "../../../lib/editor/editor-canvas-schema";
import { useEditorCanvasStore } from "../../../stores/editor-canvas-store";

function getViewportCoverage(el: HTMLElement, sc: HTMLElement): number {
  const scRect = sc.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  const visible =
    Math.min(rect.bottom, scRect.bottom) - Math.max(rect.top, scRect.top);
  const clamped = Math.max(0, visible);
  const denom = Math.min(scRect.height, rect.height) || 1;
  return clamped / denom;
}

function shouldSelect(
  next: CardSection,
  frontCov: number,
  contentCov: number,
  active: CardSection,
): CardSection | null {
  if (next === CARD_SECTIONS.content && contentCov >= 0.9)
    return CARD_SECTIONS.content;
  if (next === CARD_SECTIONS.front && frontCov >= 0.9)
    return CARD_SECTIONS.front;
  if (active === CARD_SECTIONS.content && contentCov < 0.75 && frontCov >= 0.75)
    return CARD_SECTIONS.front;
  if (active === CARD_SECTIONS.front && frontCov < 0.75 && contentCov >= 0.75)
    return CARD_SECTIONS.content;
  return null;
}

type Args = {
  contentSectionRef: React.RefObject<HTMLElement | null>;
  frontSectionRef: React.RefObject<HTMLElement | null>;
  scrollContainerRef: React.RefObject<HTMLElement | null>;
};

export function useAutoFocusCanvas({
  contentSectionRef,
  frontSectionRef,
  scrollContainerRef,
}: Args) {
  const setActiveSection = useEditorCanvasStore((s) => s.setActiveSection);
  const objects = useEditorCanvasStore((s) => s.objects);
  const manualUntilRef = useRef(0);
  const viewportScrollRef = useRef(false);
  const programmaticUntilRef = useRef(0);
  const debounceRef = useRef<number | null>(null);
  const prevLengthRef = useRef(objects.length);

  useEffect(() => {
    if (prevLengthRef.current !== 0 && objects.length > prevLengthRef.current)
      programmaticUntilRef.current = Date.now() + 800;
    prevLengthRef.current = objects.length;
  }, [objects.length]);

  useEffect(() => {
    const onManual = () => {
      manualUntilRef.current = Date.now() + 1500;
      viewportScrollRef.current = false;
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
    const sc = scrollContainerRef.current;
    const frontEl = frontSectionRef.current;
    const contentEl = contentSectionRef.current;
    const targets = [sc, frontEl, contentEl].filter(
      (el): el is HTMLElement => el instanceof HTMLElement,
    );
    for (const el of targets) {
      el.addEventListener("mousedown", onManual, { passive: true });
      el.addEventListener("touchstart", onManual, { passive: true });
    }
    const unsubscribe = useEditorCanvasStore.subscribe((state, previous) => {
      if (
        state.selectedObjectId !== previous.selectedObjectId ||
        state.multiSelectedIds !== previous.multiSelectedIds
      )
        onManual();
    });
    return () => {
      unsubscribe();
      for (const el of targets) {
        el.removeEventListener("mousedown", onManual);
        el.removeEventListener("touchstart", onManual);
      }
    };
  }, [contentSectionRef, frontSectionRef, scrollContainerRef]);

  useEffect(() => {
    const sc = scrollContainerRef.current;
    const frontEl = frontSectionRef.current;
    const contentEl = contentSectionRef.current;
    if (!sc || !frontEl || !contentEl) return;
    const schedule = (next: CardSection) => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(() => {
        const fromScroll = viewportScrollRef.current;
        viewportScrollRef.current = false;
        if (
          !fromScroll &&
          (Date.now() < manualUntilRef.current ||
            Date.now() < programmaticUntilRef.current)
        )
          return;
        if (sc.scrollTop <= 32) {
          if (
            useEditorCanvasStore.getState().activeSection !==
            CARD_SECTIONS.front
          )
            setActiveSection(CARD_SECTIONS.front);
          return;
        }
        const decision = shouldSelect(
          next,
          getViewportCoverage(frontEl, sc),
          getViewportCoverage(contentEl, sc),
          useEditorCanvasStore.getState().activeSection,
        );
        if (decision) setActiveSection(decision satisfies CardSection);
      }, 120);
    };
    const evaluate = () => {
      if (sc.scrollTop <= 32) {
        schedule(CARD_SECTIONS.front);
        return;
      }
      const fc = getViewportCoverage(frontEl, sc),
        cc = getViewportCoverage(contentEl, sc);
      const active = useEditorCanvasStore.getState().activeSection;
      const decision =
        shouldSelect(CARD_SECTIONS.content, fc, cc, active) ??
        shouldSelect(CARD_SECTIONS.front, fc, cc, active);
      if (decision) schedule(decision);
    };
    const onScroll = () => {
      viewportScrollRef.current = true;
      evaluate();
    };
    sc.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(() => evaluate());
    ro.observe(frontEl);
    ro.observe(contentEl);
    const raf = requestAnimationFrame(() => evaluate());
    return () => {
      sc.removeEventListener("scroll", onScroll);
      ro.disconnect();
      cancelAnimationFrame(raf);
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [
    contentSectionRef,
    frontSectionRef,
    scrollContainerRef,
    setActiveSection,
  ]);
}

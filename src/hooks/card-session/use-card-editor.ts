import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CardEditorDetail } from "@/lib/api/queries";
import {
  adoptDraftVersion,
  isCanvasInvalid,
  isDraftConflict,
  putCardCanvas,
  invalidateQueries,
  setDraftVersion,
} from "@/lib/api/queries";
import { toCanvasSnapshot, writeCanvasState } from "@/lib/editor/sync-card";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";
import { useEditorSaveStore } from "@/stores/editor-save-store";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";

function subscribeOnline(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function useCardHydration(card: CardEditorDetail | undefined): boolean {
  const loadedCardId = useEditorCanvasStore((s) => s.loadedCardId);
  useEffect(() => {
    if (!card) return;
    setDraftVersion(card.id, card.draftVersion);
    if (useEditorCanvasStore.getState().loadedCardId === card.id) return;
    writeCanvasState(card.canvasData, card.id);
    useEditorSaveStore.setState({
      isDirty: false,
      saveStatus: "saved",
      conflict: false,
      canvasInvalid: false,
    });
  }, [card]);
  return !!card && loadedCardId === card.id;
}

export function lockForConflict(): void {
  useEditorSaveStore.setState({
    conflict: true,
    saveStatus: "error",
  });
}

export function useAutosave({
  enabled = true,
  cardId,
}: {
  enabled?: boolean;
  cardId: string;
}) {
  const queryClient = useQueryClient();
  const offline = !useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
  const [dirty, setDirty] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxWaitRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyRef = useRef(false);
  const flushRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const doSaveRef = useRef<(() => Promise<void>) | null>(null);

  const [prevCardId, setPrevCardId] = useState(cardId);
  if (prevCardId !== cardId) {
    setPrevCardId(cardId);
    setDirty(false);
  }

  useEffect(() => {
    dirtyRef.current = false;
    useEditorSaveStore.setState({
      isDirty: false,
      saveStatus: "saved",
      conflict: false,
      canvasInvalid: false,
    });
  }, [cardId]);

  useEffect(() => {
    if (!enabled || !cardId) return;
    let cancelled = false;

    const doSave = async (): Promise<void> => {
      if (cancelled || !dirtyRef.current) return;
      if (useEditorSaveStore.getState().conflict) return;
      useEditorSaveStore.setState({ saveStatus: "saving" });
      try {
        const snapshot = toCanvasSnapshot();
        const saved = await putCardCanvas(cardId, snapshot);
        adoptDraftVersion(cardId, saved);
        dirtyRef.current = false;
        setDirty(false);
        useEditorSaveStore.setState({
          isDirty: false,
          saveStatus: "saved",
          canvasInvalid: false,
        });
        invalidateQueries(queryClient, ["card", cardId]);
      } catch (error) {
        if (isDraftConflict(error)) {
          lockForConflict();
        } else if (isCanvasInvalid(error)) {
          useEditorSaveStore.setState({
            saveStatus: "error",
            canvasInvalid: true,
          });
        } else {
          useEditorSaveStore.setState({ saveStatus: "error" });
        }
      }
      if (maxWaitRef.current) {
        clearTimeout(maxWaitRef.current);
        maxWaitRef.current = null;
      }
    };

    doSaveRef.current = doSave;
    flushRef.current = async () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (maxWaitRef.current) {
        clearTimeout(maxWaitRef.current);
        maxWaitRef.current = null;
      }
      if (dirtyRef.current) await doSaveRef.current?.();
      if (useEditorSaveStore.getState().conflict) {
        throw new Error(
          "This card changed elsewhere. Reload the latest draft.",
        );
      }
      if (useEditorSaveStore.getState().canvasInvalid) {
        throw new Error(
          "Canvas data is invalid. Fix the highlighted objects and try again.",
        );
      }
      if (useEditorSaveStore.getState().saveStatus === "error") {
        throw new Error("Draft save failed. Try again.");
      }
    };

    const markDirty = () => {
      if (useEditorSaveStore.getState().conflict) return;
      if (!dirtyRef.current) {
        dirtyRef.current = true;
        setDirty(true);
        useEditorSaveStore.setState({ isDirty: true, saveStatus: "dirty" });
      }
    };

    const schedule = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => void doSave(), 1500);
      if (!maxWaitRef.current) {
        maxWaitRef.current = setTimeout(() => void doSave(), 10000);
      }
    };

    const unsubCanvas = useEditorCanvasStore.subscribe((state, prev) => {
      if (
        state.objects === prev.objects &&
        state.backgroundImage === prev.backgroundImage &&
        state.sections === prev.sections
      )
        return;
      markDirty();
      schedule();
    });
    const unsubNavbar = useNavbarStyleStore.subscribe((state, prev) => {
      if (state === prev) return;
      markDirty();
      schedule();
    });

    const onVisibility = () => {
      if (document.visibilityState === "hidden" && dirtyRef.current)
        void doSave();
    };
    const onOnline = () => {
      if (dirtyRef.current) void doSave();
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      if (maxWaitRef.current) clearTimeout(maxWaitRef.current);
      unsubCanvas();
      unsubNavbar();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (dirtyRef.current) void doSave().catch(() => {});
    };
  }, [enabled, cardId, queryClient]);

  const flush = async () => flushRef.current();
  return { offline, dirty, flush };
}

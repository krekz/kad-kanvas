import { useEffect, useRef } from "react";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export function useBatchedCommit(subject: string) {
  const active = useRef(false);
  useEffect(() => {
    active.current = false;
  }, [subject]);
  return {
    commit: () => {
      active.current = false;
    },
    run: (fn: () => void) => {
      if (active.current) {
        fn();
        return;
      }
      const store = useEditorCanvasStore.getState();
      const before = store.objects;
      store.runHistoryAction(fn);
      active.current = useEditorCanvasStore.getState().objects !== before;
    },
  };
}

export type BatchedCommit = ReturnType<typeof useBatchedCommit>;

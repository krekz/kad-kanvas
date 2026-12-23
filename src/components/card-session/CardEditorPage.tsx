import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CardEditorCanvas as Canvas } from "./CardEditorCanvas";
import { SectionAppearanceControls } from "@/components/editor/properties/SectionAppearanceControls";
import { MobileEditorBar } from "@/components/editor/shell/mobile/MobileEditorBar";
import { Toolbar } from "@/components/editor/toolbar/Toolbar";
import { PublishBar } from "@/components/editor/toolbar/PublishBar";
import { CardSettingsDialog } from "@/components/editor/card-settings/CardSettingsDialog";
import { Button } from "@/components/ui/button";
import { writeCanvasState } from "@/lib/editor/sync-card";
import {
  useAutosave,
  useCardHydration,
} from "@/hooks/card-session/use-card-editor";
import { useKeybind } from "@/hooks/editor/use-keybind";
import { useCanvasImageDrop } from "@/hooks/editor/canvas/use-canvas-image-drop";
import { useMobilePanel } from "@/hooks/editor/use-mobile-panel";
import { EditorSkeleton } from "@/components/editor/shell/EditorSkeleton";
import {
  cardOptions,
  invalidateQueries,
  setDraftVersion,
} from "@/lib/api/queries";
import { useEditorSaveStore } from "@/stores/editor-save-store";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import type { InsertTab } from "@/lib/editor/editor-canvas-schema";

import { PropertyPanel } from "@/components/editor/properties/PropertyPanel";
import { Sidebar } from "@/components/editor/shell/Sidebar";

export function CardEditorPage({
  cardId,
  requestedTab,
}: {
  cardId: string;
  requestedTab: InsertTab | undefined;
}) {
  const queryClient = useQueryClient();
  const { data: card } = useSuspenseQuery(cardOptions(cardId));
  const ready = useCardHydration(card);
  const { offline, flush } = useAutosave({ enabled: ready, cardId });
  const conflict = useEditorSaveStore((s) => s.conflict);
  const canvasInvalid = useEditorSaveStore((s) => s.canvasInvalid);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const effectiveSettingsOpen = settingsOpen && !conflict;

  useEffect(() => {
    useEditorCanvasRuntimeStore.getState().setReadOnly(conflict);
    return () => {
      useEditorCanvasRuntimeStore.getState().setReadOnly(false);
    };
  }, [conflict]);

  const {
    closeMobilePanel,
    mobilePanel,
    sidebarPanel,
    showSidebar,
    showInspector,
    openInsertPanel,
    toggleMobilePanel,
  } = useMobilePanel(requestedTab);

  useKeybind({ enabled: ready && !conflict });
  const { dragActive, busyLabel } = useCanvasImageDrop({
    enabled: ready && !conflict,
  });

  /* Skeleton until hydrated; early canvas mount reconciles the empty store. */
  if (!ready) {
    return <EditorSkeleton />;
  }

  const reloadDraft = async () => {
    try {
      const latest = await queryClient.fetchQuery(cardOptions(card.id));
      setDraftVersion(latest.id, latest.draftVersion);
      writeCanvasState(latest.canvasData, latest.id);
      useEditorSaveStore.setState({
        isDirty: false,
        saveStatus: "saved",
        conflict: false,
        canvasInvalid: false,
      });
      invalidateQueries(queryClient, ["cards"]);
      toast.success("Latest draft loaded");
    } catch {
      toast.error("Could not reload the latest draft");
    }
  };

  return (
    <div
      className="flex h-[100dvh] min-h-[100svh] min-w-0 flex-col overflow-x-clip bg-background font-sans"
      data-editor-shortcuts
    >
      <Toolbar
        cardTitle={card.title}
        publishBar={
          <PublishBar
            card={card}
            flush={flush}
            onOpenSettings={() => {
              if (!conflict) setSettingsOpen(true);
            }}
          />
        }
      />
      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {showSidebar && (
          <Sidebar
            insertTab={requestedTab}
            mobilePanel={sidebarPanel}
            onInsertChange={(tab) => {
              if (tab === undefined) closeMobilePanel();
              else openInsertPanel(tab);
            }}
            onMobileClose={closeMobilePanel}
          />
        )}
        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col pb-16 xl:pb-0">
          <Canvas card={card} />
          <MobileEditorBar
            activePanel={mobilePanel}
            activeTab={requestedTab}
            onInsert={openInsertPanel}
            onToggle={toggleMobilePanel}
          />
        </main>
        {showInspector && (
          <PropertyPanel
            elements
            generalControls={<SectionAppearanceControls />}
            mobileOpen={mobilePanel === "properties"}
            onMobileClose={closeMobilePanel}
          />
        )}
      </div>
      {conflict && (
        <div
          className="flex flex-wrap items-center gap-3 border-t bg-destructive/10 px-4 py-2 text-sm"
          role="alert"
        >
          <p className="min-w-0 flex-1">
            This card changed elsewhere. Reload the latest draft?
          </p>
          <Button onClick={() => void reloadDraft()} size="sm" type="button">
            Reload draft
          </Button>
        </div>
      )}
      {canvasInvalid && !conflict && (
        <div
          aria-live="polite"
          className="border-t bg-destructive/10 px-4 py-2 text-sm text-destructive"
          role="alert"
        >
          Some canvas objects are invalid. Undo or fix them, then save again.
          Publish is blocked until the draft saves cleanly.
        </div>
      )}
      {offline && (
        <div className="border-t bg-card px-4 py-2 text-xs text-muted-foreground">
          <span className="mr-2 inline-block size-1.5 bg-destructive align-middle" />
          Offline. Changes save when connection returns
        </div>
      )}
      {(dragActive || busyLabel) && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-0 z-[60] grid place-items-center bg-foreground/45 backdrop-blur-[2px]"
        >
          <div className="rounded-2xl border border-border bg-card px-6 py-5 text-center shadow-xl">
            <p className="font-serif text-lg font-semibold">
              {busyLabel ?? "Drop images to place them"}
            </p>
            {!busyLabel && (
              <p className="mt-1 text-sm text-muted-foreground">
                They upload to Images and land where you drop them.
              </p>
            )}
          </div>
        </div>
      )}
      <CardSettingsDialog
        card={card}
        onOpenChange={setSettingsOpen}
        open={effectiveSettingsOpen}
      />
    </div>
  );
}

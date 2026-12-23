import { CardDrawer } from "./drawer/CardDrawer";
import { NavbarSheetOverlay } from "./NavbarSheetOverlay";
import { useDrawerFeature } from "@/hooks/invitation/use-drawer-feature";
import { NAVBAR_MODES } from "@/lib/invitation/navigation/navbar-mode";
import { NAVBAR_FEATURES, type NavbarFeature } from "@/lib/types";
import { useNavbarContext } from "./navbar-context";
import { useEditorCanvasRuntimeStore } from "@/stores/editor-canvas-runtime-store";
import { CardNavbarFeatureContent } from "./CardNavbarFeatureContent";

export function CardNavbarDrawer({
  musicEnabled,
  musicUrl,
  onClose,
  onOpenChange,
  openFeature,
}: {
  musicEnabled: boolean;
  musicUrl?: string | null | undefined;
  onClose: () => void;
  onOpenChange: (open: boolean) => void;
  openFeature: NavbarFeature | null;
}) {
  const { mode } = useNavbarContext();
  const readOnly = useEditorCanvasRuntimeStore((s) => s.readOnly);
  const { visibleFeature, clearAfterExit } = useDrawerFeature(openFeature);
  return (
    <>
      <NavbarSheetOverlay
        className={mode === NAVBAR_MODES.edit ? "top-14 z-20" : "z-20"}
        onClose={onClose}
        open={openFeature !== null}
      />
      <CardDrawer
        keepMounted={
          mode === NAVBAR_MODES.view && musicEnabled && Boolean(musicUrl)
        }
        onExited={clearAfterExit}
        onOpenChange={onOpenChange}
        open={openFeature !== null}
        scrollable={
          (visibleFeature === NAVBAR_FEATURES.contact ||
            visibleFeature === NAVBAR_FEATURES.location) &&
          mode === NAVBAR_MODES.edit &&
          !readOnly
        }
      >
        <CardNavbarFeatureContent
          feature={visibleFeature}
          musicEnabled={musicEnabled}
          musicUrl={musicUrl}
        />
      </CardDrawer>
    </>
  );
}

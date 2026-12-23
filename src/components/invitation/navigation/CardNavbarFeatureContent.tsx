import { FeatureContent } from "./FeatureContent";
import { NAVBAR_MODES } from "@/lib/invitation/navigation/navbar-mode";
import { NAVBAR_FEATURES, type NavbarFeature } from "@/lib/types";
import { useNavbarContext } from "./navbar-context";

export function CardNavbarFeatureContent({
  feature,
  musicEnabled,
  musicUrl,
}: {
  feature: NavbarFeature | null;
  musicEnabled: boolean;
  musicUrl?: string | null | undefined;
}) {
  const { mode } = useNavbarContext();
  return (
    <>
      {feature && feature !== NAVBAR_FEATURES.music && (
        <FeatureContent feature={feature} />
      )}
      {feature === NAVBAR_FEATURES.music && mode !== NAVBAR_MODES.view && (
        <FeatureContent feature="music" />
      )}
      {mode === NAVBAR_MODES.view &&
        musicEnabled &&
        (musicUrl || feature === NAVBAR_FEATURES.music) && (
          <div
            aria-hidden={feature !== NAVBAR_FEATURES.music}
            inert={feature !== NAVBAR_FEATURES.music}
            style={{
              height: feature === NAVBAR_FEATURES.music ? "auto" : 0,
              opacity: feature === NAVBAR_FEATURES.music ? 1 : 0,
              overflow: "hidden",
            }}
          >
            <FeatureContent feature="music" />
          </div>
        )}
    </>
  );
}

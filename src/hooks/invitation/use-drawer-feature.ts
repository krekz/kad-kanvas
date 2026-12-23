import { useState } from "react";
import type { NavbarFeature } from "@/lib/types";

export function useDrawerFeature(feature: NavbarFeature | null) {
  const [lastOpenFeature, setLastOpenFeature] = useState(feature);
  if (feature !== null && feature !== lastOpenFeature) {
    setLastOpenFeature(feature);
  }
  return {
    visibleFeature: feature ?? lastOpenFeature,
    clearAfterExit: () => setLastOpenFeature(null),
  };
}

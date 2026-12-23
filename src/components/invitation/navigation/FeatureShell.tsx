import { CardDrawerHeader } from "./drawer/CardDrawerHeader";
import { CardDrawerTitle } from "./drawer/CardDrawerTitle";
import { NAVBAR_FEATURE_PRESENTATION } from "@/lib/editor/navbar-feature-meta";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";
import type { NavbarFeature } from "@/lib/types";

export function FeatureShell({
  feature,
  children,
}: {
  feature: NavbarFeature;
  children: React.ReactNode;
}) {
  const meta = NAVBAR_FEATURE_PRESENTATION[feature];
  const Icon = meta.icon;
  const { textColor } = useNavbarStyleStore();
  return (
    <div className="flex min-h-0 flex-1 flex-col px-6 pb-5">
      <CardDrawerHeader
        className="shrink-0 pb-4"
        style={{ touchAction: "none" }}
      >
        <div className="mb-2 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center">
            <Icon size={14} style={{ color: textColor }} />
          </div>
          <CardDrawerTitle className="font-medium text-base">
            {meta.label}
          </CardDrawerTitle>
        </div>
      </CardDrawerHeader>
      {children}
    </div>
  );
}

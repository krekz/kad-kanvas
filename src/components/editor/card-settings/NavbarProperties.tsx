import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { NAVBAR_FEATURE_PRESENTATION } from "@/lib/editor/navbar-feature-meta";
import {
  isNavbarConfigKey,
  NAVBAR_FEATURE_META,
  type NavbarConfig,
  type NavbarFeature,
} from "@/lib/types";
import PropertySection from "../properties/fields/PropertySection";
import { NavbarAppearance } from "../properties/NavbarAppearance";
import {
  adoptDraftVersion,
  cardOptions,
  isDraftConflict,
  patchCardFields,
  invalidateQueries,
} from "@/lib/api/queries";
import { useEditorSaveStore } from "@/stores/editor-save-store";
import { useEditorCanvasStore } from "@/stores/editor-canvas-store";

export function NavbarProperties() {
  const queryClient = useQueryClient();
  const loadedCardId = useEditorCanvasStore((s) => s.loadedCardId);
  const { data: cardData } = useQuery(cardOptions(loadedCardId ?? ""));
  const navbarConfig = cardData?.navbarConfig ?? {};

  const conflict = useEditorSaveStore((s) => s.conflict);
  const mutation = useMutation({
    mutationFn: async (next: NavbarConfig) => {
      if (!loadedCardId) throw new Error("No card loaded");
      return patchCardFields(
        loadedCardId,
        { navbarConfig: next },
        "Failed to update navbar",
      );
    },
    onSuccess: (detail) => {
      if (loadedCardId) adoptDraftVersion(loadedCardId, detail);
      invalidateQueries(queryClient, ["card", loadedCardId]);
      invalidateQueries(queryClient, ["cards"]);
    },
    onError: (error) => {
      if (isDraftConflict(error)) {
        useEditorSaveStore.setState({ conflict: true, saveStatus: "error" });
        toast.error("This card changed elsewhere. Reload the latest draft.");
        return;
      }
      toast.error("Failed to update navbar settings");
    },
  });

  function toggleNavbarFeature(feature: NavbarFeature) {
    if (mutation.isPending || !isNavbarConfigKey(feature)) return;
    const currentVal = navbarConfig[feature];
    const nextVal = typeof currentVal === "boolean" ? !currentVal : true;
    mutation.mutate({ ...navbarConfig, [feature]: nextVal });
  }

  return (
    <PropertySection title="Navbar">
      <div className="grid gap-1">
        {NAVBAR_FEATURE_META.filter(({ toggleable }) => toggleable).map(
          ({ key }) => {
            const { icon: Icon, label } = NAVBAR_FEATURE_PRESENTATION[key];
            const checked =
              (navbarConfig as Record<string, boolean | undefined>)[key] !==
              false;
            return (
              <div
                className="flex items-center justify-between gap-1"
                key={key}
              >
                <div className="flex items-center gap-1">
                  <Icon className="text-foreground" size={14} />
                  <span className="text-[11px]">{label}</span>
                </div>
                <Switch
                  aria-label={label}
                  checked={checked}
                  disabled={mutation.isPending || conflict}
                  onCheckedChange={() => toggleNavbarFeature(key)}
                  size="sm"
                />
              </div>
            );
          },
        )}
      </div>
      <NavbarAppearance />
    </PropertySection>
  );
}

import { createContext, useContext } from "react";
import type { CardNavbarCard } from "@/types/invitation/navigation";
import type { NavbarMode } from "@/lib/invitation/navigation/navbar-mode";

export interface NavbarContextValue {
  card: CardNavbarCard;
  cardId?: string | undefined;
  mode: NavbarMode;
  isPublicInvitation: boolean;
}

export const NavbarContext = createContext<NavbarContextValue | null>(null);

export function useNavbarContext(): NavbarContextValue {
  const value = useContext(NavbarContext);
  if (!value) {
    throw new Error("useNavbarContext must be used within CardNavbarContent");
  }
  return value;
}

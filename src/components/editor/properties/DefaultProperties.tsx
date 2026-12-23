import type { ReactNode } from "react";
import { NavbarProperties } from "../card-settings/NavbarProperties";
import PropertySection from "./fields/PropertySection";

export function DefaultProperties({
  generalControls,
  navbarControls,
}: {
  generalControls?: ReactNode;
  navbarControls?: ReactNode;
}) {
  return (
    <>
      {generalControls && (
        <PropertySection title="General">{generalControls}</PropertySection>
      )}
      {navbarControls ?? <NavbarProperties />}
    </>
  );
}

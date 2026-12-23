import { Button } from "@/components/ui/button";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";

export function LocationView({
  locationAddress,
  mapsLink,
}: {
  locationAddress?: string | null | undefined;
  mapsLink?: string | null | undefined;
}) {
  const { textColor } = useNavbarStyleStore();
  if (!locationAddress && !mapsLink) {
    return (
      <p className="text-sm" style={{ color: textColor }}>
        Location not set yet.
      </p>
    );
  }
  return (
    <div className="grid gap-1" style={{ color: textColor }}>
      {locationAddress && (
        <p className="whitespace-pre-wrap text-sm">{locationAddress}</p>
      )}
      {mapsLink && (
        <Button asChild className="w-full" variant="outline">
          <a href={mapsLink} rel="noopener noreferrer" target="_blank">
            View on Google Maps
          </a>
        </Button>
      )}
    </div>
  );
}

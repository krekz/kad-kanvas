import { Button } from "@/components/ui/button";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";

export function GiftQrView({
  duitNowQrImage,
}: {
  duitNowQrImage?: string | null | undefined;
}) {
  const { textColor } = useNavbarStyleStore();
  if (!duitNowQrImage) {
    return (
      <p className="text-sm" style={{ color: textColor }}>
        Gift QR not set up.
      </p>
    );
  }
  const handleDownload = () => {
    const a = document.createElement("a");
    a.href = duitNowQrImage;
    a.download = "gift-qr.png";
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };
  return (
    <div className="grid place-items-center gap-3">
      <img
        alt="DuitNow QR"
        className="max-w-[240px] rounded-2xl shadow-sm"
        src={duitNowQrImage}
      />
      <p className="text-xs" style={{ color: textColor }}>
        Scan to send your gift
      </p>
      <Button
        className="w-full"
        onClick={handleDownload}
        size="sm"
        type="button"
        variant="outline"
      >
        Download QR
      </Button>
    </div>
  );
}

import { useNavbarStyleStore } from "@/stores/navbar-style-store";

export function RsvpFormError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { textColor } = useNavbarStyleStore();
  return (
    <div className="grid gap-1" style={{ color: textColor }}>
      <p className="text-sm" role="alert">
        {message}
      </p>
      <button className="text-xs underline" onClick={onRetry} type="button">
        Try again
      </button>
    </div>
  );
}

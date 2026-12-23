import { CANVAS_WIDTH } from "@/lib/canvas/layout";

export function CardBackdrop({ src }: { src: string | null | undefined }) {
  if (!src) return null;
  return (
    <img
      alt=""
      className="pointer-events-none fixed z-0"
      src={src}
      style={{
        height: "100vh",
        left: "50%",
        objectFit: "fill",
        top: 0,
        transform: "translateX(-50%)",
        width: `min(${CANVAS_WIDTH}px, 100vw)`,
      }}
    />
  );
}

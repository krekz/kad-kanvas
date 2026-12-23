import type { CSSProperties, HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface BoneProps extends HTMLAttributes<HTMLDivElement> {
  height?: CSSProperties["height"];
  width?: CSSProperties["width"];
  radius?: CSSProperties["borderRadius"];
}

export function Bone({
  className,
  height,
  width,
  radius,
  style,
  ...props
}: BoneProps) {
  const merged: CSSProperties = { ...style };
  if (height !== undefined) merged.height = height;
  if (width !== undefined) merged.width = width;
  if (radius !== undefined) merged.borderRadius = radius;
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse bg-muted motion-reduce:animate-none",
        className,
      )}
      style={merged}
      {...props}
    />
  );
}

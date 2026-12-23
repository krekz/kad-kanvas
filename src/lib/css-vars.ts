import type { CSSProperties } from "react";

export type CSSVarsStyle = CSSProperties &
  Record<`--${string}`, string | number>;

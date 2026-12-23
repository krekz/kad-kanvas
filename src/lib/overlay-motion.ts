const OVERLAY_FADE =
  "[--overlay-duration:380ms] data-[state=open]:[--overlay-duration:460ms] motion-reduce:[--overlay-duration:120ms] motion-reduce:data-[state=open]:[--overlay-duration:120ms] duration-(--overlay-duration) data-[state=closed]:opacity-0 starting:data-[state=open]:opacity-0";

export const OVERLAY_EXIT_ANIMATION = "overlay-presence-exit";

export const DRAWER_BACKDROP_MOTION = `${OVERLAY_FADE} transition-opacity ease-[ease]`;

// Presence waits for exit animation; transitions let reversals continue mid-frame.
const OVERLAY_PRESENCE_MOTION =
  "data-[state=closed]:[animation:overlay-presence-exit_var(--overlay-duration)]";

const DIALOG_FADE = `${OVERLAY_FADE} ${OVERLAY_PRESENCE_MOTION} ease-[cubic-bezier(0.22,1,0.36,1)]`;

export const DIALOG_BACKDROP_MOTION = `${DIALOG_FADE} transition-opacity`;

export const DIALOG_MOTION = `${DIALOG_FADE} transition-[opacity,scale] motion-safe:data-[state=closed]:scale-[0.97] motion-safe:starting:data-[state=open]:scale-[0.97]`;

export const DRAWER_MOTION = `${OVERLAY_FADE} ${OVERLAY_PRESENCE_MOTION} transition-[opacity,translate] ease-[ease,cubic-bezier(0.22,1,0.36,1)] motion-safe:data-[state=open]:[translate:0_var(--drawer-drag-offset,0px)] motion-safe:data-[state=closed]:[translate:0_100%] motion-safe:starting:data-[state=open]:[translate:0_100%]`;

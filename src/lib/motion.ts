export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

export const EASE_OUT_CSS = "cubic-bezier(0.23, 1, 0.32, 1)";
export const EASE_IN_OUT_CSS = "cubic-bezier(0.77, 0, 0.175, 1)";
export const EASE_DRAWER_CSS = "cubic-bezier(0.32, 0.72, 0, 1)";

export const DRAG_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 38,
  mass: 0.9,
};

/**
 * Computes a responsive giant display size in px capped by viewport width
 * so hero and section words fill the container without overflowing horizontally.
 */
export function computeDisplayWordSize(word: string, maxPx = 240, maxVw = 18): string {
  const len = Math.max(word.trim().length, 4);
  // Condensed Archivo at wdth 62 has average char advance ~0.42em
  const idealVw = Math.min(maxVw, Math.max(10, Math.floor(86 / (len * 0.44))));
  return `min(${maxPx}px, ${idealVw}vw)`;
}

/**
 * Steps down product title size as character length grows so long names
 * stay inside two lines without pushing buying controls off screen.
 */
export function fitProductTitleSize(name: string): string {
  const len = name.trim().length;
  if (len <= 10) return "min(104px, 7.6vw, 13vh)";
  if (len <= 16) return "min(80px, 6.2vw, 11vh)";
  if (len <= 24) return "min(64px, 5vw, 9vh)";
  if (len <= 32) return "min(56px, 4.4vw, 8vh)";
  return "min(44px, 3.8vw, 7vh)";
}

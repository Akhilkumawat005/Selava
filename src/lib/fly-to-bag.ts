import { prefersReducedMotion } from "@/lib/utils";

/**
 * Animates a lightweight flying thumbnail from the source element to the Bag pill,
 * then gently bumps the Bag pill counter (WAAPI, zero layout thrash).
 */
export function flyToBag(sourceEl: HTMLElement | null, imageUrl: string) {
  if (typeof window === "undefined") return;

  const bagTarget =
    document.querySelector<HTMLElement>("[data-bag-target='desktop']") ??
    document.querySelector<HTMLElement>("[data-bag-target='mobile']");

  const bumpBag = () => {
    if (!bagTarget || prefersReducedMotion()) return;
    bagTarget.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.12)" },
        { transform: "scale(0.96)" },
        { transform: "scale(1)" },
      ],
      { duration: 360, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
    );
  };

  if (prefersReducedMotion() || !sourceEl || !bagTarget) {
    bumpBag();
    return;
  }

  const from = sourceEl.getBoundingClientRect();
  const to = bagTarget.getBoundingClientRect();
  if (from.width === 0 || to.width === 0) {
    bumpBag();
    return;
  }

  const flyer = document.createElement("img");
  flyer.src = imageUrl;
  flyer.alt = "";
  flyer.setAttribute("aria-hidden", "true");
  Object.assign(flyer.style, {
    position: "fixed",
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${Math.min(from.width, 160)}px`,
    height: `${Math.min(from.height, 200)}px`,
    objectFit: "cover",
    borderRadius: "20px",
    backgroundColor: "#E4E7EA",
    boxShadow: "0 20px 50px rgba(0,0,0,0.22)",
    pointerEvents: "none",
    zIndex: "9999",
    transformOrigin: "center center",
  });

  document.body.appendChild(flyer);

  const dx = to.left + to.width / 2 - (from.left + Math.min(from.width, 160) / 2);
  const dy = to.top + to.height / 2 - (from.top + Math.min(from.height, 200) / 2);

  const anim = flyer.animate(
    [
      { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
      { transform: `translate3d(${dx * 0.5}px, ${dy * 0.5 - 48}px, 0) scale(0.55)`, opacity: 0.92 },
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.18)`, opacity: 0 },
    ],
    {
      duration: 540,
      easing: "cubic-bezier(0.32, 0.72, 0, 1)",
    }
  );

  anim.onfinish = () => {
    flyer.remove();
    bumpBag();
  };
  anim.oncancel = () => flyer.remove();
}

// Add to bag, shown: a cut-out of the piece arcs from where it was picked
// into the bag icon, which catches it. Cause and effect in one gesture, the
// same on a tap as on a click.
//
// Plain Web Animations on one fixed element: transform and opacity only, no
// layout, nothing loaded. Resolves when it lands (at once with reduced
// motion, or when there's nothing to fly from or to).

const DURATION = 720;
const STEPS = 12;

/** The product image to fly: the most on-screen one, else the first. */
export function visibleImage(scope: ParentNode = document): HTMLImageElement | null {
  const imgs = [...scope.querySelectorAll<HTMLImageElement>("[data-fly-source] img")];
  let best: HTMLImageElement | null = null;
  let area = 0;
  for (const img of imgs) {
    const r = img.getBoundingClientRect();
    const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
    const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    if (w > 0 && h > 0 && w * h > area) {
      area = w * h;
      best = img;
    }
  }
  return best ?? imgs.find((i) => i.currentSrc || i.src) ?? null;
}

/** Share of a box that's inside the viewport, 0 to 1. */
function shown(r: DOMRect) {
  const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
  const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  return w > 0 && h > 0 ? (w * h) / (r.width * r.height) : 0;
}

/**
 * Flies the product `image` to the bag icon: from the image's own box when
 * it's on screen, otherwise from `from` (the button that was tapped).
 */
export function flyToBag({ image, from }: { image: HTMLImageElement | null; from?: Element | null }): Promise<void> {
  const bag = document.querySelector<HTMLElement>("[data-bag-target]");
  const src = image?.currentSrc || image?.src;
  // From the picture when most of it is in view (desktop), else from the
  // button tapped (a phone, scrolled down past the photos).
  const imageBox = image?.getBoundingClientRect();
  const a = imageBox && shown(imageBox) >= 0.5 ? imageBox : from?.getBoundingClientRect();
  if (!bag || !a || shown(a) === 0 || !src || matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();

  const b = bag.getBoundingClientRect();
  if (b.bottom < 0 || b.top > innerHeight) return Promise.resolve();

  // The cut-out: square, capped so a full-width phone image doesn't fly as a wall,
  // and at least a thumbnail when it leaves from a thin button.
  const size = Math.max(64, Math.min(140, a.width, a.height));
  const x0 = a.left + a.width / 2 - size / 2;
  const y0 = a.top + a.height / 2 - size / 2;
  const dx = b.left + b.width / 2 - (x0 + size / 2);
  const dy = b.top + b.height / 2 - (y0 + size / 2);
  const lift = Math.min(160, Math.abs(dy) * 0.35 + 60);

  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, {
    position: "fixed",
    left: `${x0}px`,
    top: `${y0}px`,
    width: `${size}px`,
    height: `${size}px`,
    zIndex: "90",
    pointerEvents: "none",
    background: "var(--color-sand-2)",
    willChange: "transform, opacity",
  });
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  Object.assign(img.style, { width: "100%", height: "100%", objectFit: "contain", padding: "8%" });
  el.append(img);
  document.body.append(el);

  // A thrown arc: x eases out, y rises then drops, the piece shrinks into the bag.
  const frames: Keyframe[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const ex = 1 - (1 - t) ** 2;
    const y = dy * t * t - lift * 4 * t * (1 - t);
    frames.push({
      offset: t,
      transform: `translate(${dx * ex}px, ${y}px) scale(${1 - 0.86 * t})`,
      opacity: t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15,
    });
  }

  return new Promise((resolve) => {
    const flight = el.animate(frames, { duration: DURATION, easing: "linear", fill: "forwards" });
    const land = () => {
      el.remove();
      // The bag catches it.
      bag.animate([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 320, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
      resolve();
    };
    flight.onfinish = land;
    flight.oncancel = land;
  });
}

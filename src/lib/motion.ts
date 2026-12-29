/** Shared motion helpers. Everything here is decoration: callers must work without it. */

/** The site's settle curve, as framer-motion wants it. Matches --ease-soft in globals.css. */
export const EASE_SOFT = [0.16, 1, 0.3, 1] as const;

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Four-point glint, the one sparkle shape used across the store. */
export const GLINT_PATH = "M12 0c.9 7.2 3.8 11.1 12 12-8.2.9-11.1 4.8-12 12-.9-7.2-3.8-11.1-12-12C8.2 11.1 11.1 7.2 12 0Z";

/** Throws a few glints out from a point, then cleans up after itself. */
export function burstGlints(x: number, y: number, { count = 7, spread = 46, color = "var(--accent)" } = {}) {
  if (prefersReducedMotion() || typeof document.body.animate !== "function") return;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.7;
    const distance = spread * (0.6 + Math.random() * 0.6);
    const size = 9 + Math.random() * 9;
    const star = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    star.setAttribute("viewBox", "0 0 24 24");
    star.setAttribute("aria-hidden", "true");
    star.style.cssText = `position:fixed;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;color:${color};z-index:110;pointer-events:none`;
    star.innerHTML = `<path fill="currentColor" d="${GLINT_PATH}"/>`;
    document.body.appendChild(star);
    star
      .animate(
        [
          { transform: "translate(0,0) scale(0) rotate(0deg)", opacity: 1 },
          { transform: `translate(${Math.cos(angle) * distance * 0.8}px,${Math.sin(angle) * distance * 0.8}px) scale(1) rotate(60deg)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance}px) scale(0) rotate(120deg)`, opacity: 0 },
        ],
        { duration: 620 + Math.random() * 260, easing: "cubic-bezier(0.16,1,0.3,1)" },
      )
      .finished.catch(() => {})
      .finally(() => star.remove());
  }
}

/** Brings a question the shopper has not answered yet into view and shakes it once. */
export function nudge(el: HTMLElement | null) {
  if (!el) return;
  const reduced = prefersReducedMotion();
  el.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  if (!reduced) el.animate?.([0, -7, 7, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 450, easing: "ease-in-out" });
  el.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
}

/** The cart control that is on screen now: header, floating button or bottom nav. */
function visibleCart(): HTMLElement | undefined {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-cart-target]")).find((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth;
  });
}

/** Tosses a copy of the product photo into the cart, then bumps the cart. */
export function flyToCart(source: Element | null | undefined, image: string) {
  if (!source || prefersReducedMotion() || typeof source.animate !== "function") return;
  // One frame later, so a cart button that appears with the first item exists.
  requestAnimationFrame(() => {
    const cart = visibleCart();
    if (!cart) return;
    const from = source.getBoundingClientRect();
    const to = cart.getBoundingClientRect();
    const size = Math.min(from.width, from.height, 150);
    const x = from.left + from.width / 2 - size / 2;
    const y = from.top + from.height / 2 - size / 2;
    const dx = to.left + to.width / 2 - (x + size / 2);
    const dy = to.top + to.height / 2 - (y + size / 2);

    // Sideways and vertical travel use different curves, which bends the path into a toss.
    const carrier = document.createElement("div");
    const photo = document.createElement("div");
    carrier.setAttribute("aria-hidden", "true");
    carrier.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${size}px;height:${size}px;z-index:105;pointer-events:none`;
    photo.style.cssText = "width:100%;height:100%;border-radius:18px;background-size:cover;background-position:center;box-shadow:0 18px 36px rgb(11 22 32 / .35);border:3px solid #fff";
    photo.style.backgroundImage = `url("${image.replace(/"/g, "%22")}")`;
    carrier.appendChild(photo);
    document.body.appendChild(carrier);

    const duration = Math.min(900, 520 + Math.hypot(dx, dy) * 0.35);
    carrier.animate([{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }], { duration, easing: "cubic-bezier(.35,.1,.45,1)", fill: "forwards" });
    photo
      .animate(
        [
          { transform: "translateY(0) scale(1) rotate(0deg)", opacity: 1 },
          { transform: `translateY(${dy}px) scale(.16) rotate(${dx > 0 ? 28 : -28}deg)`, opacity: 0.9 },
        ],
        { duration, easing: dy < 0 ? "cubic-bezier(.3,-.35,.55,1)" : "cubic-bezier(.55,-.45,.7,.6)", fill: "forwards" },
      )
      .finished.then(() => {
        const icon = cart.querySelector("svg") ?? cart;
        icon.animate(
          [{ transform: "none" }, { transform: "translateY(3px) scale(1.2) rotate(-10deg)" }, { transform: "scale(1.08) rotate(7deg)" }, { transform: "none" }],
          { duration: 420, easing: "ease-out" },
        );
        burstGlints(to.left + to.width / 2, to.top + to.height / 2, { count: 6, spread: 34 });
      })
      .catch(() => {})
      .finally(() => carrier.remove());
  });
}

/** Runs a theme change as a circle that grows from the pressed switch. */
export function wipeTheme(change: () => void, from: Element) {
  const start = (document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }).startViewTransition;
  if (!start || prefersReducedMotion()) return change();
  const r = from.getBoundingClientRect();
  const root = document.documentElement;
  root.style.setProperty("--wipe-x", `${r.left + r.width / 2}px`);
  root.style.setProperty("--wipe-y", `${r.top + r.height / 2}px`);
  root.dataset.themeWipe = "";
  start
    .call(document, change)
    .finished.catch(() => {})
    .finally(() => delete root.dataset.themeWipe);
}

/** Pointer handler that moves the soft light over a photo (the .glint layer). */
export function trackGlint(event: React.PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const el = event.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--gx", `${((event.clientX - r.left) / r.width) * 100}%`);
  el.style.setProperty("--gy", `${((event.clientY - r.top) / r.height) * 100}%`);
}

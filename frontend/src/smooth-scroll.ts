import Lenis from "lenis";
import "lenis/dist/lenis.css";

/**
 * Enables Lenis on desktop wheel scrolling only.
 *
 * Lenis drives the native window scroll, so IntersectionObserver, anchor links
 * and the browser's own scrollbar all keep working. Touch scrolling is left to
 * the platform (no syncTouch) and reduced-motion users get native scrolling.
 */
export function initSmoothScroll(): Lenis | null {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return null;
  }

  return new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    autoRaf: true,
  });
}

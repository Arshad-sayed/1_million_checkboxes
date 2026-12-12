import Lenis from "lenis";
import "lenis/dist/lenis.css";


export function initSmoothScroll(): Lenis | null {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return null;
  }

return new Lenis({
  lerp: 0.1,
  smoothWheel: true,
  syncTouch: true,
  autoRaf: true,
});
}

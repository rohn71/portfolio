import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenis = null;

/**
 * Smooth, inertial scrolling (Lenis) driven by GSAP's ticker, so scroll-linked
 * animations (ScrollTrigger) update on the same frame as the scroll itself.
 * Skipped for visitors who prefer reduced motion.
 */
export function startSmoothScroll() {
  if (lenis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenis = null;
  };
}

/** Scroll to a position, smoothly when Lenis is running. */
export function scrollToY(y, onComplete) {
  if (lenis) {
    lenis.scrollTo(y, { duration: 1.1, onComplete });
  } else {
    window.scrollTo({ top: y, behavior: 'smooth' });
    setTimeout(() => onComplete && onComplete(), 900);
  }
}

export { gsap, ScrollTrigger };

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

// Leaves gently, cruises at a steady pace, lands gently: speed ramps up over the first
// fifth and down over the last. A steady middle (unlike ease-in-out, which runs three
// times faster mid-way) gives every transition on the way the time it was meant to get.
const RAMP = 0.2;
const cruise = (t) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const k = 1 / (1 - RAMP); // the cruising speed
  if (t < RAMP) return (k * t * t) / (2 * RAMP);
  if (t > 1 - RAMP) return 1 - (k * (1 - t) ** 2) / (2 * RAMP);
  return k * (t - RAMP / 2);
};

const PER_SCREEN_STILL = 0.2; // seconds a nav jump spends on each screen where the card holds still

/**
 * Scroll to a position, smoothly when Lenis is running. The card follows the scroll and
 * plays every transition on the way, so a nav jump is paced by the card, not by the
 * distance: it slows through each stretch where the card moves (`zones`, [start, end,
 * seconds] in px of scroll) and moves quickly between them, all under one ease in and
 * out. A wheel or touch interrupts it.
 */
export function scrollToY(y, onComplete, zones = []) {
  if (lenis) {
    const from = lenis.scroll, dist = y - from;
    if (Math.abs(dist) < 1) { if (onComplete) onComplete(); return; }
    const H = window.innerHeight;
    // the time each pixel of the path costs: much more inside a transition
    const stillRate = PER_SCREEN_STILL / H;
    const rateAt = (pos) => {
      for (const [a, b, sec] of zones) if (pos >= a && pos <= b && b > a) return sec / (b - a);
      return stillRate;
    };
    const N = 400, cum = new Float64Array(N + 1);
    for (let i = 1; i <= N; i++) {
      const pos = from + (dist * (i - 0.5)) / N;
      cum[i] = cum[i - 1] + (Math.abs(dist) / N) * rateAt(pos);
    }
    const total = cum[N];
    // eased time → the point of the path reached by then
    let k = 1;
    const easing = (t) => {
      const c = cruise(t) * total;
      if (c <= 0) return 0;
      if (c >= total) return 1;
      if (cum[k] < c) { while (k < N && cum[k] < c) k++; } else { while (k > 1 && cum[k - 1] >= c) k--; }
      const span = cum[k] - cum[k - 1];
      return (k - 1 + (span > 0 ? (c - cum[k - 1]) / span : 0)) / N;
    };
    // at the cruising speed the path's own times hold exactly; the ramps add the rest
    const duration = Math.min(4.2, Math.max(1.2, total / (1 - RAMP)));
    lenis.scrollTo(y, { duration, easing, onComplete });
  } else {
    window.scrollTo({ top: y, behavior: 'smooth' });
    setTimeout(() => onComplete && onComplete(), 900);
  }
}

/** Move the page to a position at once (the card covers the jump with its own transition). */
export function jumpToY(y) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}

export { gsap, ScrollTrigger };

/*
 * Halftone: a printed dot screen on the card stock, like an offset-printed
 * trading card. Dots sit on a grid turned 45° (the classic screen angle) and
 * shrink from full size at the centre to nothing at the rim, so the print is a
 * soft spot of tone that the card places per section (see CardStage.css).
 * A little seeded jitter in the tone keeps it from looking like a CSS gradient.
 * Same params → same print. Pure canvas 2D, no dependencies.
 */

export const HALFTONE_DEFAULTS = {
  seed: 71,
  spacing: 0.0105,  // dot pitch, as a fraction of the canvas (≈ 11.5px at 1100px)
  maxDot: 0.46,     // largest dot radius, as a fraction of the pitch
  minDot: 0.07,     // dots smaller than this (fraction of the pitch) are not printed
  reach: 0.5,       // radius where the tone reaches zero, as a fraction of the canvas
  falloff: 1.35,    // how quickly the tone fades toward the rim (higher = tighter spot)
  angle: 45,        // screen angle, degrees
  jitter: 0.08,     // seeded wobble in tone, so the fade isn't a perfect ramp
  ink: '#edf1f7',
  alpha: 0.085,
};

// mulberry32: tiny seeded PRNG
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

export function drawHalftone(ctx, S, params = {}) {
  const p = { ...HALFTONE_DEFAULTS, ...params };
  const rand = rng(p.seed);
  const pitch = p.spacing * S;
  const reach = p.reach * S;
  const c = S / 2;
  const th = (p.angle * Math.PI) / 180;
  const cos = Math.cos(th), sin = Math.sin(th);

  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = rgba(p.ink, p.alpha);

  // walk the rotated grid far enough to cover the whole canvas
  const n = Math.ceil((S * Math.SQRT2) / 2 / pitch) + 1;
  ctx.beginPath();
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const u = i * pitch, v = j * pitch;
      const x = c + u * cos - v * sin;
      const y = c + u * sin + v * cos;
      if (x < -pitch || y < -pitch || x > S + pitch || y > S + pitch) continue;

      const d = Math.hypot(x - c, y - c) / reach;
      if (d >= 1) continue;
      const tone = Math.max(0, Math.pow(1 - d, p.falloff) + (rand() - 0.5) * p.jitter);
      const r = tone * p.maxDot * pitch;
      if (r < p.minDot * pitch) continue;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

/**
 * Print once, off-screen, and hand back an object URL for CSS.
 * Runs when the browser is idle so it never competes with the first paint.
 */
export function printHalftone(size, params) {
  return new Promise((resolve) => {
    const run = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(null); return; }
      drawHalftone(ctx, size, params);
      canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null), 'image/png');
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 1500 });
    else setTimeout(run, 200);
  });
}

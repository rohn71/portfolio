/*
 * Ridge: a generative fingerprint printed faintly on the back of the card.
 * (philosophy: docs/card-back-fingerprint.md)
 *
 * The ridges are contour lines of one scalar field: distance from a core,
 * stretched into an oval and bent by two layers of seeded value noise.
 * Marching squares traces every contour at a fixed ridge spacing, a second
 * noise layer breaks the odd ridge (the "minutiae"), and ink fades out
 * towards the rim so the print is a mark on the card, not a wallpaper.
 * Same seed → same print. Pure canvas 2D, no dependencies.
 */

export const PRINT_DEFAULTS = {
  seed: 71,
  spacing: 0.014,   // ridge spacing, as a fraction of the canvas
  oval: 1.28,       // how much taller than wide the core is
  swirl: 2.2,       // large-scale bend of the ridges, in ridge spacings
  grain: 0.22,      // small-scale wobble, in ridge spacings
  breaks: 0.16,     // share of the ridge length left as gaps
  reach: 0.46,      // radius where the ink has faded out, as a fraction of the canvas
  weight: 1.1,      // line width at 1400px
  ink: '#edf1f7',
  alpha: 0.1,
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

// seeded 2D value noise, smoothly interpolated, in [-1, 1]
function valueNoise(rand) {
  const N = 256;
  const perm = new Uint8Array(N * 2);
  const vals = new Float32Array(N);
  for (let i = 0; i < N; i++) { perm[i] = i; vals[i] = rand() * 2 - 1; }
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < N; i++) perm[N + i] = perm[i];
  const at = (x, y) => vals[perm[(perm[x & 255] + y) & 255]];
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = fade(x - xi), fy = fade(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function drawFingerprint(ctx, S, params) {
  const p = { ...PRINT_DEFAULTS, ...params };
  const rand = rng(p.seed);
  const bend = valueNoise(rand);
  const wobble = valueNoise(rand);
  const gaps = valueNoise(rand);

  // the core sits a little off-centre and the whole print leans a little
  const cx = S * (0.5 + (rand() - 0.5) * 0.06);
  const cy = S * (0.5 + (rand() - 0.5) * 0.06);
  const lean = (rand() - 0.5) * 0.5;
  const cos = Math.cos(lean), sin = Math.sin(lean);
  const d = S * p.spacing;
  const reach = S * p.reach;

  // ── the field, sampled on a grid ──
  const cell = Math.max(3, Math.round(S / 360));
  const n = Math.ceil(S / cell);
  const f = new Float32Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = i * cell, y = j * cell;
      const dx = x - cx, dy = y - cy;
      const u = dx * cos + dy * sin, v = (-dx * sin + dy * cos) / p.oval;
      const r = Math.hypot(u, v);
      const big = bend((x / S) * 2.2, (y / S) * 2.2) + 0.5 * bend((x / S) * 4.4 + 7, (y / S) * 4.4 + 3);
      const fine = wobble((x / S) * 14, (y / S) * 14);
      f[j * (n + 1) + i] = r + d * (p.swirl * big + p.grain * fine);
    }
  }

  // ── marching squares: trace every ridge, sorting segments into ink buckets ──
  const BUCKETS = 6;
  const paths = Array.from({ length: BUCKETS }, () => []);
  const lerp = (a, b, t) => a + (b - a) * t;
  const push = (L, x1, y1, x2, y2) => {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dist = Math.hypot(mx - cx, my - cy);
    // ink fades out towards the rim and thins at the very core
    const rim = 1 - Math.min(1, Math.max(0, (dist - reach * 0.45) / (reach * 0.55)));
    const core = Math.min(1, dist / (d * 3));
    const k = rim * rim * (0.35 + 0.65 * core);
    if (k <= 0.02) return;
    // minutiae: short breaks, sampled along each ridge on its own row of noise,
    // so breaks on neighbouring ridges never line up into a cut
    const ridge = L / d;
    const along = Math.atan2(my - cy, mx - cx) * (1.2 + ridge * 0.45);
    if (gaps(along, ridge * 1.9) > 1 - p.breaks * 2.2) return;
    paths[Math.min(BUCKETS - 1, Math.floor(k * BUCKETS))].push(x1, y1, x2, y2);
  };

  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = f[j * (n + 1) + i], b = f[j * (n + 1) + i + 1];
      const c = f[(j + 1) * (n + 1) + i + 1], e = f[(j + 1) * (n + 1) + i];
      const lo = Math.min(a, b, c, e), hi = Math.max(a, b, c, e);
      const x0 = i * cell, y0 = j * cell;
      for (let L = Math.ceil(lo / d) * d; L <= hi; L += d) {
        const pts = [];
        // edges: top (a→b), right (b→c), bottom (e→c), left (a→e)
        if ((a < L) !== (b < L)) pts.push(lerp(x0, x0 + cell, (L - a) / (b - a)), y0);
        if ((b < L) !== (c < L)) pts.push(x0 + cell, lerp(y0, y0 + cell, (L - b) / (c - b)));
        if ((e < L) !== (c < L)) pts.push(lerp(x0, x0 + cell, (L - e) / (c - e)), y0 + cell);
        if ((a < L) !== (e < L)) pts.push(x0, lerp(y0, y0 + cell, (L - a) / (e - a)));
        if (pts.length >= 4) push(L, pts[0], pts[1], pts[2], pts[3]);
        if (pts.length === 8) push(L, pts[4], pts[5], pts[6], pts[7]);
      }
    }
  }

  // ── ink ──
  ctx.save();
  ctx.lineWidth = Math.max(0.6, (p.weight * S) / 1400);
  ctx.lineCap = 'round';
  paths.forEach((segs, k) => {
    if (!segs.length) return;
    ctx.strokeStyle = rgba(p.ink, p.alpha * ((k + 1) / BUCKETS));
    ctx.beginPath();
    for (let s = 0; s < segs.length; s += 4) {
      ctx.moveTo(segs[s], segs[s + 1]);
      ctx.lineTo(segs[s + 2], segs[s + 3]);
    }
    ctx.stroke();
  });
  ctx.restore();
}

/**
 * Print once, off-screen, and hand back an object URL for CSS.
 * Runs when the browser is idle so it never competes with the first paint.
 */
export function printFingerprint(size, params) {
  return new Promise((resolve) => {
    const run = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(null); return; }
      drawFingerprint(ctx, size, params);
      canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null), 'image/png');
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 1500 });
    else setTimeout(run, 200);
  });
}

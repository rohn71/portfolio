/*
 * Seam: the print on the card stock. (philosophy: docs/card-print-seam.md,
 * viewer: docs/seam-viewer.html)
 *
 * The seam of a tennis ball, met from close up: a ball about as tall as the card sits
 * behind it, bleeding off its edges, turned to an angle chosen by the seed, and its seam, the closed curve
 *   (a cos t + b cos 3t,  a sin t − b sin 3t,  2√(ab) sin 2t),  a + b = 1,
 * which lies exactly on the unit sphere, is projected onto the card. Only the half facing
 * the viewer is drawn, fading towards the ball's edge. The seam is a groove: two edges
 * offset across the surface and a fainter centre line. Around it, a sparse felt of tiny
 * fibres, a little denser by the groove. Same params → same print. Pure canvas 2D.
 */

export const SEAM_DEFAULTS = {
  seed: 71,
  size: 0.42,      // the ball's radius, as a share of the canvas's long side
  lobe: 0.3,       // b: how far the seam swings (0.3 is a real ball)
  groove: 0.016,   // the groove's width, on the unit sphere
  weight: 1.3,     // line width, at a 1400px long side
  alpha: 0.13,     // ink of the seam
  fibres: 4200,    // felt fibres over the visible half
  fibre: 5,        // a fibre's length, at a 1400px long side
  felt: 0.06,      // ink of the felt
  limb: 0.05,      // ink of the ball's edge
  ink: '#edf1f7',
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
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.max(0, Math.min(1, a))})`;
}

const norm = ([x, y, z]) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const smooth = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** A rotation (row-major 3 × 3) from yaw, pitch and roll. */
function rotation(yaw, pitch, roll) {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  return [
    cy * cr + sy * sp * sr, -cy * sr + sy * sp * cr, sy * cp,
    cp * sr, cp * cr, -sp,
    -sy * cr + cy * sp * sr, sy * sr + cy * sp * cr, cy * cp,
  ];
}
const turn = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];

/** Draws the print on a w × h canvas context. */
export function drawSeam(ctx, w, h, params = {}) {
  const p = { ...SEAM_DEFAULTS, ...params };
  const rand = rng(p.seed);
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());

  const portrait = h > w;
  const long = Math.max(w, h);
  const R = p.size * long;
  const unit = long / 1400;
  // the ball's centre, a little off the card's, and its angle: both from the seed. A
  // portrait card turns the same ball a quarter, so both shapes show the same seam
  const offX = (rand() - 0.5) * 0.36, offY = (rand() - 0.5) * 0.3;
  const yaw = (rand() - 0.5) * 1.4, pitch = (rand() - 0.5) * 1.4, roll = rand() * Math.PI * 2;
  const m = rotation(yaw, pitch, roll + (portrait ? Math.PI / 2 : 0));
  const cx = w / 2 + (portrait ? -offY * w : offX * w), cy = h / 2 + (portrait ? offX * h : offY * h);
  const project = ([x, y]) => [cx + x * R, cy + y * R];

  const b = p.lobe, a = 1 - b, c = 2 * Math.sqrt(a * b);
  const seamAt = (t) => [a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), c * Math.sin(2 * t)];
  // facing the viewer: z > 0 (towards the screen); ink fades to nothing at the ball's edge
  const facing = (q) => smooth(0.02, 0.45, q[2]);

  ctx.save();
  ctx.lineCap = 'round';

  // ── the ball's edge, faint, where it crosses the card ──
  if (p.limb > 0) {
    ctx.strokeStyle = rgba(p.ink, p.limb);
    ctx.lineWidth = p.weight * unit;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
  }

  // ── the seam: centre line and the groove's two edges, offset across the surface ──
  const N = 1400;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    const P = seamAt(t), Q = seamAt(t + 1e-3);
    const T = [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]];
    const S = norm(cross(P, T)); // across the seam, along the surface
    const g = p.groove / 2;
    const left = norm([P[0] + S[0] * g, P[1] + S[1] * g, P[2] + S[2] * g]);
    const right = norm([P[0] - S[0] * g, P[1] - S[1] * g, P[2] - S[2] * g]);
    pts.push([turn(m, P), turn(m, left), turn(m, right)]);
  }
  const stroke = (k, alpha, width) => {
    ctx.lineWidth = width;
    for (let i = 1; i <= N; i++) {
      const q0 = pts[i - 1][k], q1 = pts[i][k];
      const f = facing(q1);
      if (f <= 0) continue;
      const [x0, y0] = project(q0), [x1, y1] = project(q1);
      ctx.strokeStyle = rgba(p.ink, alpha * f);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  };
  stroke(1, p.alpha, p.weight * unit);
  stroke(2, p.alpha, p.weight * unit);
  stroke(0, p.alpha * 0.45, p.weight * 0.7 * unit);

  // ── the felt: tiny fibres over the visible half, some gathered by the groove ──
  const fibre = (q, along) => {
    const f = facing(q);
    if (f <= 0) return;
    const [x, y] = project(q);
    if (x < -10 || y < -10 || x > w + 10 || y > h + 10) return;
    const ang = rand() * Math.PI * 2, len = p.fibre * unit * (0.5 + rand());
    ctx.strokeStyle = rgba(p.ink, p.felt * f * along);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  };
  ctx.lineWidth = 0.8 * unit;
  for (let i = 0; i < p.fibres; i++) {
    // a uniform point on the sphere, turned with the ball
    const z = rand() * 2 - 1, th = rand() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    fibre(turn(m, [r * Math.cos(th), r * Math.sin(th), z]), 1);
  }
  for (let i = 0; i < p.fibres * 0.35; i++) {
    // pressed and lifted at the join: a little extra felt close to the seam
    const P = seamAt(rand() * Math.PI * 2);
    const q = norm([P[0] + gauss() * p.groove * 1.6, P[1] + gauss() * p.groove * 1.6, P[2] + gauss() * p.groove * 1.6]);
    fibre(turn(m, q), 1.4);
  }

  ctx.restore();
}

/**
 * The print as an image the card can use: a w × h canvas (transparent, the card's own
 * colour shows through), drawn when the browser is idle. Resolves to a blob URL.
 */
export function printSeam(w, h, params = {}) {
  return new Promise((resolve) => {
    const run = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(null); return; }
      drawSeam(ctx, w, h, params);
      canvas.toBlob((b) => resolve(b ? URL.createObjectURL(b) : null), 'image/png');
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 1200 });
    else setTimeout(run, 60);
  });
}

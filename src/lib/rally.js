/*
 * Rally Memory: the print on the card stock. (philosophy: docs/card-print-rally.md,
 * viewer: docs/rally-viewer.html)
 *
 * A seeded simulation of rallies on a tennis court, seen from above. Each rally starts
 * behind a baseline (alternating ends, like the serve) and passes from side to side: a
 * flight bent sideways by spin, a bounce mark stretched along the line of travel, a skid
 * after it, and the next hitter waiting a step behind. Ink is strongest at contact and at
 * the bounce and faint in mid-air. The court's lines are drawn last and lightest, along
 * the canvas's long side. The number of rallies is 15, 30 or 40, chosen by the seed.
 * Same params → same print. Pure canvas 2D, no dependencies.
 */

export const RALLY_DEFAULTS = {
  seed: 71,
  rallies: 0,     // rallies played; 0 = 15, 30 or 40, from the seed
  length: 5,      // mean shots per rally
  depth: 0.62,    // how deep shots land: 0 around the service line, 1 on the baseline
  spin: 0.55,     // sideways bend of each flight
  skid: 0.5,      // how far the ball slides on after a bounce
  court: 0.9,     // the court's length as a share of the canvas's long side
  weight: 1.2,    // line width, at a 1400px long side
  alpha: 0.075,   // ink of the rally marks
  lines: 0.085,   // ink of the court's lines
  ink: '#edf1f7',
};

// a real doubles court, in feet: length, width, singles inset, net to service line
const L = 78, W = 36, SINGLES = 4.5, SERVE = 21;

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

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Draws the print on a w × h canvas context. */
export function drawRally(ctx, w, h, params = {}) {
  const p = { ...RALLY_DEFAULTS, ...params };
  const rand = rng(p.seed);
  const gauss = () => {
    const u = Math.max(1e-9, rand()), v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  // the court along the canvas's long side, centred; feet → pixels
  const portrait = h > w;
  const long = Math.max(w, h), short = Math.min(w, h);
  const k = Math.min((long * p.court) / L, (short * 0.92) / W);
  const ox = (w - (portrait ? W : L) * k) / 2, oy = (h - (portrait ? L : W) * k) / 2;
  const px = (x, y) => (portrait ? [ox + y * k, oy + x * k] : [ox + x * k, oy + y * k]);
  const lw = Math.max(0.5, (p.weight * long) / 1400);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = lw;

  const rallies = p.rallies > 0 ? Math.round(p.rallies) : [15, 30, 40][Math.floor(rand() * 3)];

  for (let r = 0; r < rallies; r++) {
    // the server: behind one baseline, ends alternating like the deuce and ad courts
    let side = r % 2; // 0: hitting from the x = 0 end, 1: from the x = L end
    let hx = side ? L + 1 + Math.abs(gauss()) * 3 : -1 - Math.abs(gauss()) * 3;
    let hy = clamp(W / 2 + (r % 4 < 2 ? -1 : 1) * (3 + Math.abs(gauss()) * 3), 2, W - 2);
    // shots in this rally: geometric, mean p.length
    let shots = 1;
    while (rand() > 1 / Math.max(1, p.length) && shots < 24) shots++;

    for (let s = 0; s < shots; s++) {
      const last = s === shots - 1;
      const far = side ? 0 : L;              // the baseline the shot is hit towards
      const toward = side ? 1 : -1;          // +x when hitting from the far end … (sign of the depth step)
      // landing: mostly deep; the deeper the setting, the closer to the far baseline
      const fromBase = Math.abs(gauss()) * (1 - p.depth) * 14 + rand() * 2.5 + 0.6;
      let lx = far + toward * fromBase;
      // across: a pull towards the corners, cross-court as often as down the line
      let ly = clamp((rand() < 0.5 ? SINGLES + 4 : W - SINGLES - 4) + gauss() * 5.5, SINGLES * 0.4, W - SINGLES * 0.4);
      // the odd rally ends with a ball long or wide
      if (last && rand() < 0.3) {
        if (rand() < 0.6) lx = far - toward * (1 + rand() * 4);
        else ly = rand() < 0.5 ? SINGLES - 0.6 - rand() * 2 : W - SINGLES + 0.6 + rand() * 2;
      }

      // the flight: a quadratic curve, bent sideways by spin
      const dx = lx - hx, dy = ly - hy, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const bend = gauss() * p.spin * 5;
      const cx = (hx + lx) / 2 + nx * bend, cy = (hy + ly) / 2 + ny * bend;
      const STEPS = 22;
      let prev = px(hx, hy);
      for (let i = 1; i <= STEPS; i++) {
        const t = i / STEPS, u = 1 - t;
        const x = u * u * hx + 2 * u * t * cx + t * t * lx;
        const y = u * u * hy + 2 * u * t * cy + t * t * ly;
        const q = px(x, y);
        // ink: strong at contact and at the bounce, faint mid-air
        const tm = t - 0.5 / STEPS;
        ctx.strokeStyle = rgba(p.ink, p.alpha * (0.22 + 0.78 * (1 - Math.sin(Math.PI * tm)) ** 1.6));
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(q[0], q[1]);
        ctx.stroke();
        prev = q;
      }

      // the bounce: a short mark stretched along the line of travel
      const ex = lx - cx, ey = ly - cy, el = Math.hypot(ex, ey) || 1;
      const ux = ex / el, uy = ey / el;
      const [bx, by] = px(lx, ly);
      const ang = portrait ? Math.atan2(ux, uy) : Math.atan2(uy, ux);
      ctx.fillStyle = rgba(p.ink, p.alpha * 1.25);
      ctx.beginPath();
      ctx.ellipse(bx, by, 0.65 * k, 0.2 * k, ang, 0, Math.PI * 2);
      ctx.fill();

      // the skid after it, fading out
      const skid = p.skid * (5 + rand() * 7);
      const SK = 8;
      let sp = [bx, by];
      for (let i = 1; i <= SK; i++) {
        const t = i / SK;
        const q = px(lx + ux * skid * t, ly + uy * skid * t);
        ctx.strokeStyle = rgba(p.ink, p.alpha * 0.7 * (1 - t));
        ctx.beginPath();
        ctx.moveTo(sp[0], sp[1]);
        ctx.lineTo(q[0], q[1]);
        ctx.stroke();
        sp = q;
      }
      if (last) break;

      // the next hitter waits a step behind the bounce (never far behind the baseline), and hits back
      const back = skid + 3 + rand() * 5;
      hx = clamp(lx + ux * back, -5, L + 5);
      hy = clamp(ly + uy * back + gauss() * 1.5, 1, W - 1);
      side = 1 - side;
    }
  }

  // the court itself, last and lightest; the net a touch stronger, with its posts
  const line = (x1, y1, x2, y2, a = p.lines) => {
    const [a1, b1] = px(x1, y1), [a2, b2] = px(x2, y2);
    ctx.strokeStyle = rgba(p.ink, a);
    ctx.beginPath();
    ctx.moveTo(a1, b1);
    ctx.lineTo(a2, b2);
    ctx.stroke();
  };
  ctx.lineCap = 'square';
  line(0, 0, L, 0); line(L, 0, L, W); line(L, W, 0, W); line(0, W, 0, 0);
  line(0, SINGLES, L, SINGLES); line(0, W - SINGLES, L, W - SINGLES);
  line(L / 2 - SERVE, SINGLES, L / 2 - SERVE, W - SINGLES);
  line(L / 2 + SERVE, SINGLES, L / 2 + SERVE, W - SINGLES);
  line(L / 2 - SERVE, W / 2, L / 2 + SERVE, W / 2);
  line(0, W / 2, 0.9, W / 2); line(L, W / 2, L - 0.9, W / 2);
  line(L / 2, -1.5, L / 2, W + 1.5, p.lines * 1.8);
  ctx.fillStyle = rgba(p.ink, p.lines * 2);
  for (const y of [-1.5, W + 1.5]) {
    const [a, b] = px(L / 2, y);
    ctx.beginPath();
    ctx.arc(a, b, lw * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The print as an image the card can use: a w × h canvas (transparent, the card's own
 * colour shows through), drawn when the browser is idle. Resolves to a blob URL.
 */
export function printRally(w, h, params = {}) {
  return new Promise((resolve) => {
    const run = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(null); return; }
      drawRally(ctx, w, h, params);
      canvas.toBlob((b) => resolve(b ? URL.createObjectURL(b) : null), 'image/png');
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 1200 });
    else setTimeout(run, 60);
  });
}

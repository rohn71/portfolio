/*
 * Doodle Wall: the print on the card stock. (philosophy: docs/card-print-doodle.md,
 * viewer: docs/doodle-viewer.html)
 *
 * A surface packed edge to edge with doodles in one even, round-ended line: discs are
 * thrown largest first and kept only where they touch nothing, each becomes a motif drawn
 * to fit it, and the cracks are filled with dots, crosses and dashes. The cast mixes the
 * classic (clouds and blobs with faces, bones, bolts, stars, hearts, spirals, ghosts,
 * crowns, stamps, coins, stickers) with the owner's own things (PlayStation symbols and a
 * controller, a laptop, a tennis ball and racket, a shuttlecock and a badminton racket, a
 * motorcycle). The wall starts dense along one side and thins and fades across the card.
 * Everything is drawn opaque on a layer and laid on the card at one faint ink.
 * Same params → same wall. Pure canvas 2D, no dependencies.
 */

export const DOODLE_DEFAULTS = {
  seed: 71,
  size: 1,        // doodle size (1 ≈ fifteen across a 1400px canvas)
  gap: 1,         // breathing room between doodles (× the line width)
  theme: 0.45,    // share of the owner's own motifs among the doodles
  filler: 1,      // how densely the gaps are filled
  weight: 4.6,    // line width, at a 1400px long side
  side: 'auto',   // the side the wall starts from: left, right, top, bottom (auto: right
                  // on a landscape canvas, top on a portrait one)
  reach: 0.85,    // how far across it runs before it has faded away (share of the canvas)
  alpha: 0.075,   // ink of the wall where it is densest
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

/* ── the line: helpers in a motif's own space (a unit disc, radius 1) ── */
const TAU = Math.PI * 2;
const D = {
  line(g, pts, close = false) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); g.stroke(); },
  circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); },
  arc(g, x, y, r, a0, a1) { g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); },
  dot(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); },
  rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); },
  quad(g, x0, y0, cx, cy, x1, y1) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); },
  // a face: dot eyes or crosses, and a smile, a grin or an o
  face(g, rnd, x, y, s) {
    const e = 0.32 * s;
    if (rnd() < 0.3) {
      for (const sx of [-1, 1]) {
        const cx = x + sx * e, cy = y - 0.12 * s, d = 0.1 * s;
        D.line(g, [[cx - d, cy - d], [cx + d, cy + d]]); D.line(g, [[cx - d, cy + d], [cx + d, cy - d]]);
      }
    } else {
      D.dot(g, x - e, y - 0.12 * s, 0.09 * s); D.dot(g, x + e, y - 0.12 * s, 0.09 * s);
    }
    const m = rnd();
    if (m < 0.55) D.arc(g, x, y + 0.08 * s, 0.24 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (m < 0.8) D.circle(g, x, y + 0.3 * s, 0.08 * s);
    else D.line(g, [[x - 0.22 * s, y + 0.28 * s], [x + 0.22 * s, y + 0.28 * s]]);
  },
};

/* ── the classic cast ── */
const CLASSIC = {
  cloud(g, rnd) {
    g.beginPath();
    const bumps = 6;
    for (let i = 0; i < bumps; i++) {
      const a0 = (i / bumps) * TAU, a1 = ((i + 1) / bumps) * TAU, am = (a0 + a1) / 2;
      const cx = Math.cos(am) * 0.62, cy = Math.sin(am) * 0.48;
      g.arc(cx, cy, 0.38, am - 1.4, am + 1.4);
    }
    g.closePath(); g.stroke();
    D.face(g, rnd, 0, 0.02, 0.8);
  },
  blob(g, rnd) {
    D.rrect(g, -0.8, -0.7, 1.6, 1.4, 0.6);
    D.face(g, rnd, 0, 0, 1);
  },
  ghost(g, rnd) {
    g.beginPath();
    g.moveTo(-0.7, 0.75); g.lineTo(-0.7, -0.15); g.arc(0, -0.15, 0.7, Math.PI, 0); g.lineTo(0.7, 0.75);
    for (let i = 0; i < 3; i++) { const x = 0.7 - (i + 0.5) * (1.4 / 3); g.quadraticCurveTo(x, 0.45, x - 0.23, 0.75); }
    g.stroke();
    D.face(g, rnd, 0, -0.1, 0.8);
  },
  bone(g) {
    for (const s of [-1, 1]) { D.circle(g, s * 0.72, -0.18, 0.2); D.circle(g, s * 0.72, 0.18, 0.2); }
    D.line(g, [[-0.55, -0.12], [0.55, -0.12]]); D.line(g, [[-0.55, 0.12], [0.55, 0.12]]);
  },
  bolt(g) {
    D.line(g, [[0.15, -0.9], [-0.45, 0.1], [0.0, 0.1], [-0.2, 0.9], [0.5, -0.2], [0.05, -0.2], [0.35, -0.9]], true);
  },
  star(g) {
    const pts = [];
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.42 : 0.95, a = -Math.PI / 2 + (i * Math.PI) / 5; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    D.line(g, pts, true);
  },
  heart(g) {
    g.beginPath(); g.moveTo(0, 0.8);
    g.bezierCurveTo(-1.1, 0.0, -0.7, -0.95, 0, -0.35);
    g.bezierCurveTo(0.7, -0.95, 1.1, 0.0, 0, 0.8); g.stroke();
  },
  spiral(g) {
    g.beginPath();
    for (let t = 0; t <= 1; t += 0.01) { const a = t * TAU * 2.6, r = 0.08 + t * 0.85; (t ? g.lineTo : g.moveTo).call(g, Math.cos(a) * r, Math.sin(a) * r); }
    g.stroke();
  },
  arrow(g) {
    D.quad(g, -0.85, 0.5, -0.1, -0.6, 0.75, -0.15);
    D.line(g, [[0.35, -0.45], [0.8, -0.13], [0.42, 0.22]]);
  },
  flower(g, rnd) {
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; D.circle(g, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.33); }
    g.save(); g.globalCompositeOperation = 'destination-out'; D.dot(g, 0, 0, 0.36); g.restore();
    D.circle(g, 0, 0, 0.32); D.face(g, rnd, 0, 0.02, 0.3);
  },
  crown(g) {
    D.line(g, [[-0.8, 0.45], [-0.85, -0.45], [-0.4, -0.05], [0, -0.6], [0.4, -0.05], [0.85, -0.45], [0.8, 0.45]], true);
    D.line(g, [[-0.8, 0.25], [0.8, 0.25]]);
    for (const x of [-0.85, 0, 0.85]) D.dot(g, x, x ? -0.55 : -0.72, 0.1);
  },
  stamp(g, rnd) {
    // perforated edge: a run of small bites round a rectangle, a little picture inside
    const w = 0.7, h = 0.9, n = 6;
    g.beginPath();
    const edge = (x0, y0, x1, y1) => {
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) / 2;
        const ax = x0 + (x1 - x0) * t0, ay = y0 + (y1 - y0) * t0;
        const mx = x0 + (x1 - x0) * tm, my = y0 + (y1 - y0) * tm;
        const nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny);
        if (i === 0) g.lineTo(ax, ay);
        g.quadraticCurveTo(mx - (nx / nl) * 0.09, my - (ny / nl) * 0.09, x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1);
      }
    };
    g.moveTo(-w, -h); edge(-w, -h, w, -h); edge(w, -h, w, h); edge(w, h, -w, h); edge(-w, h, -w, -h);
    g.stroke();
    D.rrect(g, -w * 0.7, -h * 0.7, w * 1.4, h * 1.1, 0.06);
    if (rnd() < 0.5) D.line(g, [[-0.4, 0.25], [-0.1, -0.15], [0.1, 0.08], [0.3, -0.25], [0.45, 0.25]]); // mountains
    else { D.circle(g, 0, -0.08, 0.22); D.line(g, [[0, -0.55], [0, -0.38]]); }                        // a sun
    D.line(g, [[-0.35, 0.7], [0.35, 0.7]]);
  },
  coin(g, rnd) {
    if (rnd() < 0.4) {
      // a short stack, seen from the side
      for (let i = 0; i < 3; i++) { const y = 0.45 - i * 0.28; D.rrect(g, -0.75, y - 0.14, 1.5, 0.28, 0.14); }
      g.beginPath(); g.ellipse(0, -0.48, 0.75, 0.25, 0, 0, TAU); g.stroke();
    } else {
      D.circle(g, 0, 0, 0.9); D.circle(g, 0, 0, 0.66);
      // a star stamped in the middle, and ridges round the rim
      const pts = [];
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.16 : 0.38, a = -Math.PI / 2 + (i * Math.PI) / 5; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      D.line(g, pts, true);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; D.line(g, [[Math.cos(a) * 0.72, Math.sin(a) * 0.72], [Math.cos(a) * 0.84, Math.sin(a) * 0.84]]); }
    }
  },
  sticker(g, rnd) {
    // a sticker with its corner peeling back
    g.beginPath();
    g.moveTo(-0.75, -0.6); g.lineTo(0.75, -0.6); g.lineTo(0.75, 0.25); g.lineTo(0.3, 0.75); g.lineTo(-0.75, 0.75); g.closePath();
    g.stroke();
    D.line(g, [[0.75, 0.25], [0.35, 0.3], [0.3, 0.75]]);
    if (rnd() < 0.5) D.face(g, rnd, -0.15, 0, 0.7);
    else { D.circle(g, -0.15, 0.02, 0.3); D.dot(g, -0.15, 0.02, 0.1); }
  },
};

/* ── the owner's own things ── */
const THEME = {
  psButtons(g) {
    // the four symbols, two by two
    const s = 0.32;
    D.line(g, [[-0.45, -0.45 - s * 0.9], [-0.45 - s, -0.45 + s * 0.7], [-0.45 + s, -0.45 + s * 0.7]], true); // triangle
    D.circle(g, 0.45, -0.45, s);                                                                          // circle
    D.line(g, [[-0.45 - s, 0.45 - s], [-0.45 + s, 0.45 + s]]); D.line(g, [[-0.45 - s, 0.45 + s], [-0.45 + s, 0.45 - s]]); // cross
    D.rrect(g, 0.45 - s, 0.45 - s, s * 2, s * 2, 0.05);                                                  // square
  },
  psSymbol(g, rnd) {
    const k = Math.floor(rnd() * 4);
    if (k === 0) D.line(g, [[0, -0.8], [-0.75, 0.55], [0.75, 0.55]], true);
    else if (k === 1) D.circle(g, 0, 0, 0.75);
    else if (k === 2) { D.line(g, [[-0.7, -0.7], [0.7, 0.7]]); D.line(g, [[-0.7, 0.7], [0.7, -0.7]]); }
    else D.rrect(g, -0.68, -0.68, 1.36, 1.36, 0.1);
  },
  controller(g) {
    g.beginPath();
    g.moveTo(-0.45, -0.42); g.lineTo(0.45, -0.42);
    g.bezierCurveTo(0.85, -0.42, 0.98, -0.1, 1.0, 0.35);
    g.bezierCurveTo(1.02, 0.72, 0.65, 0.78, 0.5, 0.45);
    g.lineTo(0.3, 0.12); g.lineTo(-0.3, 0.12); g.lineTo(-0.5, 0.45);
    g.bezierCurveTo(-0.65, 0.78, -1.02, 0.72, -1.0, 0.35);
    g.bezierCurveTo(-0.98, -0.1, -0.85, -0.42, -0.45, -0.42);
    g.stroke();
    // d-pad
    D.line(g, [[-0.62, -0.08], [-0.62, -0.32]]); D.line(g, [[-0.74, -0.2], [-0.5, -0.2]]);
    // buttons
    for (const [x, y] of [[0.62, -0.32], [0.5, -0.2], [0.74, -0.2], [0.62, -0.08]]) D.dot(g, x, y, 0.05);
    D.circle(g, -0.22, 0.02, 0.09); D.circle(g, 0.22, 0.02, 0.09);
  },
  laptop(g) {
    D.rrect(g, -0.7, -0.65, 1.4, 0.95, 0.06);
    D.rrect(g, -0.58, -0.54, 1.16, 0.72, 0.03);
    D.line(g, [[-0.9, 0.3], [0.9, 0.3], [0.8, 0.5], [-0.8, 0.5]], true);
    D.line(g, [[-0.15, 0.4], [0.15, 0.4]]);
    // a little </> on the screen
    D.line(g, [[-0.2, -0.33], [-0.32, -0.18], [-0.2, -0.03]]); D.line(g, [[0.2, -0.33], [0.32, -0.18], [0.2, -0.03]]);
    D.line(g, [[0.05, -0.36], [-0.05, 0]]);
  },
  tennisBall(g) {
    D.circle(g, 0, 0, 0.85);
    D.arc(g, -1.15, 0, 0.78, -0.72, 0.72);
    D.arc(g, 1.15, 0, 0.78, Math.PI - 0.72, Math.PI + 0.72);
  },
  tennisRacket(g) {
    g.beginPath(); g.ellipse(0, -0.35, 0.48, 0.58, 0, 0, TAU); g.stroke();
    for (const x of [-0.24, 0, 0.24]) D.line(g, [[x, -0.88], [x, 0.18]]);
    for (const y of [-0.65, -0.4, -0.15, 0.08]) D.line(g, [[-0.42, y], [0.42, y]]);
    D.line(g, [[-0.12, 0.22], [-0.07, 0.95]]); D.line(g, [[0.12, 0.22], [0.07, 0.95]]);
    D.line(g, [[-0.08, 0.6], [0.08, 0.6]]);
  },
  shuttlecock(g) {
    D.arc(g, 0, 0.55, 0.3, 0, Math.PI);
    D.line(g, [[-0.3, 0.55], [0.3, 0.55]]);
    D.line(g, [[-0.28, 0.5], [-0.72, -0.8]]); D.line(g, [[0.28, 0.5], [0.72, -0.8]]);
    D.quad(g, -0.72, -0.8, 0, -0.62, 0.72, -0.8);
    for (const x of [-0.24, 0, 0.24]) D.line(g, [[x * 0.5, 0.48], [x * 1.6, -0.72]]);
    D.line(g, [[-0.48, -0.12], [0.48, -0.12]]);
  },
  badmintonRacket(g) {
    g.beginPath(); g.ellipse(0, -0.5, 0.36, 0.44, 0, 0, TAU); g.stroke();
    for (const x of [-0.18, 0, 0.18]) D.line(g, [[x, -0.88], [x, -0.12]]);
    for (const y of [-0.72, -0.5, -0.28]) D.line(g, [[-0.32, y], [0.32, y]]);
    D.line(g, [[0, -0.06], [0, 0.95]]);
    D.rrect(g, -0.08, 0.5, 0.16, 0.45, 0.06);
  },
  motorcycle(g) {
    // wheels, with hubs
    D.circle(g, -0.6, 0.36, 0.34); D.circle(g, 0.62, 0.36, 0.34);
    D.circle(g, -0.6, 0.36, 0.1); D.circle(g, 0.62, 0.36, 0.1);
    // swingarm, engine and exhaust
    D.line(g, [[-0.6, 0.36], [-0.1, 0.22]]);
    D.rrect(g, -0.18, 0.0, 0.42, 0.32, 0.06);
    D.line(g, [[-0.08, 0.32], [-0.38, 0.28], [-0.62, 0.12]]);
    // seat, tank, rear fender
    D.line(g, [[-0.72, -0.08], [-0.15, -0.12]]);
    D.quad(g, -0.15, -0.12, 0.12, -0.42, 0.38, -0.16);
    D.line(g, [[-0.15, -0.12], [0.38, -0.16]]);
    D.arc(g, -0.6, 0.36, 0.46, Math.PI * 1.05, Math.PI * 1.55);
    // front fork, handlebar, headlight
    D.line(g, [[0.34, -0.22], [0.62, 0.36]]);
    D.line(g, [[0.3, -0.36], [0.4, -0.3], [0.5, -0.4]]);
    D.circle(g, 0.55, -0.12, 0.09);
  },
};

// creatures and things that stand upright only lean a little; symbols can lie any way
const UPRIGHT = new Set(['cloud', 'blob', 'ghost', 'crown', 'stamp', 'sticker', 'controller', 'laptop', 'motorcycle', 'flower', 'psButtons']);

/* ── the filler between doodles ── */
function filler(g, rnd, lw) {
  const k = rnd();
  if (k < 0.4) D.dot(g, 0, 0, Math.max(0.28, lw * 0.9));
  else if (k < 0.62) { D.line(g, [[-0.6, 0], [0.6, 0]]); D.line(g, [[0, -0.6], [0, 0.6]]); }
  else if (k < 0.8) for (const y of [-0.5, 0, 0.5]) D.line(g, [[-0.6, y], [0.6, y]]);
  else if (k < 0.92) D.circle(g, 0, 0, 0.55);
  else D.arc(g, 0, 0, 0.55, 0.2, 4.6);
}

/** Draws the wall on a w × h canvas context. */
export function drawDoodle(ctx, w, h, params = {}) {
  const p = { ...DOODLE_DEFAULTS, ...params };
  const rand = rng(p.seed);
  const long = Math.max(w, h), unit = long / 1400;
  const lw = p.weight * unit;

  // everything opaque on one layer, laid on the card once at the ink: crossings never darken
  const layer = document.createElement('canvas');
  layer.width = w; layer.height = h;
  const g = layer.getContext('2d');
  g.strokeStyle = g.fillStyle = p.ink;
  g.lineCap = 'round'; g.lineJoin = 'round';

  // the wall starts along one side and thins out across the canvas: `strength` is 1 at
  // that side and 0 at `reach`; doodles are kept less often, and inked fainter, as it falls
  const side = p.side === 'auto' ? (w >= h ? 'right' : 'top') : p.side;
  const across = (x, y) => (side === 'left' ? x / w : side === 'right' ? 1 - x / w : side === 'top' ? y / h : 1 - y / h);
  const strength = (x, y) => {
    const t = Math.min(1, Math.max(0, across(x, y) / p.reach));
    return 1 - t * t * (3 - 2 * t);
  };

  const placed = [];
  const fits = (x, y, r, pad) => {
    for (const c of placed) if (Math.hypot(c.x - x, c.y - y) < c.r + r + pad) return false;
    return true;
  };
  const classic = Object.keys(CLASSIC), theme = Object.keys(THEME);

  // doodles: largest first, kept only where they touch nothing
  const rMax = 62 * p.size * unit, rMin = 15 * p.size * unit, pad = lw * (1.2 + 1.2 * p.gap);
  const PASSES = 10;
  for (let pass = 0; pass < PASSES; pass++) {
    const r0 = rMax - ((rMax - rMin) * pass) / (PASSES - 1);
    for (let tries = 0; tries < 2200; tries++) {
      const r = r0 * (0.85 + rand() * 0.3);
      const x = -r * 0.4 + rand() * (w + r * 0.8), y = -r * 0.4 + rand() * (h + r * 0.8);
      if (rand() > strength(x, y) ** 0.8 || !fits(x, y, r, pad)) continue;
      placed.push({ x, y, r });
      const own = rand() < p.theme;
      const name = own ? theme[Math.floor(rand() * theme.length)] : classic[Math.floor(rand() * classic.length)];
      const turn = UPRIGHT.has(name) ? (rand() - 0.5) * 0.6 : rand() * TAU;
      g.save();
      g.translate(x, y); g.rotate(turn); g.scale(r, r);
      g.lineWidth = lw / r;
      (own ? THEME : CLASSIC)[name](g, rand);
      g.restore();
    }
  }
  // filler: dots, crosses, dashes and rings in what's left
  const fMax = rMin * 0.6, fMin = Math.max(lw * 1.1, rMin * 0.25);
  for (let tries = 0; tries < 7000 * p.filler; tries++) {
    const r = fMin + rand() * (fMax - fMin);
    const x = rand() * w, y = rand() * h;
    if (rand() > strength(x, y) || !fits(x, y, r, lw * 2.2)) continue;
    placed.push({ x, y, r });
    g.save();
    g.translate(x, y); g.rotate(rand() * TAU); g.scale(r, r);
    g.lineWidth = lw / r;
    filler(g, rand, lw / r);
    g.restore();
  }

  // fade the ink out across the canvas, from the side it starts on
  const [x0, y0, x1, y1] = side === 'left' ? [0, 0, w * p.reach, 0] : side === 'right' ? [w, 0, w * (1 - p.reach), 0]
    : side === 'top' ? [0, 0, 0, h * p.reach] : [0, h, 0, h * (1 - p.reach)];
  const fade = g.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i <= 8; i++) { const t = i / 8; fade.addColorStop(t, `rgba(0,0,0,${(1 - t * t * (3 - 2 * t)).toFixed(3)})`); }
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = fade;
  g.fillRect(0, 0, w, h);

  ctx.save();
  ctx.globalAlpha = p.alpha;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}

/** The wall as an image the card can use; resolves to a blob URL. */
export function printDoodle(w, h, params = {}) {
  return new Promise((resolve) => {
    const run = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(null); return; }
      drawDoodle(ctx, w, h, params);
      canvas.toBlob((b) => resolve(b ? URL.createObjectURL(b) : null), 'image/png');
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 1500 });
    else setTimeout(run, 60);
  });
}

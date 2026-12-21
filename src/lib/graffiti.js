/*
 * Tag: a generative graffiti print for the card stock. (philosophy: docs/card-print-tag.md,
 * viewer: docs/graffiti-viewer.html)
 *
 * A handstyle tag that spells nothing: glyph-motions (loops, downstrokes, hooks,
 * zigzags) laid along a rising baseline and joined into one spline, painted like spray:
 * a pressure that drifts along the stroke, a dense core, a cloud of overspray around it,
 * and drips running down where the paint pooled. Same params → same print. Canvas 2D.
 */

export const TAG_DEFAULTS = {
  seed: 71,
  tags: 1,          // how many tags on the card
  glyphs: 7,        // glyph-motions per tag
  height: 0.2,      // letter height, as a share of the canvas's short side
  slant: 0.18,      // how steeply the baseline rises
  width: 20,        // nozzle width, at a 1400px long side
  spray: 1,         // how far the overspray scatters (× the width)
  drips: 0.8,       // how readily paint pools and runs
  alpha: 0.1,       // ink of the paint (core and drips)
  mist: 0.07,       // ink of the overspray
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

/** Catmull-Rom through points → a dense polyline. */
function spline(pts, steps) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** One tag's control points, in a frame where x runs along the baseline and y is up. */
function glyphPath(rand, glyphs, H) {
  const pts = [[0, 0]];
  let x = 0;
  const jit = () => (rand() - 0.5) * 0.18 * H;
  for (let g = 0; g < glyphs; g++) {
    const h = H * (0.75 + rand() * 0.5), w = H * (0.42 + rand() * 0.38);
    const kind = rand();
    if (kind < 0.3) {
      // a loop: up, round over the top, back down through the start
      pts.push([x + w * 0.15 + jit(), h * 0.9 + jit()], [x + w * 0.75 + jit(), h + jit()], [x + w * 0.55 + jit(), h * 0.25 + jit()], [x + w * 0.2, h * 0.05]);
    } else if (kind < 0.55) {
      // a tall downstroke with a kick
      pts.push([x + w * 0.2 + jit(), h * 1.15 + jit()], [x + w * 0.3 + jit(), -h * 0.08 + jit()], [x + w * 0.7 + jit(), h * 0.15 + jit()]);
    } else if (kind < 0.8) {
      // a zigzag
      pts.push([x + w * 0.3 + jit(), h + jit()], [x + w * 0.55 + jit(), 0 + jit()], [x + w * 0.85 + jit(), h * 0.8 + jit()]);
    } else {
      // a hook: a curl that drops below the line
      pts.push([x + w * 0.4 + jit(), h * 0.7 + jit()], [x + w * 0.8 + jit(), h * 0.2 + jit()], [x + w * 0.45 + jit(), -h * 0.35 + jit()], [x + w * 0.2 + jit(), -h * 0.05]);
    }
    x += w * (0.85 + rand() * 0.3);
  }
  // the flourish: a long underline sweeping back
  pts.push([x + H * 0.3, H * 0.3], [x * 0.55, -H * 0.42 + jit()], [x * 0.1, -H * 0.3]);
  return { pts, length: x };
}

/** Draws the print on a w × h canvas context. */
export function drawTag(ctx, w, h, params = {}) {
  const p = { ...TAG_DEFAULTS, ...params };
  const rand = rng(p.seed);
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
  const long = Math.max(w, h), short = Math.min(w, h), unit = long / 1400;
  const W = p.width * unit;

  // paint and overspray go on their own layers at full strength, then onto the card once at
  // their ink level, so overlapping strokes never stack into beads
  const layer = () => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.lineCap = 'round'; g.lineJoin = 'round';
    return { c, g };
  };
  const paint = layer(), mist = layer();
  const solid = rgba(p.ink, 1);

  for (let n = 0; n < p.tags; n++) {
    const H = p.height * short * (0.8 + rand() * 0.4);
    const { pts, length } = glyphPath(rand, Math.max(2, Math.round(p.glyphs + (rand() - 0.5) * 2)), H);
    // place it: fit the tag within ~80% of the width, at a seeded spot, rising by the slant
    const fit = Math.min(1, (w * 0.8) / length);
    const ang = -(p.slant * (0.7 + rand() * 0.6));
    const ox = w * 0.1 + rand() * Math.max(0, w * 0.8 - length * fit);
    const oy = h * (0.35 + rand() * 0.4);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const place = ([x, y]) => [ox + (x * ca + y * sa) * fit, oy + (x * sa - y * ca) * fit];
    const line = spline(pts.map(place), 14);

    // pressure: drifts along the stroke like a wrist
    const f1 = 2 + rand() * 3, f2 = 7 + rand() * 6, ph1 = rand() * 6, ph2 = rand() * 6;
    const pressure = (t) => 0.55 + 0.3 * Math.sin(t * f1 + ph1) + 0.15 * Math.sin(t * f2 + ph2);

    // overspray first, so the core sits on top of it
    for (let i = 1; i < line.length; i++) {
      const t = i / line.length, pr = pressure(t * Math.PI * 2);
      const [x, y] = line[i];
      const count = Math.round(14 * pr * p.spray + 3);
      for (let k = 0; k < count; k++) {
        const r = Math.abs(gauss()) * W * p.spray * (0.8 + pr);
        const a = rand() * Math.PI * 2;
        mist.g.fillStyle = rgba(p.ink, 1 - Math.min(1, r / (W * p.spray * 2.6)));
        mist.g.beginPath();
        mist.g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, (0.6 + rand() * 1.1) * unit, 0, Math.PI * 2);
        mist.g.fill();
      }
    }
    // the core: the line itself, its width following the pressure
    paint.g.strokeStyle = solid;
    for (let i = 1; i < line.length; i++) {
      const t = i / line.length, pr = pressure(t * Math.PI * 2);
      paint.g.lineWidth = W * (0.3 + 0.7 * pr);
      paint.g.beginPath();
      paint.g.moveTo(line[i - 1][0], line[i - 1][1]);
      paint.g.lineTo(line[i][0], line[i][1]);
      paint.g.stroke();
    }
    // drips: where the stroke runs flat and the pressure is high, paint pools and runs down
    let since = 0;
    for (let i = 2; i < line.length; i++) {
      since++;
      const t = i / line.length, pr = pressure(t * Math.PI * 2);
      const dx = line[i][0] - line[i - 1][0], dy = line[i][1] - line[i - 1][1];
      const flat = Math.abs(dy) < Math.abs(dx) * 0.35;
      if (!flat || pr < 0.6 || since < 26 || rand() > p.drips * 0.14) continue;
      since = 0;
      const [x, y] = line[i];
      const len = (24 + rand() * 110) * unit * (0.6 + pr) * (0.5 + p.drips);
      const dw = W * (0.2 + 0.16 * pr);
      for (let s = 0; s < 12; s++) {
        const a = s / 12, b = (s + 1) / 12;
        paint.g.lineWidth = dw * (1 - a * 0.55);
        paint.g.beginPath();
        paint.g.moveTo(x + Math.sin(a * 3) * unit, y + len * a);
        paint.g.lineTo(x + Math.sin(b * 3) * unit, y + len * b);
        paint.g.stroke();
      }
      paint.g.fillStyle = solid;
      paint.g.beginPath();
      paint.g.arc(x + Math.sin(3) * unit, y + len, dw * 0.75, 0, Math.PI * 2);
      paint.g.fill();
    }
  }
  ctx.save();
  ctx.globalAlpha = p.mist;
  ctx.drawImage(mist.c, 0, 0);
  ctx.globalAlpha = p.alpha;
  ctx.drawImage(paint.c, 0, 0);
  ctx.restore();
}

/** The print as an image the card can use; resolves to a blob URL. */
export function printTag(w, h, params = {}) {
  return new Promise((resolve) => {
    const run = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(null); return; }
      drawTag(ctx, w, h, params);
      canvas.toBlob((b) => resolve(b ? URL.createObjectURL(b) : null), 'image/png');
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 1200 });
    else setTimeout(run, 60);
  });
}

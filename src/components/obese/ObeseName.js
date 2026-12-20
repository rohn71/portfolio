import React, { useEffect, useRef } from 'react';
import { renderSvg } from './render';
import spec from './spec.json';
import './ObeseName.css';

// Cursor-reactive Obese Type (Zane Chen, MIT — github.com/czl9707/weird-type).
// Column/row widths follow a quadratic progression (N + i*x)^2; the cursor's
// offset from the block centre sets x and reverses the progression on the
// far side, so the letters swell away from the pointer.
const N = 150;
const X_MAX = 40;
const STEP = 1 / 48;
const HYST = STEP * 0.7;
const clamp = (v) => Math.max(-1, Math.min(1, v));

function progression(o, total) {
  const step = X_MAX * Math.abs(o);
  let w = [0, 1, 2, 3, 4].map((i) => Math.pow(N + i * step, 2));
  if (o < 0) w = w.reverse();
  const sum = w.reduce((a, b) => a + b, 0);
  w = w.map((v) => (v * total) / sum);
  const b = [0];
  for (let i = 0; i < 4; i++) b.push(b[i] + w[i]);
  b.push(total);
  return b;
}

// 3D extrusion (viewBox units, glyph canvas is 600 x 900)
const DEPTH = 14;
const DX = 3;
const DY = 4;
// depth colour runs from --name-ex-near to --name-ex-far (theme tokens)
const shade = (t) =>
  `color-mix(in srgb, var(--name-ex-far) ${Math.round(t * 100)}%, var(--name-ex-near))`;

const GRID = spec.grids['uniform-grid'];
const cache = new Map();

function inkD(ch, ux, uy, key) {
  const k = `${ch}|${key}`;
  let d = cache.get(k);
  if (!d) {
    d = renderSvg(spec.chars[ch], ux, uy).match(/ d="([^"]+)"/)[1];
    cache.set(k, d);
  }
  return d;
}

const glyphD = (ch) => inkD(ch, GRID.x, GRID.y, 'rest');

export default function ObeseName({ text, containerRef }) {
  const rootRef = useRef(null);
  const words = text.split(' ');

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const root = rootRef.current;
    const host = containerRef?.current || root;
    const paths = Array.from(root.querySelectorAll('path[data-ch]'));
    const target = { x: 0, y: 0 };
    let px = 0, py = 0, qx = 0, qy = 0, pending = false, raf = 0;
    const snap = (v, prev) => (Math.abs(v - prev) < HYST ? prev : Math.round(v * 48) / 48);

    const frame = () => {
      pending = false;
      const r = host.getBoundingClientRect();
      target.x = -clamp((px - (r.left + r.right) / 2) / (r.width / 2));
      target.y = clamp((py - (r.top + r.bottom) / 2) / (r.height / 2));
      const nx = snap(target.x, qx), ny = snap(target.y, qy);
      if (nx === qx && ny === qy) return;
      qx = nx; qy = ny;
      const ux = progression(qx, 600);
      const uy = progression(-qy, 900);
      const key = `${qx}|${qy}`;
      for (const p of paths) p.setAttribute('d', inkD(p.dataset.ch, ux, uy, key));
    };
    const onMove = (e) => {
      px = e.clientX;
      py = e.clientY;
      if (!pending) { pending = true; raf = requestAnimationFrame(frame); }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, [containerRef]);

  return (
    <span className="obese-name" ref={rootRef} aria-hidden="true">
      {words.map((word, wi) => (
        <span className="obese-word" key={wi}>
          {word.split('').map((ch, ci) =>
            spec.chars[ch] ? (
              <svg className="obese-glyph" viewBox="0 0 600 900" key={ci}>
                <defs>
                  <path id={`og-${wi}-${ci}`} data-ch={ch} d={glyphD(ch)} />
                </defs>
                {/* extrusion: far layers first, shaded light -> dark with depth */}
                {Array.from({ length: DEPTH }, (_, n) => DEPTH - n).map((i) => (
                  <use
                    key={i}
                    href={`#og-${wi}-${ci}`}
                    x={i * DX}
                    y={i * DY}
                    style={{ fill: shade(i / DEPTH) }}
                  />
                ))}
                <use className="obese-face" href={`#og-${wi}-${ci}`} />
              </svg>
            ) : null
          )}
          {wi === words.length - 1 && <i className="obese-dot" />}
        </span>
      ))}
    </span>
  );
}

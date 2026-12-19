import React, { useId } from 'react';
import { renderSvg } from './render';
import spec from './spec.json';
import './ObeseTitle.css';

// Section titles in Obese Type (Zane Chen, MIT), the face used for the name.
// Static (no cursor grid) and a shallower extrusion than the name, so they
// echo it without competing: off-white face, navy depth, yellow full stop.
const DEPTH = 8;
const DX = 3;
const DY = 4;
// depth colour runs from --title-ex-near to --title-ex-far (theme tokens)
const shade = (t) =>
  `color-mix(in srgb, var(--title-ex-far) ${Math.round(t * 100)}%, var(--title-ex-near))`;

const GRID = spec.grids['uniform-grid'];
const cache = new Map();
function glyphD(ch) {
  let d = cache.get(ch);
  if (!d) {
    d = renderSvg(spec.chars[ch], GRID.x, GRID.y).match(/ d="([^"]+)"/)[1];
    cache.set(ch, d);
  }
  return d;
}

/** <ObeseTitle as="h2" text="Say hello" /> → "SAY HELLO." in Obese, readable as plain text. */
export default function ObeseTitle({ text, as: Tag = 'h2', className = '' }) {
  const uid = useId().replace(/:/g, '');
  const words = text.toUpperCase().split(' ');

  return (
    <Tag className={`obese-title ${className}`} aria-label={`${text}.`}>
      <span className="obese-title-line" aria-hidden="true">
        {words.map((word, wi) => (
          <span className="obese-title-word" key={wi}>
            {word.split('').map((ch, ci) => {
              if (!spec.chars[ch]) return null;
              const id = `ot-${uid}-${wi}-${ci}`;
              return (
                <svg className="obese-title-glyph" viewBox="0 0 600 900" key={ci}>
                  <defs>
                    <path id={id} d={glyphD(ch)} />
                  </defs>
                  {Array.from({ length: DEPTH }, (_, n) => DEPTH - n).map((i) => (
                    <use key={i} href={`#${id}`} x={i * DX} y={i * DY} style={{ fill: shade(i / DEPTH) }} />
                  ))}
                  <use className="obese-title-face" href={`#${id}`} />
                </svg>
              );
            })}
            {wi === words.length - 1 && <i className="obese-title-dot" />}
          </span>
        ))}
      </span>
    </Tag>
  );
}

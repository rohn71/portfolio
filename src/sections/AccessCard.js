import React, { Suspense, useMemo, useRef, useState } from 'react';
import { PROFILE_IMAGE_PATH } from '../constants';
import { buildToken, TOKEN_HEADER, TOKEN_PAYLOAD } from '../lib/token';
import { useTilt } from '../hooks/useTilt';
import { useThemeContext } from '../hooks/ThemeContext';
import { CardView, WEBGL } from '../three/lazy';
import './AccessCard.css';

const NAME = 'Rohhun Laiju';
const CLAIMS = [
  ['Role', 'Software Engineer II'],
  ['Team', 'AI Agents & Marketplace'],
  ['Based in', 'Bangalore'],
];
const SEGMENTS = [
  { id: 'header', label: 'Header' },
  { id: 'payload', label: 'Payload' },
  { id: 'signature', label: 'Signature' },
];

function Json({ value, tone }) {
  const entries = Object.entries(value);
  return (
    <pre className="mono card-json">
      {'{\n'}
      {entries.map(([k, v], i) => (
        <span key={k}>
          {'  '}<span className="j-key">"{k}"</span>: <span className={`j-val j-val--${tone}`}>{JSON.stringify(v)}</span>
          {i < entries.length - 1 ? ',\n' : '\n'}
        </span>
      ))}
      {'}'}
    </pre>
  );
}

function FrontContent({ photoOk, onPhotoError }) {
  return (
    <>
      <div className="card-top">
        <img className="card-logo" src="/images/logo.png" alt="" width="36" height="36" />
        <span className="card-chip" aria-hidden="true" />
      </div>
      <div className="card-photo">
        {photoOk ? (
          <img src={PROFILE_IMAGE_PATH} alt="Rohhun smiling at a waterfront at night" width="1942" height="2154" onError={onPhotoError} />
        ) : (
          <span>RL</span>
        )}
      </div>
      <p className="card-name">{NAME}</p>
      <dl className="card-claims">
        {CLAIMS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
    </>
  );
}

function BackContent({ token, seg, setSeg }) {
  return (
    <>
      <p className="card-back-title">My token, decoded</p>
      <p className="mono card-token" aria-label="Encoded token">
        {SEGMENTS.map((s, i) => (
          <React.Fragment key={s.id}>
            <span className={`tok tok--${s.id}${seg === s.id ? ' is-on' : ''}`} onMouseEnter={() => setSeg(s.id)}>
              {token[s.id]}
            </span>
            {i < 2 && <span className="tok-dot">.</span>}
          </React.Fragment>
        ))}
      </p>
      <div className="seg card-seg" role="group" aria-label="Token part">
        {SEGMENTS.map(s => (
          <button key={s.id} type="button" aria-pressed={seg === s.id} onClick={() => setSeg(s.id)}>{s.label}</button>
        ))}
      </div>
      <div className="card-decoded" aria-live="polite">
        {seg === 'header' && <Json value={TOKEN_HEADER} tone="header" />}
        {seg === 'payload' && <Json value={TOKEN_PAYLOAD} tone="payload" />}
        {seg === 'signature' && (
          <p className="card-sig">
            ES256 over the header and payload.
            <br />
            This one is made up: the card is for show, not for sign-in.
          </p>
        )}
      </div>
    </>
  );
}

/* Without WebGL: the CSS card, flipped with a 3D transform. */
function CssCard({ flipped, setFlipped, back }) {
  const tiltRef = useTilt({ max: 9 });
  const [photoOk, setPhotoOk] = useState(true);
  return (
    <div className="card-tilt" ref={tiltRef}>
      <div className={`card-inner${flipped ? ' is-flipped' : ''}`}>
        <div className="card-face card-front" aria-hidden={flipped} inert={flipped ? '' : undefined} onClick={() => setFlipped(true)}>
          <FrontContent photoOk={photoOk} onPhotoError={() => setPhotoOk(false)} />
        </div>
        <div className="card-face card-back" aria-hidden={!flipped} inert={!flipped ? '' : undefined}>
          {back}
        </div>
      </div>
    </div>
  );
}

/* With WebGL: a lit three.js card. The front is painted into a texture; once the
   card has turned over, the interactive back appears as HTML over the back face. */
function GlCard({ flipped, setFlipped, back }) {
  const stageRef = useRef(null);
  const [theme] = useThemeContext();
  return (
    <div className="card-stage" ref={stageRef} onClick={() => !flipped && setFlipped(true)}>
      <Suspense fallback={<div className="card-face card-front card-placeholder" aria-hidden="true"><FrontContent photoOk onPhotoError={() => {}} /></div>}>
        <CardView className="card-view" stageRef={stageRef} flipped={flipped} theme={theme} photo={PROFILE_IMAGE_PATH} name={NAME} claims={CLAIMS} />
      </Suspense>
      <div className="sr-only" aria-hidden={flipped}>
        <p>{NAME}</p>
        <dl>{CLAIMS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </div>
      <div className={`card-face card-back card-overlay${flipped ? ' is-on' : ''}`} aria-hidden={!flipped} inert={!flipped ? '' : undefined}>
        {back}
      </div>
    </div>
  );
}

export default function AccessCard() {
  const token = useMemo(buildToken, []);
  const [flipped, setFlipped] = useState(false);
  const [seg, setSeg] = useState('payload');
  const back = <BackContent token={token} seg={seg} setSeg={setSeg} />;

  return (
    <div className="card-zone">
      {WEBGL
        ? <GlCard flipped={flipped} setFlipped={setFlipped} back={back} />
        : <CssCard flipped={flipped} setFlipped={setFlipped} back={back} />}
      <button type="button" className="card-flip" onClick={() => setFlipped(f => !f)}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 8a6 6 0 0 1 10.5-3.5L16 6M16 2.5V6h-3.5M16 12a6 6 0 0 1-10.5 3.5L4 14m0 3.5V14h3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {flipped ? 'Show the front' : 'Flip to decode my token'}
      </button>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { PROFILE_IMAGE_PATH } from '../constants';
import { buildToken, TOKEN_HEADER, TOKEN_PAYLOAD } from '../lib/token';
import { useTilt } from '../hooks/useTilt';
import './AccessCard.css';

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

export default function AccessCard() {
  const tiltRef = useTilt({ max: 9 });
  const token = useMemo(buildToken, []);
  const [flipped, setFlipped] = useState(false);
  const [seg, setSeg] = useState('payload');
  const [photoOk, setPhotoOk] = useState(true);

  return (
    <div className="card-zone">
      <div className="card-tilt" ref={tiltRef}>
        <div className={`card-inner${flipped ? ' is-flipped' : ''}`}>
          {/* front */}
          <div
            className="card-face card-front"
            aria-hidden={flipped}
            inert={flipped ? '' : undefined}
            onClick={() => setFlipped(true)}
          >
            <div className="card-top">
              <img className="card-logo" src="/images/logo.png" alt="" width="36" height="36" />
              <span className="card-chip" aria-hidden="true" />
            </div>
            <div className="card-photo">
              {photoOk ? (
                <img src={PROFILE_IMAGE_PATH} alt="Rohhun smiling at a waterfront at night" width="1942" height="2154" onError={() => setPhotoOk(false)} />
              ) : (
                <span>RL</span>
              )}
            </div>
            <p className="card-name">Rohhun Laiju</p>
            <dl className="card-claims">
              <div><dt>Role</dt><dd>Software Engineer II</dd></div>
              <div><dt>Team</dt><dd>AI Agents &amp; Marketplace</dd></div>
              <div><dt>Based in</dt><dd>Bangalore</dd></div>
            </dl>
          </div>

          {/* back */}
          <div className="card-face card-back" aria-hidden={!flipped} inert={!flipped ? '' : undefined}>
            <p className="card-back-title">My token, decoded</p>
            <p className="mono card-token" aria-label="Encoded token">
              {SEGMENTS.map((s, i) => (
                <React.Fragment key={s.id}>
                  <span
                    className={`tok tok--${s.id}${seg === s.id ? ' is-on' : ''}`}
                    onMouseEnter={() => setSeg(s.id)}
                  >
                    {token[s.id]}
                  </span>
                  {i < 2 && <span className="tok-dot">.</span>}
                </React.Fragment>
              ))}
            </p>
            <div className="seg card-seg" role="group" aria-label="Token part">
              {SEGMENTS.map(s => (
                <button key={s.id} type="button" aria-pressed={seg === s.id} onClick={() => setSeg(s.id)}>
                  {s.label}
                </button>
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
          </div>
        </div>
      </div>

      <button type="button" className="card-flip" onClick={() => setFlipped(f => !f)}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 8a6 6 0 0 1 10.5-3.5L16 6M16 2.5V6h-3.5M16 12a6 6 0 0 1-10.5 3.5L4 14m0 3.5V14h3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {flipped ? 'Show the front' : 'Flip to decode my token'}
      </button>
    </div>
  );
}

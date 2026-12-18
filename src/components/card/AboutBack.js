import React, { useState } from 'react';
import { PROFILE_IMAGE_PATH, BIO_PARAGRAPHS } from '../../constants';
import './AboutBack.css';

const FACTS = [
  { num: '1.5', unit: 'yrs', label: 'experience' },
  { num: '3+', label: 'hackathons' },
  { num: '∞', label: 'curiosity' },
];

/** Back of the card in the About pose: blob-framed photo popping off the left edge + bio. */
export default function AboutBack({ revealed = false }) {
  const [imageFailed, setImageFailed] = useState(false);
  const last = BIO_PARAGRAPHS.length - 1;

  return (
    <div className={`about-back${revealed ? ' is-revealed' : ''}`}>
      {/* blob-framed photo, half off the card's left edge */}
      <div className="about-photo">
        <div className="about-photo-frame">
          {!imageFailed ? (
            <img
              src={PROFILE_IMAGE_PATH}
              alt="Rohhun Laiju"
              className="about-photo-img"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="about-photo-placeholder">
              <span>add image at /public/images/profile.jpg</span>
            </div>
          )}
          <div className="about-photo-border" />
        </div>
      </div>

      <div className="about-copy">
        <h2 className="about-title">
          The short version<span className="about-title-dot">.</span>
        </h2>

        <div className="about-text">
          {BIO_PARAGRAPHS.map((text, i) => (
            <p key={i}>
              {i === last ? text.replace('Bangalore.', '').trimEnd() + ' ' : text}
              {i === last && (<><span className="about-place">Bangalore</span>.</>)}
            </p>
          ))}
        </div>

        <div className="about-stats">
          {FACTS.map((f) => (
            <div className="about-stat" key={f.label}>
              <span className="about-stat-num">
                {f.num}{f.unit && <small>{f.unit}</small>}
              </span>
              <span className="about-stat-label">{f.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

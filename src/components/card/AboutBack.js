import React, { useState } from 'react';
import { PROFILE_IMAGE_PATH, BIO_PARAGRAPHS } from '../../constants';
import ObeseTitle from '../obese/ObeseTitle';
import './AboutBack.css';

const FACTS = [
  { num: '1.5 yrs', label: 'experience' },
  { num: '3+', label: 'hackathons' },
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
            <div className="about-photo-placeholder" role="img" aria-label="Rohhun Laiju">
              <span aria-hidden="true">RL</span>
            </div>
          )}
        </div>
      </div>

      <div className="about-copy">
        <ObeseTitle className="about-title" text="The short version" />

        <div className="about-text">
          {BIO_PARAGRAPHS.map((text, i) => (
            <p key={i}>
              {i === last ? text.replace('Bangalore.', '').trimEnd() + ' ' : text}
              {i === last && (<><span className="about-place">Bangalore</span>.</>)}
            </p>
          ))}
        </div>

        <p className="about-facts">
          {FACTS.map((f) => (
            <span className="about-fact" key={f.label}>
              <strong>{f.num}</strong> {f.label}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}

import React, { forwardRef, useRef } from 'react';
import { CARD_NUMBER, NAME_TEXT, ROLE } from '../../constants';
import ObeseName from '../obese/ObeseName';
import '../HeroSection.css';

const YEAR = new Date().getFullYear();

// the player-card stats along the bottom
const STATS = [
  { label: 'Role', value: ROLE },
  { label: 'Based in', value: 'Bangalore' },
];

/**
 * Front of the card, laid out like a collectible trading card: a gold keyline
 * inside the edge, the 3D Obese name on a raised plate, and a stats strip.
 * Tilt and the foil's cursor position come from the card stage.
 */
const HeroFront = forwardRef(function HeroFront(_props, cardRef) {
  const nameRef = useRef(null);

  return (
    <div className="hero-card" ref={cardRef}>
      <div className="hero-row hero-row--top">
        <p className="hero-hello">hey, i'm</p>
        <span className="hero-no">
          <span className="hero-rarity" aria-hidden="true" />
          {CARD_NUMBER}
        </span>
      </div>

      <div className="hero-plate">
        <h1 ref={nameRef} className="hero-name" aria-label={NAME_TEXT}>
          <ObeseName text={NAME_TEXT} containerRef={nameRef} />
        </h1>
      </div>

      <dl className="hero-stats">
        {STATS.map((s) => (
          <div className="hero-stat" key={s.label}>
            <dt>{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="hero-row hero-row--bottom">
        <span className="hero-year">{YEAR}</span>
        <p className="flip-hint" aria-hidden="true">
          <span className="hint-fine">↻ click to flip</span>
          <span className="hint-touch">↻ tap to flip</span>
        </p>
      </div>
    </div>
  );
});

export default HeroFront;

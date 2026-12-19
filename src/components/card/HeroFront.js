import React, { forwardRef, useEffect, useRef } from 'react';
import { CARD_NO, NAME_TEXT, ROLES } from '../../constants';
import { useRoleCycle } from '../../hooks/useRoleCycle';
import ObeseName from '../obese/ObeseName';
import '../HeroSection.css';

/** Front of the card: the framed Obese name. Tilt comes from the card stage. */
const HeroFront = forwardRef(function HeroFront(_props, cardRef) {
  const { roleIdx, visible } = useRoleCycle(ROLES);
  const nameRef = useRef(null);
  const panelRef = useRef(null);

  // tell the foil layer where the see-through name window is, so it skips it
  useEffect(() => {
    const card = cardRef.current, panel = panelRef.current;
    if (!card || !panel) return undefined;
    const measure = () => {
      const fw = parseFloat(getComputedStyle(panel).borderLeftWidth) || 0;
      card.style.setProperty('--wx', `${panel.offsetLeft + fw}px`);
      card.style.setProperty('--wy', `${panel.offsetTop}px`);
      card.style.setProperty('--ww', `${panel.offsetWidth - 2 * fw}px`);
      card.style.setProperty('--wh', `${panel.offsetHeight}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(card);
    return () => ro.disconnect();
  }, [cardRef]);

  return (
    <div className="hero-card" ref={cardRef}>
      <div className="hero-bar hero-bar--top">
        <p className="hero-eyebrow">hey, i'm</p>
        <span className="card-no">{CARD_NO}</span>
      </div>

      <div className="hero-name-panel" ref={panelRef}>
        <h1 ref={nameRef} className="hero-name hero-name-interactive" aria-label={NAME_TEXT}>
          <ObeseName text={NAME_TEXT} containerRef={nameRef} />
        </h1>
      </div>

      <div className="hero-bottom">
        <p className="flip-hint" aria-hidden="true">
          <span className="hint-fine">↻ click to flip</span>
          <span className="hint-touch">↻ tap to flip</span>
        </p>
        <p className="hero-bottom-fill">
          <span className="hero-am">am a</span>
        </p>
        <p className="hero-role-box">
          <span className={`hero-role-text ${visible ? 'visible' : 'hidden'}`}>
            {ROLES[roleIdx]}
          </span>
        </p>
      </div>
    </div>
  );
});

export default HeroFront;

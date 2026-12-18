import React, { forwardRef, useEffect, useRef } from 'react';
import { NAME_TEXT, ROLES } from '../../constants';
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
      <p className="hero-bar hero-bar--top hero-eyebrow">hey, i'm</p>

      <div className="hero-name-panel" ref={panelRef}>
        <h1 ref={nameRef} className="hero-name hero-name-interactive" aria-label={NAME_TEXT}>
          <ObeseName text={NAME_TEXT} containerRef={nameRef} />
        </h1>
      </div>

      <div className="hero-bottom">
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

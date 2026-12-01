import React, { useRef } from 'react';
import { NAME_TEXT, ROLES } from '../constants';
import { useRoleCycle } from '../hooks/useRoleCycle';
import VariableProximity from './reactbits/VariableProximity';
import WaveUnderline from './icons/WaveUnderline';
import './HeroSection.css';

export default function HeroSection() {
  const { roleIdx, visible } = useRoleCycle(ROLES);
  const nameRef = useRef(null);

  return (
    <section id="hero" className="hero-section" data-section="SECTION 00 / HERO">
      <div className="hero-content">
        {/* eyebrow */}
        <p className="hero-eyebrow">
          <span>[</span>
          &nbsp;hey, i'm&nbsp;
          <span>]</span>
        </p>

        {/* big name */}
        <div className="hero-name-wrap">
          <h1 ref={nameRef} className="hero-name hero-name-interactive">
            <VariableProximity
              label={NAME_TEXT}
              containerRef={nameRef}
              fromFontVariationSettings="'wght' 550, 'opsz' 144"
              toFontVariationSettings="'wght' 900, 'opsz' 144"
              radius={140}
              falloff="gaussian"
              toColor="var(--accent)"
            />
            <span className="hero-name-accent">.</span>
          </h1>
          <div className="hero-name-wave" aria-hidden="true">
            <WaveUnderline />
          </div>
        </div>

        {/* animated role */}
        <p className={`hero-role ${visible ? 'visible' : 'hidden'}`}>
          ↳ &nbsp;{ROLES[roleIdx]}
        </p>

        {/* sub-line */}
        <p className="hero-sub" style={{ paddingTop: '8px' }}>
          building things for the web — currently at{' '}
          <span className="hero-company">Ping Identity</span>
        </p>

        {/* CTAs */}
        <div className="hero-ctas">
          <a href="#about" className="hero-btn hero-btn--primary">
            learn more
          </a>
          <a href="#connect" className="hero-btn hero-btn--outline">
            get in touch ↗
          </a>
        </div>
      </div>

      {/* scroll hint */}
      <div className="hero-scroll-hint">
        <span>scroll</span>
        <div className="hero-scroll-line" />
      </div>
    </section>
  );
}

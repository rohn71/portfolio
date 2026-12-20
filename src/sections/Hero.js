import React from 'react';
import AccessCard from './AccessCard';
import './Hero.css';

export default function Hero() {
  return (
    <section id="top" className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1 className="hero-name">Rohhun Laiju</h1>
          <p className="hero-sub">
            I build for the web at <span className="hl">Ping Identity</span>. Mostly React, mostly&nbsp;AI.
          </p>
          <div className="hero-actions">
            <a className="btn btn--primary" href="/Rohhun_Laiju_Resume.pdf" download="Rohhun_Laiju_Resume.pdf">
              Download CV
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10m0 0l-4-4m4 4l4-4M4 16h12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </a>
            <a className="btn btn--quiet" href="#contact">Say hello</a>
          </div>
        </div>
        <AccessCard />
      </div>
    </section>
  );
}

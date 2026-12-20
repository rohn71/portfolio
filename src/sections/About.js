import React, { useState } from 'react';
import { BIO_PARAGRAPHS } from '../constants';
import './About.css';

const BOLD = ['React', 'AI and identity', 'Node.js', 'backend and AI'];

const body = BIO_PARAGRAPHS.map((p, i) => (i === 0 ? p.replace(/^Hey, I'm Rohhun\.\s*/, '') : p));

// first occurrence of each phrase becomes bold
function splitBold(text, used) {
  let parts = [text];
  BOLD.forEach(phrase => {
    if (used.has(phrase)) return;
    parts = parts.flatMap(part => {
      if (typeof part !== 'string' || used.has(phrase)) return [part];
      const at = part.indexOf(phrase);
      if (at < 0) return [part];
      used.add(phrase);
      return [part.slice(0, at), { b: phrase }, part.slice(at + phrase.length)];
    });
  });
  return parts;
}

const RENDERED = (() => {
  const used = new Set();
  return body.map(p => splitBold(p, used));
})();

export default function About() {
  const [mode, setMode] = useState('rendered');

  return (
    <section id="about" className="section about">
      <div className="wrap about-grid">
        <div>
          <h2 className="section-head" data-reveal>Hey, I'm Rohhun.</h2>
          <p className="section-lede" data-reveal>
            At work I built a Lexical editor that switches between rich text and Markdown. Here's the same switch on my bio.
          </p>
          <div className="seg about-seg" role="group" aria-label="Bio view" data-reveal>
            <button type="button" aria-pressed={mode === 'rendered'} onClick={() => setMode('rendered')}>Rendered</button>
            <button type="button" aria-pressed={mode === 'markdown'} onClick={() => setMode('markdown')}>Markdown</button>
          </div>
        </div>

        <div className="about-stack" data-reveal>
          <div className={`about-view about-rendered${mode === 'rendered' ? ' is-on' : ''}`} aria-hidden={mode !== 'rendered'}>
            {RENDERED.map((parts, i) => (
              <p key={i}>
                {parts.map((part, k) => (typeof part === 'string' ? part : <strong key={k}>{part.b}</strong>))}
              </p>
            ))}
          </div>
          <pre className={`about-view about-md mono${mode === 'markdown' ? ' is-on' : ''}`} aria-hidden={mode !== 'markdown'}>
            {RENDERED.map((parts, i) => (
              <React.Fragment key={i}>
                {parts.map((part, k) =>
                  typeof part === 'string' ? part : (
                    <React.Fragment key={k}><span className="md-mark">**</span><span className="md-bold">{part.b}</span><span className="md-mark">**</span></React.Fragment>
                  )
                )}
                {i < RENDERED.length - 1 ? '\n\n' : ''}
              </React.Fragment>
            ))}
          </pre>
        </div>
      </div>
    </section>
  );
}

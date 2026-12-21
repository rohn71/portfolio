import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TIMELINE } from './card/CardStage';
import './Navbar.css';

const links = [
  { id: 'about',   label: 'About' },
  { id: 'skills',  label: 'Skills' },
  { id: 'resume',  label: 'Resume' },
  { id: 'connect', label: 'Connect' },
];

/**
 * Pill navigation. The active item swells into a big bubble and the whole
 * pill slides so that item sits in the middle of the screen.
 */
export default function Navbar({ active, onNavigate }) {
  const navRef = useRef(null);
  const trackRef = useRef(null);
  const [shift, setShift] = useState(0);

  // Hidden over the hero; it drops in from above the top edge as the card glides into
  // About (the second part of hero → about, after the flip), scrubbed by the scroll, and
  // rises away again on the way back up. Fully hidden, it is also out of the tab order.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = TIMELINE.aboutStart + (TIMELINE.aboutEnd - TIMELINE.aboutStart) * 0.4;
    const to = TIMELINE.aboutEnd;
    let raf = 0, hidden = null;
    const apply = () => {
      raf = 0;
      const H = window.innerHeight;
      const t = Math.min(1, Math.max(0, (window.scrollY - from * H) / ((to - from) * H)));
      // reduced motion: no slide, it is simply there once About is reached
      const p = reduce ? (t >= 0.5 ? 1 : 0) : 1 - (1 - t) ** 3; // ease-out: it arrives softly
      nav.style.transform = `translate3d(0, ${((p - 1) * 100).toFixed(2)}%, 0)`;
      nav.style.opacity = String(Math.min(1, p * 1.5).toFixed(3));
      const isHidden = p === 0;
      if (isHidden !== hidden) {
        hidden = isHidden;
        if (isHidden) nav.setAttribute('inert', ''); else nav.removeAttribute('inert');
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(apply); };
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const measure = () => {
      const item = track.querySelector('.pill-link.is-active');
      if (!item) { setShift(0); return; }
      // positions inside the track, so the current shift doesn't matter
      const itemCenter = item.offsetLeft + item.offsetWidth / 2;
      const want = track.offsetWidth / 2 - itemCenter;
      // keep the whole pill on screen: on narrow screens the end items can't
      // reach the exact centre without pushing the pill off the edge
      const navW = track.parentElement.offsetWidth;
      const restLeft = (navW - track.offsetWidth) / 2;
      const min = 8 - restLeft;
      const max = navW - 8 - restLeft - track.offsetWidth;
      setShift(min > max ? 0 : Math.max(min, Math.min(max, want)));
    };
    // re-measure once the bubble has finished growing
    measure();
    const t = setTimeout(measure, 380);
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); };
  }, [active]);

  const go = (e, id) => {
    e.preventDefault();
    onNavigate(id);
  };

  return (
    <nav className="pill-nav" ref={navRef} aria-label="Sections">
      <a href="#hero" className="pill-home" onClick={(e) => go(e, 'hero')} aria-label="Back to top">
        {/* the logo PNG (in public/) is a stencil painted in the theme's logo colour;
            the path is passed as a variable so the CSS bundler leaves it alone */}
        <span className="pill-home-img" style={{ '--logo-src': 'url(/images/logo.png)' }} aria-hidden="true" />
      </a>

      <div className="pill-track" ref={trackRef} style={{ transform: `translateX(${shift}px)` }}>
        {links.map((l) => (
          <a
            key={l.id}
            href={`#${l.id}`}
            className={`pill-link${active === l.id ? ' is-active' : ''}`}
            aria-current={active === l.id ? 'true' : undefined}
            onClick={(e) => go(e, l.id)}
          >
            {l.label}
          </a>
        ))}
      </div>
    </nav>
  );
}

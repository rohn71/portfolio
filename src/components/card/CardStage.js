import React, { useEffect, useRef, useState } from 'react';
import HeroFront from './HeroFront';
import AboutBack from './AboutBack';
import { gsap, ScrollTrigger } from '../../lib/smoothScroll';
import './CardStage.css';

/*
 * One card that lives above the page and changes pose per section.
 *
 * Layers (outer → inner):
 *   .card-pose    position, size, zoom
 *   .card-tilt    small lean toward the cursor (hero only)
 *   .card-flipper the flip
 *   .card-face    front (hero) or back (section content)
 *
 * Hero → About is scrubbed by scroll position, in three stages:
 *   1. FLIP     the card turns over in place
 *   2. MORPH    it zooms and slides right until it reaches the About pose
 *   3. REVEAL   once it has settled, the photo and the text come in
 * Scrolling back up plays the same stages in reverse.
 */

// scroll positions, in viewport heights from the top of the page
export const TIMELINE = {
  flipStart: 0.04,
  flipEnd: 0.3,
  morphEnd: 0.75, // About is fully settled here (nav "About" scrolls to this)
};

// the card leans toward the cursor on the hero only; the lean fades out
// during the flip and stays off for every other section
function writeLean(tilt, lean, k) {
  tilt.style.setProperty('--rx', (lean.ny * k).toFixed(3));
  tilt.style.setProperty('--ry', (lean.nx * k).toFixed(3));
}

const lerp = (a, b, t) => a + (b - a) * t;

function heroPose(W, H, size) {
  const w = size.w || Math.min(W - 32, 760);
  const h = size.h || 520;
  const below = 120; // room for the line + buttons under the card
  return { x: (W - w) / 2, y: Math.max(100, (H - h - below) / 2 + 30), w, h, scale: 1, bleed: 0 };
}

function aboutPose(W, H) {
  if (W <= 900) {
    return { x: 12, y: 150, w: W - 24, h: H - 170, scale: 1, bleed: 0 };
  }
  const scale = 1.04; // "a little zoomed in"
  const w = Math.min(1180, W * 0.72);
  const h = Math.min(H - 150, 600);
  const x = W * 0.31;
  const y = Math.max(104, (H - h) / 2 + 30);
  // part of the card runs off the right edge; keep the copy inside the screen
  const bleed = Math.max(0, x + w * (1 + (scale - 1) / 2) - W);
  return { x, y, w, h, scale, bleed };
}

export default function CardStage({ active, onNavigate }) {
  const heroRef = useRef(null);
  const poseRef = useRef(null);
  const tiltRef = useRef(null);
  const flipRef = useRef(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const tiltKRef = useRef(1);
  const leanRef = useRef({ nx: 0, ny: 0 });
  const [face, setFace] = useState('hero');
  const [revealed, setRevealed] = useState(false);
  const [heroLine, setHeroLine] = useState({ x: 0, y: 0, w: 0, shown: true });

  // sections past About aren't on the card yet: it slides away for those
  const away = active !== 'hero' && active !== 'about';
  const awayRef = useRef(away);
  awayRef.current = away;

  const renderRef = useRef(() => {});

  // ── drive the card from the scroll position (GSAP ScrollTrigger, scrubbed) ──
  useEffect(() => {
    const pose = poseRef.current, flipper = flipRef.current;
    if (!pose || !flipper) return undefined;
    const progress = { flip: 0, morph: 0 }; // 0 → 1 each, eased by the timeline
    let settleT = 0;
    let lastAway = awayRef.current;

    const render = () => {
      const W = window.innerWidth, H = window.innerHeight;
      const hero = heroPose(W, H, sizeRef.current);
      const about = aboutPose(W, H);

      // 1. flip: 0 → 180°. Front shows until edge-on, then the back.
      const angle = progress.flip * 180;
      const showBack = angle > 90;
      flipper.style.transform = `rotateY(${showBack ? 180 - angle : -angle}deg)`;

      // 2. morph: zoom + slide toward the About pose
      const m = progress.morph;
      const p = {};
      for (const k of Object.keys(hero)) p[k] = lerp(hero[k], about[k], m);

      // later sections: the card slides up and out
      const isAway = awayRef.current;
      const y = isAway ? -p.h - 160 : p.y;
      pose.style.width = `${p.w}px`;
      pose.style.height = `${p.h}px`;
      pose.style.opacity = isAway ? '0' : '1';
      pose.style.transform = `translate3d(${p.x}px, ${y}px, 0) scale(${p.scale})`;
      pose.style.setProperty('--card-h', `${p.h}px`);
      pose.style.setProperty('--bleed', `${p.bleed}px`);
      pose.classList.toggle('is-away', isAway);

      tiltKRef.current = isAway ? 0 : 1 - progress.flip;
      if (tiltRef.current) writeLean(tiltRef.current, leanRef.current, tiltKRef.current);
      setFace(showBack ? 'about' : 'hero');
      // 3. reveal once the card has settled
      setRevealed(m >= 0.995 && !isAway);
      const line = { x: hero.x, y: hero.y + hero.h + 26, w: hero.w, shown: progress.flip < 0.02 && !isAway };
      setHeroLine((old) => (
        old.x === line.x && old.y === line.y && old.w === line.w && old.shown === line.shown ? old : line
      ));

      // ease in and out of the "away" pose instead of snapping
      if (isAway !== lastAway) {
        lastAway = isAway;
        pose.classList.add('is-settling');
        clearTimeout(settleT);
        settleT = setTimeout(() => pose.classList.remove('is-settling'), 900);
      }
    };
    renderRef.current = render;

    // timeline time is measured in viewport heights of scroll, so the stage
    // boundaries in TIMELINE line up with the page; scrub smooths the motion
    const { flipStart, flipEnd, morphEnd } = TIMELINE;
    const tl = gsap.timeline({
      onUpdate: render,
      scrollTrigger: {
        start: 0,
        end: () => window.innerHeight * morphEnd,
        scrub: 0.4,
        invalidateOnRefresh: true,
      },
    });
    tl.to(progress, { flip: 1, duration: flipEnd - flipStart, ease: 'power2.inOut' }, flipStart)
      .to(progress, { morph: 1, duration: morphEnd - flipEnd, ease: 'power2.inOut' }, flipEnd);

    render();
    window.addEventListener('resize', render);
    const ro = new ResizeObserver(() => {
      const el = heroRef.current;
      if (el) sizeRef.current = { w: el.offsetWidth, h: el.offsetHeight };
      render();
      ScrollTrigger.refresh();
    });
    if (heroRef.current) ro.observe(heroRef.current);
    return () => {
      window.removeEventListener('resize', render);
      ro.disconnect();
      clearTimeout(settleT);
      tl.scrollTrigger?.kill();
      tl.kill();
    };
  }, []);

  // card leaves / comes back when the section changes
  useEffect(() => {
    renderRef.current();
  }, [away]);

  // ── lean toward the cursor; also feeds the foil highlight on the front ──
  useEffect(() => {
    const tilt = tiltRef.current;
    if (!tilt || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0, ex = 0, ey = 0;
    const apply = () => {
      raf = 0;
      const r = tilt.getBoundingClientRect();
      leanRef.current = {
        nx: Math.max(-1, Math.min(1, (ex - (r.left + r.right) / 2) / (window.innerWidth / 2))),
        ny: Math.max(-1, Math.min(1, (ey - (r.top + r.bottom) / 2) / (window.innerHeight / 2))),
      };
      writeLean(tilt, leanRef.current, tiltKRef.current);
      tilt.style.setProperty('--mx', `${Math.max(0, Math.min(100, ((ex - r.left) / r.width) * 100)).toFixed(1)}%`);
      tilt.style.setProperty('--my', `${Math.max(0, Math.min(100, ((ey - r.top) / r.height) * 100)).toFixed(1)}%`);
    };
    const onMove = (e) => { ex = e.clientX; ey = e.clientY; if (!raf) raf = requestAnimationFrame(apply); };
    window.addEventListener('pointermove', onMove);
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div className="card-stage">
      <div className="card-pose" ref={poseRef}>
        <div className="card-tilt" ref={tiltRef}>
          <div className="card-flipper" ref={flipRef}>
            <div className={`card-face card-face--front${face === 'hero' ? ' is-shown' : ''}`}>
              <HeroFront ref={heroRef} />
            </div>
            <div className={`card-face card-face--back${face !== 'hero' ? ' is-shown' : ''}`}>
              <AboutBack revealed={revealed} />
            </div>
          </div>
        </div>
      </div>

      {/* hero-only: line + buttons under the card */}
      <div
        className={`hero-extras${heroLine.shown ? ' is-shown' : ''}`}
        style={{ left: heroLine.x, top: heroLine.y, width: heroLine.w }}
      >
        <p className="hero-sub">
          building things for the web — currently at{' '}
          <span className="hero-company">Ping Identity</span>
        </p>
        <div className="hero-ctas">
          <a href="#about" className="hero-btn hero-btn--primary" onClick={(e) => { e.preventDefault(); onNavigate('about'); }}>
            learn more
          </a>
          <a href="#connect" className="hero-btn hero-btn--outline" onClick={(e) => { e.preventDefault(); onNavigate('connect'); }}>
            get in touch ↗
          </a>
        </div>
      </div>
    </div>
  );
}

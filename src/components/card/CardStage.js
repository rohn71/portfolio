import React, { useEffect, useRef, useState } from 'react';
import HeroFront from './HeroFront';
import AboutBack from './AboutBack';
import SkillsBack from './SkillsBack';
import ResumeBack from './ResumeBack';
import { gsap, ScrollTrigger } from '../../lib/smoothScroll';
import './CardStage.css';

/*
 * One card that lives above the page and changes pose per section.
 *
 * Layers (outer → inner):
 *   .card-pose    position, size, zoom, pitch tilt
 *   .card-tilt    small lean toward the cursor (hero only)
 *   .card-flipper the flip
 *   .card-face    front (hero) or back (section content)
 *
 * Every transition is scrubbed by scroll position, in three stages:
 *   1. FLIP     the card turns over in place (content swaps when it's edge-on)
 *   2. MORPH    it moves/zooms/tilts into the next section's pose
 *   3. REVEAL   once it has settled, that section's content comes in
 * Scrolling back up plays the same stages in reverse.
 *
 *   hero ──flip sideways──▶ about ──flip top-over──▶ skills ──flip top-over──▶ resume
 *
 * Resume is taller than the screen: once it has settled, further scrolling
 * slides the whole card up until its bottom edge is in view.
 */

// scroll positions, in viewport heights from the top of the page
export const TIMELINE = {
  // hero → about
  flipStart: 0.04,
  flipEnd: 0.3,
  morphEnd: 0.75, // About settled (nav "About" scrolls here)
  // about → skills
  flip2Start: 1.25,
  flip2End: 1.5,
  morph2End: 1.95, // Skills settled (nav "Skills" scrolls here)
  // skills → resume
  flip3Start: 2.45,
  flip3End: 2.7,
  morph3End: 3.1, // Resume settled, card top in view (nav "Resume" scrolls here)
};

const RESUME_TOP = 100;   // card top under the nav
const RESUME_BOTTOM = 56; // gap under the card once scrolled to its end

// the card leans toward the cursor on the hero only; the lean fades out
// during the flip and stays off for every other section
function writeLean(tilt, lean, k) {
  tilt.style.setProperty('--rx', (lean.ny * k).toFixed(3));
  tilt.style.setProperty('--ry', (lean.nx * k).toFixed(3));
}

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => {
  const out = {};
  for (const k of Object.keys(a)) out[k] = lerp(a[k], b[k], t);
  return out;
};

// ── poses: x, y = top-left on screen; rx = tilt back (deg); bleed = px off the right edge ──
function heroPose(W, H, size) {
  const w = size.w || Math.min(W - 32, 760);
  const h = size.h || 520;
  const below = 120; // room for the line + buttons under the card
  return { x: (W - w) / 2, y: Math.max(100, (H - h - below) / 2 + 30), w, h, rx: 0, scale: 1, bleed: 0 };
}

function aboutPose(W, H) {
  if (W <= 900) {
    return { x: 12, y: 150, w: W - 24, h: H - 170, rx: 0, scale: 1, bleed: 0 };
  }
  const scale = 1.04; // "a little zoomed in"
  const w = Math.min(1180, W * 0.72);
  const h = Math.min(H - 150, 600);
  const x = W * 0.31;
  const y = Math.max(104, (H - h) / 2 + 30);
  // part of the card runs off the right edge; keep the copy inside the screen
  const bleed = Math.max(0, x + w * (1 + (scale - 1) / 2) - W);
  return { x, y, w, h, rx: 0, scale, bleed };
}

// laid back like a pitch: far edge near the nav, near edge running off the bottom
function skillsPose(W, H) {
  if (W <= 900) {
    const w = W - 24;
    return { x: 12, y: 120, w, h: H * 0.95, rx: 22, scale: 1, bleed: 0 };
  }
  const w = Math.min(1000, W * 0.62);
  return { x: (W - w) / 2, y: 130, w, h: Math.min(900, H * 0.95), rx: 32, scale: 1, bleed: 0 };
}

// flat and tall: as tall as the resume itself, running off the bottom of the screen
function resumeWidth(W) {
  return W <= 900 ? W - 24 : Math.min(1050, W * 0.77);
}

function resumePose(W, H, contentH) {
  const w = resumeWidth(W);
  return { x: (W - w) / 2, y: RESUME_TOP, w, h: contentH || H * 1.6, rx: 0, scale: 1, bleed: 0 };
}

// how far the card slides up to bring its bottom edge into view
function resumeTravel(H, contentH) {
  return Math.max(0, contentH + RESUME_TOP + RESUME_BOTTOM - H);
}

export default function CardStage({ active, onNavigate }) {
  const heroRef = useRef(null);
  const poseRef = useRef(null);
  const tiltRef = useRef(null);
  const flipRef = useRef(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const measureRef = useRef(null);  // hidden copy of the resume, for its height
  const resumeHRef = useRef(0);
  const [resumeW, setResumeW] = useState(() => resumeWidth(window.innerWidth));
  const tiltKRef = useRef(1);
  const leanRef = useRef({ nx: 0, ny: 0 });
  const [face, setFace] = useState('hero');
  const [revealed, setRevealed] = useState(''); // which section's content is showing
  const [heroLine, setHeroLine] = useState({ x: 0, y: 0, w: 0, shown: true });

  // sections past Resume aren't on the card yet: it slides away for those
  const away = !['hero', 'about', 'skills', 'resume'].includes(active);
  const awayRef = useRef(away);
  awayRef.current = away;

  const renderRef = useRef(() => {});

  // ── drive the card from the scroll position (GSAP ScrollTrigger, scrubbed) ──
  useEffect(() => {
    const pose = poseRef.current, flipper = flipRef.current;
    if (!pose || !flipper) return undefined;
    // 0 → 1 each, eased by the timeline
    const progress = { flip: 0, morph: 0, flip2: 0, morph2: 0, flip3: 0, morph3: 0 };
    let settleT = 0;
    let lastAway = awayRef.current;

    const render = () => {
      const W = window.innerWidth, H = window.innerHeight;
      const hero = heroPose(W, H, sizeRef.current);
      const about = aboutPose(W, H);
      const skills = skillsPose(W, H);
      const resume = resumePose(W, H, resumeHRef.current);

      // ── flips: the face shown switches when the card is edge-on ──
      let shown;
      if (progress.flip3 > 0) {
        // skills → resume: top edge goes over again
        const a = progress.flip3 * 180;
        shown = a > 90 ? 'resume' : 'skills';
        flipper.style.transform = `rotateX(${a > 90 ? a - 180 : a}deg)`;
      } else if (progress.flip2 > 0) {
        // about → skills: top edge goes over (rotate around the horizontal axis)
        const a = progress.flip2 * 180;
        shown = a > 90 ? 'skills' : 'about';
        flipper.style.transform = `rotateX(${a > 90 ? a - 180 : a}deg)`;
      } else {
        // hero → about: sideways (rotate around the vertical axis)
        const a = progress.flip * 180;
        shown = a > 90 ? 'about' : 'hero';
        flipper.style.transform = `rotateY(${a > 90 ? 180 - a : -a}deg)`;
      }

      // ── morphs: blend poses ──
      const p = progress.morph3 > 0
        ? mix(skills, resume, progress.morph3)
        : progress.morph2 > 0
          ? mix(about, skills, progress.morph2)
          : mix(hero, about, progress.morph);

      // resume: past its settle point, scrolling slides the card up
      const travel = resumeTravel(H, resumeHRef.current);
      const read = Math.max(0, Math.min(travel, window.scrollY - TIMELINE.morph3End * H)) * progress.morph3;

      // later sections: the card slides up and out
      const isAway = awayRef.current;
      const y = isAway ? -p.h - 200 : p.y - read;
      pose.style.width = `${p.w}px`;
      pose.style.height = `${p.h}px`;
      pose.style.opacity = isAway ? '0' : '1';
      pose.style.transform = `translate3d(${p.x}px, ${y}px, 0) rotateX(${p.rx}deg) scale(${p.scale})`;
      pose.style.setProperty('--card-h', `${p.h}px`);
      pose.style.setProperty('--card-rx', p.rx.toFixed(2));
      pose.style.setProperty('--bleed', `${p.bleed}px`);
      pose.classList.toggle('is-away', isAway);

      tiltKRef.current = isAway ? 0 : 1 - progress.flip;
      if (tiltRef.current) writeLean(tiltRef.current, leanRef.current, tiltKRef.current);
      setFace(shown);

      // ── reveal once the card has settled in a pose ──
      let reveal = '';
      if (!isAway) {
        if (progress.morph3 >= 0.995) reveal = 'resume';
        else if (progress.morph2 >= 0.995 && progress.flip3 === 0) reveal = 'skills';
        else if (progress.morph >= 0.995 && progress.flip2 === 0) reveal = 'about';
      }
      setRevealed(reveal);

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
    const T = TIMELINE;
    const tl = gsap.timeline({
      onUpdate: render,
      scrollTrigger: {
        start: 0,
        end: () => window.innerHeight * T.morph3End,
        scrub: 0.4,
        invalidateOnRefresh: true,
      },
    });
    const ease = 'power2.inOut';
    tl.to(progress, { flip: 1, duration: T.flipEnd - T.flipStart, ease }, T.flipStart)
      .to(progress, { morph: 1, duration: T.morphEnd - T.flipEnd, ease }, T.flipEnd)
      .to(progress, { flip2: 1, duration: T.flip2End - T.flip2Start, ease }, T.flip2Start)
      .to(progress, { morph2: 1, duration: T.morph2End - T.flip2End, ease }, T.flip2End)
      .to(progress, { flip3: 1, duration: T.flip3End - T.flip3Start, ease }, T.flip3Start)
      .to(progress, { morph3: 1, duration: T.morph3End - T.flip3End, ease }, T.flip3End);

    // resume height → card height, and the extra page length the card needs
    // to slide its whole length past the screen (read by the Resume spacer)
    const measureResume = () => {
      const el = measureRef.current;
      if (!el) return;
      const h = el.offsetHeight + 2; // + the back face's top and bottom border
      resumeHRef.current = h;
      document.documentElement.style.setProperty(
        '--resume-travel', `${resumeTravel(window.innerHeight, h)}px`,
      );
    };
    measureResume();

    const onResize = () => {
      setResumeW(resumeWidth(window.innerWidth));
      render();
    };
    // the plain scroll listener keeps the resume slide in step once the timeline has ended
    const onScroll = () => render();

    render();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    const ro = new ResizeObserver(() => {
      const el = heroRef.current;
      if (el) sizeRef.current = { w: el.offsetWidth, h: el.offsetHeight };
      render();
      ScrollTrigger.refresh();
    });
    if (heroRef.current) ro.observe(heroRef.current);
    const roResume = new ResizeObserver(() => {
      measureResume();
      render();
      ScrollTrigger.refresh();
    });
    if (measureRef.current) roResume.observe(measureRef.current);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      roResume.disconnect();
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
              {face === 'about' && <AboutBack revealed={revealed === 'about'} />}
              {face === 'skills' && <SkillsBack revealed={revealed === 'skills'} />}
              {face === 'resume' && <ResumeBack revealed={revealed === 'resume'} />}
            </div>
          </div>
        </div>
      </div>

      {/* invisible copy of the resume at card width, to measure its height */}
      {/* (minus the back face's 1px border on each side, so lines wrap exactly as on the card) */}
      <div className="resume-measure" ref={measureRef} style={{ width: resumeW - 2 }} aria-hidden="true">
        <ResumeBack revealed />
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

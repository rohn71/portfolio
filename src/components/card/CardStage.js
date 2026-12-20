import React, { useEffect, useRef, useState } from 'react';
import HeroFront from './HeroFront';
import AboutBack from './AboutBack';
import SkillsBack from './SkillsBack';
import ResumeBack from './ResumeBack';
import ConnectBack from './ConnectBack';
import ConnectPanel from './ConnectPanel';
import { gsap, ScrollTrigger } from '../../lib/smoothScroll';
import { printHalftone } from '../../lib/halftone';
import { CARD_NO } from '../../constants';
import './CardStage.css';

/*
 * One card that lives above the page and changes pose per section.
 *
 * Layers (outer → inner):
 *   .card-pose    position, size, zoom, pitch tilt, turn on the screen (z)
 *   .card-tilt    small lean toward the cursor (hero only)
 *   .card-flipper the flip
 *   .card-face    front (hero) or back (section content)
 *
 * Every transition is scrubbed by scroll position, stage by stage; scrolling
 * back up plays the same stages in reverse. Content swaps while the card is
 * edge-on, and each section's content comes in once the card has settled.
 *
 *   hero ─ flip sideways, glide right ─▶ about
 *        ─ flip top-over while turning a quarter (lands portrait),
 *          glide to the centre and zoom in, then tilt back ─▶ skills
 *        ─ full 360° turn end over end, then lie flat and grow ─▶ resume
 *        ─ zoom out, flip, quarter turn (lands landscape),
 *          zoom out further, slide down ─▶ connect
 *
 * Quarter turns: a card turned 90° would show its content sideways, so at the
 * edge-on moment of the flip the card swaps to the same box with width and
 * height exchanged (and its turn offset by 90°). Edge-on, the two look identical.
 *
 * Resume is taller than the screen: once it has settled, further scrolling
 * slides the whole card up until its bottom edge is in view. Connect's stages
 * start after that, so their scroll positions move with the resume's height.
 */

// Every transition takes the same scroll and moves as one gesture: one ease in, one ease
// out, its steps running on into each other. Each section then holds still for the same
// scroll before the next transition starts. All values in viewport heights of scroll.
const LENGTH = 0.56; // one transition
const HOLD = 0.6;    // a section at rest (Resume: after it has scrolled its whole length)
const FIRST = 0.04;  // hero → about starts as soon as the page moves

// each transition's steps, in order, as shares of it
const STEPS = {
  about: [['flip', 0.4], ['morph', 0.6]],                                   // flip sideways, glide
  skills: [['flip2', 0.34], ['morph2', 0.33], ['tilt2', 0.33]],             // flip + quarter turn, centre, tilt
  resume: [['flip3', 0.5], ['morph3', 0.5]],                                // full turn, lie flat
  connect: [['shrink', 0.2], ['flip4', 0.24], ['turn', 0.2], ['shrink2', 0.14], ['slide', 0.22]],
};

export const TIMELINE = {
  aboutStart: FIRST,
  aboutEnd: FIRST + LENGTH,                      // About settled
  skillsStart: FIRST + LENGTH + HOLD,
  skillsEnd: FIRST + 2 * LENGTH + HOLD,          // Skills settled
  resumeStart: FIRST + 2 * LENGTH + 2 * HOLD,
  resumeEnd: FIRST + 3 * LENGTH + 2 * HOLD,      // Resume settled; then it scrolls its length
  connectDelay: HOLD,                            // after the resume's end, before Connect
  connectLength: LENGTH,
};

const CONNECT_PEEK = 108; // how much of the footer card shows at the bottom

const RESUME_TOP = 100;   // card top under the nav
const RESUME_BOTTOM = 56; // gap under the card once scrolled to its end

// the card leans toward the cursor on the hero only; the lean fades out
// during the flip and stays off for every other section
function writeLean(tilt, lean, k) {
  tilt.style.setProperty('--rx', (lean.ny * k).toFixed(3));
  tilt.style.setProperty('--ry', (lean.nx * k).toFixed(3));
}

const lerp = (a, b, t) => a + (b - a) * t;

const REDUCE = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, t) => {
  const out = {};
  for (const k of Object.keys(a)) out[k] = lerp(a[k], b[k], t);
  return out;
};

// ── poses ──
// x, y = top-left of the card's box; w, h = its size; z = turn on the screen (deg);
// rx = tilt back (deg); bleed = px off the right edge; glow = 0 warm … 1 cool
const base = { rx: 0, z: 0, scale: 1, bleed: 0, glow: 1 };

function heroPose(W, H, size) {
  const w = size.w || Math.min(W - 32, 760);
  const h = size.h || 520;
  const below = 84; // room for the buttons under the card
  return { ...base, x: (W - w) / 2, y: Math.max(100, (H - h - below) / 2 + 30), w, h, glow: 0 };
}

function aboutPose(W, H) {
  if (W <= 900) {
    return { ...base, x: 12, y: 150, w: W - 24, h: H - 170 };
  }
  const scale = 1.04; // "a little zoomed in"
  const w = Math.min(1180, W * 0.72);
  const h = Math.min(H - 150, 600);
  const x = W * 0.31;
  const y = Math.max(104, (H - h) / 2 + 30);
  // part of the card runs off the right edge; keep the copy inside the screen
  const bleed = Math.max(0, x + w * (1 + (scale - 1) / 2) - W);
  return { ...base, x, y, w, h, scale, bleed };
}

// the About card shrunk around its own centre (it gets smaller as it flips and turns,
// so the glide to the centre after it reads as a zoom in)
function shrunk(p, k) {
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
  return { ...p, x: cx - (p.w * k) / 2, y: cy - (p.h * k) / 2, w: p.w * k, h: p.h * k, scale: 1, bleed: 0 };
}

// the same card turned a quarter: width and height exchanged around the same centre
function quarter(p, z) {
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
  return { ...p, x: cx - p.h / 2, y: cy - p.w / 2, w: p.h, h: p.w, z, bleed: 0 };
}

// portrait, centred and zoomed in; then laid back like a pitch
function skillsFlatPose(W, H) {
  if (W <= 900) {
    const w = W - 24;
    return { ...base, x: 12, y: 110, w, h: Math.min(H * 0.92, w * 1.6) };
  }
  const h = Math.min(H * 1.06, 980);
  const w = Math.min(h * 0.72, W * 0.6);
  return { ...base, x: (W - w) / 2, y: 104, w, h };
}

// the settled Skills pose: tilted back (the pills stand up off it, see SkillsBack.css)
function skillsPose(W, H) {
  return { ...skillsFlatPose(W, H), rx: W <= 900 ? 18 : 24 };
}

// flat and tall: as tall as the resume itself, running off the bottom of the screen
function resumeWidth(W) {
  return W <= 900 ? W - 24 : Math.min(1050, W * 0.77);
}

function resumePose(W, H, contentH) {
  const w = resumeWidth(W);
  return { ...base, x: (W - w) / 2, y: RESUME_TOP, w, h: contentH || H * 1.6 };
}

// how far the card slides up to bring its bottom edge into view
function resumeTravel(H, contentH) {
  return Math.max(0, contentH + RESUME_TOP + RESUME_BOTTOM - H);
}

// resume → connect: a portrait card mid-screen (zoomed out a bit), which flips,
// turns landscape, zooms out further and parks at the bottom with its top strip showing
function connectPoses(W, H) {
  const pw = W <= 900 ? W - 48 : Math.min(H * 0.84, 820) * 0.66;
  const ph = W <= 900 ? Math.min(H * 0.8, pw * 1.5) : Math.min(H * 0.84, 820);
  const small = { ...base, x: (W - pw) / 2, y: (H - ph) / 2, w: pw, h: ph };
  const turned = quarter(small, -90); // landscape box, still showing portrait
  const k = Math.min(0.85, (W - 24) / turned.w); // zoomed out further
  const w = turned.w * k, h = turned.h * k;
  const center = { ...base, x: (W - w) / 2, y: (H - h) / 2, w, h, glow: 0 };
  return { small, turned, center, bottom: { ...center, y: H - CONNECT_PEEK } };
}

// a full turn shown with one face: past edge-on, the back is drawn mirrored back
const fold = (a) => (a <= 90 ? a : a <= 270 ? a - 180 : a - 360);

export default function CardStage({ onNavigate }) {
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
  const [print, setPrint] = useState(null); // the halftone printed on the card stock
  const glowRef = useRef(null);
  const dealRef = useRef({ v: REDUCE ? 1 : 0 });              // the card being dealt in on load
  const [dealt, setDealt] = useState(REDUCE);

  // print the card stock once (seeded, so it's the same print on every visit)
  useEffect(() => {
    let url = null, alive = true;
    printHalftone(1400).then((u) => {
      if (alive) { url = u; setPrint(u); } else if (u) URL.revokeObjectURL(u);
    });
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, []);

  // ── drive the card from the scroll position (GSAP ScrollTrigger, scrubbed) ──
  useEffect(() => {
    const pose = poseRef.current, flipper = flipRef.current;
    if (!pose || !flipper) return undefined;
    // 0 → 1 each, eased by the timeline
    const progress = {
      flip: 0, morph: 0, flip2: 0, morph2: 0, tilt2: 0, flip3: 0, morph3: 0,
      shrink: 0, flip4: 0, turn: 0, shrink2: 0, slide: 0,
    };
    const deal = dealRef.current;

    const render = () => {
      const W = window.innerWidth, H = window.innerHeight;
      const hero = heroPose(W, H, sizeRef.current);
      const about = aboutPose(W, H);
      const aboutSmall = shrunk(about, W <= 900 ? 0.8 : 0.6);
      const aboutTurned = quarter(aboutSmall, 0);
      const skillsFlat = skillsFlatPose(W, H);
      const skills = skillsPose(W, H);
      const resume = resumePose(W, H, resumeHRef.current);
      const connect = connectPoses(W, H);
      const travel = resumeTravel(H, resumeHRef.current);
      const g = progress;

      // resume: past its settle point, scrolling slides the card up
      const read = Math.max(0, Math.min(travel, window.scrollY - TIMELINE.resumeEnd * H)) * g.morph3;
      const resumeRead = { ...resume, y: resume.y - read };

      // the stage furthest along wins; each sets the pose, the flip and the face shown
      let p, flip = 'none', shown;
      if (g.slide > 0) {
        p = mix(connect.center, connect.bottom, g.slide); shown = 'connect';
      } else if (g.shrink2 > 0) {
        p = mix({ ...connect.turned, z: 0 }, connect.center, g.shrink2); shown = 'connect';
      } else if (g.turn > 0) {
        // landscape box, turned upright
        p = { ...connect.turned, z: -90 + 90 * g.turn }; shown = 'connect';
      } else if (g.flip4 > 0) {
        // flips sideways; edge-on, it swaps to the landscape box (still turned portrait)
        const a = g.flip4 * 180;
        if (a <= 90) { p = connect.small; flip = `rotateY(${-a}deg)`; shown = 'resume'; }
        else { p = connect.turned; flip = `rotateX(${a - 180}deg)`; shown = 'connect'; }
      } else if (g.shrink > 0) {
        p = mix(resumeRead, connect.small, g.shrink); shown = 'resume';
      } else if (g.morph3 > 0) {
        p = mix(skills, resumeRead, g.morph3); shown = 'resume';
      } else if (g.flip3 > 0) {
        // a full turn end over end, in place
        const a = g.flip3 * 360;
        p = skills; flip = `rotateX(${fold(a)}deg)`; shown = a > 90 ? 'resume' : 'skills';
      } else if (g.tilt2 > 0) {
        p = mix(skillsFlat, skills, g.tilt2); shown = 'skills';
      } else if (g.morph2 > 0) {
        p = mix(aboutTurned, skillsFlat, g.morph2); shown = 'skills';
      } else if (g.flip2 > 0) {
        // top-over flip while turning a quarter (and shrinking a little);
        // edge-on, it swaps to the portrait box
        const a = g.flip2 * 180, turn = g.flip2 * 90;
        const L = mix(about, aboutSmall, g.flip2);
        if (a <= 90) { p = { ...L, z: turn }; flip = `rotateX(${a}deg)`; shown = 'about'; }
        else { p = quarter(L, turn - 90); flip = `rotateY(${a - 180}deg)`; shown = 'skills'; }
      } else {
        // hero → about: sideways (rotate around the vertical axis), then glide
        const a = g.flip * 180;
        p = mix(hero, about, g.morph);
        flip = `rotateY(${a > 90 ? 180 - a : -a}deg)`;
        shown = a > 90 ? 'about' : 'hero';
      }
      flipper.style.transform = flip;

      pose.style.width = `${p.w}px`;
      pose.style.height = `${p.h}px`;
      pose.style.setProperty('--card-h', `${p.h}px`);
      pose.style.setProperty('--card-rx', p.rx.toFixed(2));
      pose.style.setProperty('--bleed', `${p.bleed}px`);

      // dealt in on load: rises from below the screen, tipped back and turned, and settles
      // (tilt and zoom pivot on the card's top centre; the turn on its centre)
      const off = 1 - deal.v;
      pose.style.transform =
        `translate3d(${p.x + p.w / 2}px, ${p.y + off * H * 0.85}px, 0) ` +
        `rotateX(${p.rx + off * 38}deg) rotateZ(${off * -10}deg) scale(${p.scale}) ` +
        `translate3d(0, ${p.h / 2}px, 0) rotateZ(${p.z}deg) translate3d(${-p.w / 2}px, ${-p.h / 2}px, 0)`;

      // the light under the card follows it, centred on the part that's on screen
      const glow = glowRef.current;
      if (glow) {
        const size = Math.max(p.w, p.h * 0.7, 520) * 1.55;
        const top = Math.max(p.y, 0), bottom = Math.min(p.y + p.h, H);
        const cy = (bottom > top ? (top + bottom) / 2 : p.y + p.h / 2) + 40 + off * H * 0.85;
        glow.style.width = glow.style.height = `${size}px`;
        glow.style.transform = `translate3d(${p.x + p.w / 2 - size / 2}px, ${cy - size / 2}px, 0)`;
        glow.style.setProperty('--glow-mix', `${Math.round(p.glow * 100)}%`);
        glow.style.opacity = deal.v.toFixed(3);
      }

      tiltKRef.current = 1 - progress.flip;
      if (tiltRef.current) writeLean(tiltRef.current, leanRef.current, tiltKRef.current);
      setFace(shown);

      // ── reveal once the card has settled in a pose ──
      let reveal = '';
      if (progress.slide >= 0.995) reveal = 'connect';
      else if (progress.shrink > 0) reveal = ''; // resume fades out before the card shrinks
      else if (progress.morph3 >= 0.995) reveal = 'resume';
      else if (progress.tilt2 >= 0.995 && progress.flip3 === 0) reveal = 'skills';
      else if (progress.morph >= 0.995 && progress.flip2 === 0) reveal = 'about';
      setRevealed(reveal);

      const line = { x: hero.x, y: hero.y + hero.h + 24, w: hero.w, shown: progress.flip < 0.02 };
      setHeroLine((old) => (
        old.x === line.x && old.y === line.y && old.w === line.w && old.shown === line.shown ? old : line
      ));
    };

    // timeline time is measured in viewport heights of scroll, so the transitions line
    // up with the page; scrub smooths the motion. Each transition is one tween of a
    // driver (0 → 1, eased once), split into its steps, which run at an even pace.
    const T = TIMELINE;
    const drive = { about: 0, skills: 0, resume: 0, connect: 0 };
    const split = () => {
      for (const [key, steps] of Object.entries(STEPS)) {
        let from = 0;
        for (const [step, share] of steps) {
          progress[step] = Math.min(1, Math.max(0, (drive[key] - from) / share));
          from += share;
        }
      }
      render();
    };
    // reduced motion: no flying card, each transition cuts straight to its result
    const ease = REDUCE ? 'steps(1)' : 'power2.inOut';
    const tl = gsap.timeline({
      onUpdate: split,
      scrollTrigger: {
        start: 0,
        end: () => window.innerHeight * T.resumeEnd,
        scrub: 0.3,
        invalidateOnRefresh: true,
      },
    });
    tl.to(drive, { about: 1, duration: LENGTH, ease }, T.aboutStart)
      .to(drive, { skills: 1, duration: LENGTH, ease }, T.skillsStart)
      .to(drive, { resume: 1, duration: LENGTH, ease }, T.resumeStart);

    // resume → connect has its own trigger: it starts after the resume's travel,
    // which depends on the resume's measured height
    const connectStart = () =>
      window.innerHeight * (T.resumeEnd + T.connectDelay) + resumeTravel(window.innerHeight, resumeHRef.current);
    const tl2 = gsap.timeline({
      onUpdate: split,
      scrollTrigger: {
        start: connectStart,
        end: () => connectStart() + window.innerHeight * T.connectLength,
        scrub: 0.3,
        invalidateOnRefresh: true,
      },
    });
    tl2.to(drive, { connect: 1, duration: LENGTH, ease }, 0);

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

    // deal the card in, then let the name and buttons appear
    let dealTween = null;
    if (!REDUCE) {
      dealTween = gsap.to(deal, {
        v: 1, duration: 1.15, delay: 0.2, ease: 'power3.out',
        onUpdate: render, onComplete: () => setDealt(true),
      });
    }

    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    // layout work from a ResizeObserver runs on the next frame: doing it inside
    // the callback resizes observed elements again ("ResizeObserver loop" error)
    let roRaf = 0;
    const relayout = () => {
      if (roRaf) return;
      roRaf = requestAnimationFrame(() => {
        roRaf = 0;
        const el = heroRef.current;
        if (el) sizeRef.current = { w: el.offsetWidth, h: el.offsetHeight };
        measureResume();
        render();
        ScrollTrigger.refresh();
      });
    };
    const ro = new ResizeObserver(relayout);
    if (heroRef.current) ro.observe(heroRef.current);
    const roResume = new ResizeObserver(relayout);
    if (measureRef.current) roResume.observe(measureRef.current);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(roRaf);
      roResume.disconnect();
      ro.disconnect();
      tl.scrollTrigger?.kill();
      tl.kill();
      tl2.scrollTrigger?.kill();
      tl2.kill();
      dealTween?.kill();
    };
  }, []);

  // ── hero only: click (or Enter/Space) on the card scrolls on to About,
  //    so the card flips over exactly as it does when you scroll ──
  const onHero = face === 'hero';
  const goAbout = () => { if (dealt) onNavigate('about'); };
  const onCardKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goAbout(); }
  };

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
    <div
      className={`card-stage${dealt ? ' is-dealt' : ''}`}
      style={print ? { '--card-print': `url(${print})` } : undefined}
    >
      <div className="card-glow" ref={glowRef} aria-hidden="true" />
      <div
        className={`card-pose${onHero ? ' is-flippable' : ''}`}
        ref={poseRef}
        onClick={onHero ? goAbout : undefined}
        onKeyDown={onHero ? onCardKey : undefined}
        role={onHero ? 'button' : undefined}
        tabIndex={onHero ? 0 : undefined}
        aria-label={onHero ? 'Flip the card over to About' : undefined}
      >
        <div className="card-tilt" ref={tiltRef}>
          <div className="card-flipper" ref={flipRef}>
            <div className={`card-face card-face--front${face === 'hero' ? ' is-shown' : ''}`}>
              <HeroFront ref={heroRef} />
            </div>
            <div
              className={`card-face card-face--back card-face--${face}${face !== 'hero' ? ' is-shown' : ''}`}
              data-card-no={CARD_NO}
            >
              {face === 'about' && <AboutBack revealed={revealed === 'about'} />}
              {face === 'skills' && <SkillsBack revealed={revealed === 'skills'} />}
              {face === 'resume' && <ResumeBack revealed={revealed === 'resume'} />}
              {face === 'connect' && <ConnectBack revealed={revealed === 'connect'} />}
            </div>
          </div>
        </div>
      </div>

      {/* connect: page content above the parked card */}
      <ConnectPanel shown={revealed === 'connect'} />

      {/* invisible copy of the resume at card width, to measure its height */}
      {/* (minus the back face's 1px border on each side, so lines wrap exactly as on the card) */}
      <div className="resume-measure" ref={measureRef} style={{ width: resumeW - 2 }} aria-hidden="true">
        <ResumeBack revealed />
      </div>

      {/* hero-only: line + buttons under the card */}
      <div
        className={`hero-extras${heroLine.shown && dealt ? ' is-shown' : ''}`}
        style={{ left: heroLine.x, top: heroLine.y, width: heroLine.w }}
        aria-hidden={!(heroLine.shown && dealt)}
        inert={heroLine.shown && dealt ? undefined : ''}
      >
        <div className="hero-ctas">
          <a href="#about" className="btn btn--primary" onClick={(e) => { e.preventDefault(); onNavigate('about'); }}>
            About me
          </a>
          <a href="#connect" className="btn" onClick={(e) => { e.preventDefault(); onNavigate('connect'); }}>
            Get in touch
          </a>
        </div>
      </div>
    </div>
  );
}

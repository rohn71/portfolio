import React, { useEffect, useRef, useState } from 'react';
import HeroFront from './HeroFront';
import AboutBack from './AboutBack';
import SkillsBack from './SkillsBack';
import ResumeBack from './ResumeBack';
import ConnectBack from './ConnectBack';
import ConnectPanel from './ConnectPanel';
import { gsap, ScrollTrigger, jumpToY } from '../../lib/smoothScroll';
import { DOODLE_DEFAULTS, printDoodle } from '../../lib/doodle';
import { IMAGE_PRINT_DEFAULTS, printImage } from '../../lib/imagePrint';
import { CARD_NO } from '../../constants';
import './CardStage.css';
// A borrowed line-art image for the card's print, local only (git-ignored) until its
// rights are cleared; without it the card falls back to the generated Doodle Wall
const EXTERNAL_PRINT = '/images/card-print-external.jpg';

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
 *        ─ half turn (180°) end over end, then lie flat and grow ─▶ resume
 *        ─ zoom out, quarter turn (lands landscape),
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
  resume: [['flip3', 0.5], ['morph3', 0.5]],                                // half turn, lie flat
  connect: [['shrink', 0.25], ['turn', 0.3], ['shrink2', 0.18], ['slide', 0.27]],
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

/**
 * Where the card moves on the page, for pacing a nav jump (scrollToY): each transition,
 * and the pan down the resume, as [start, end, seconds to spend on it] in px of scroll.
 * Connect's moves with the resume's length.
 */
export function cardTransitionZones() {
  const H = window.innerHeight, T = TIMELINE;
  const travel = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--resume-travel')) || 0;
  const PER_TRANSITION = 0.7;
  const zone = (start) => [start * H, (start + LENGTH) * H, PER_TRANSITION];
  const connect = (T.resumeEnd + T.connectDelay) * H + travel;
  return [
    zone(T.aboutStart),
    zone(T.skillsStart),
    zone(T.resumeStart),
    [T.resumeEnd * H, T.resumeEnd * H + travel, Math.min(0.7, (travel / H) * 0.55)], // the pan down the resume
    [connect, connect + LENGTH * H, PER_TRANSITION],
  ];
}

/**
 * A nav jump that skips sections: the card goes straight to the target section in one
 * transition while the page jumps there underneath (set up by CardStage; null until then).
 * cardDirector.jump(id, y, done)
 */
export const cardDirector = { jump: null };

/**
 * The doodle print sits on one edge of the card, and moves with it as the card flips and
 * turns: right on the hero; the sideways flip brings it to the left (About); the top-over
 * flip with a quarter turn takes it to the top (Skills); the half turn to the bottom
 * (Resume); the quarter turn back to landscape to the left (Connect). Phones don't turn on
 * the way to Skills, so it stays on the left until Connect turns it to the top.
 * Each entry: [card shape, the side the print starts from, how strong its ink is, and
 * optionally how far across the card it reaches before it has faded out].
 * Skills and Resume are full of chips and text to read, so their print is fainter there;
 * the Resume's long timeline gets only a band of it, 40% of the card from its edge.
 */
const QUIET = 0.6;
const PRINT_SIDES = {
  desktop: { hero: ['L', 'right', 1], about: ['L', 'left', 1], skills: ['P', 'top', QUIET], resume: ['P', 'bottom', QUIET, 0.4], connect: ['L', 'left', 1] },
  phone: { hero: ['P', 'right', 1], about: ['P', 'left', 1], skills: ['P', 'left', QUIET], resume: ['P', 'left', QUIET, 0.4], connect: ['L', 'top', 1] },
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

// ── the card: one physical card, one size ──
// The card's box never changes size. Every section shows the same card zoomed
// (scale) and turned (portrait = a quarter turn of the landscape card); nothing
// is ever stretched, and only transforms animate. Desktop: a 7:5 trading card.
// Phones: a taller 4:7 card, so a phone-wide card still has room for a section.
const CARD = { w: 700, h: 500 };        // landscape box, desktop
const CARD_PHONE = { w: 700, h: 400 };  // landscape box, phones (portrait 400 × 700)
const isPhone = (W) => W <= 900;
const cardBox = (W) => (isPhone(W) ? CARD_PHONE : CARD);
const landscape = (W) => ({ w: cardBox(W).w, h: cardBox(W).h });
const portrait = (W) => ({ w: cardBox(W).h, h: cardBox(W).w });

// ── poses ──
// cx = the card's centre across the screen, y = the top of the card as seen (zoomed);
// w, h = its box (landscape or portrait, never resized); scale = the zoom;
// z = turn on the screen (deg); rx = tilt back (deg); bleed = px of it off the right
// edge, as seen; glow = 0 warm … 1 cool
const base = { rx: 0, z: 0, scale: 1, bleed: 0, glow: 1 };

/** A pose from its box, zoom, centre and top. */
const at = (box, scale, cx, y, extra) => ({ ...base, ...box, scale, cx, y, ...extra });

/** The card as seen: its left, top, width and height on the screen (before tilt and turn). */
const seen = (p) => ({ x: p.cx - (p.w * p.scale) / 2, y: p.y, w: p.w * p.scale, h: p.h * p.scale });

function heroPose(W, H) {
  const below = 84; // room for the buttons under the card
  const box = isPhone(W) ? portrait(W) : landscape(W);
  const scale = isPhone(W)
    ? Math.min((W - 48) / box.w, (H - 100 - below - 24) / box.h)
    : Math.min((W - 32) / box.w, 1.15, (H - 100 - below - 24) / box.h);
  const h = box.h * scale;
  return at(box, scale, W / 2, Math.max(100, (H - h - below) / 2 + 30), { glow: 0 });
}

function aboutPose(W, H) {
  if (isPhone(W)) {
    const box = portrait(W);
    const scale = Math.min((W - 24) / box.w, (H - 170) / box.h);
    return at(box, scale, W / 2, 150);
  }
  // landscape, zoomed in, sitting right of centre with its right part off the screen
  const box = landscape(W);
  const scale = Math.min((W * 0.72) / box.w, (H - 150) / box.h);
  const w = box.w * scale, h = box.h * scale;
  const x = W * 0.31;
  return at(box, scale, x + w / 2, Math.max(104, (H - h) / 2 + 30), { bleed: Math.max(0, x + w - W) });
}

// the same card zoomed out around its own centre (it gets smaller as it flips and
// turns, so the glide to the centre after it reads as a zoom in)
function shrunk(p, k) {
  const cy = p.y + (p.h * p.scale) / 2;
  return { ...p, scale: p.scale * k, y: cy - (p.h * p.scale * k) / 2, bleed: 0 };
}

// the same card turned a quarter: box width and height exchanged around the same centre
function quarter(p, z) {
  const cy = p.y + (p.h * p.scale) / 2;
  return { ...p, w: p.h, h: p.w, y: cy - (p.w * p.scale) / 2, z, bleed: 0 };
}

// portrait, centred and zoomed in; then laid back like a pitch
function skillsFlatPose(W, H) {
  const box = portrait(W);
  if (isPhone(W)) return at(box, Math.min((W - 24) / box.w, (H - 120) / box.h), W / 2, 110);
  // as wide as half the screen (its long side runs off the bottom, laid back)
  return at(box, Math.min(W * 0.5, 760) / box.w, W / 2, 104);
}

// text size on the Skills card, relative to the rest of the site (the Resume's is
// fitted in fitResume): above 1, the text grows with the card's zoom. At 1 the lineup
// still fits a laptop screen; at 1.12 the last row ran under the bottom edge
const SKILLS_TEXT = 1;

// the settled Skills pose: tilted back (the pills stand up off it, see SkillsBack.css)
function skillsPose(W, H) {
  return { ...skillsFlatPose(W, H), rx: isPhone(W) ? 18 : 24 };
}

// Resume, portrait, one of the site's main sections. When the resume fits on the card
// ("pan": desktop), the card zooms in past the screen, as wide as the screen comfortably
// allows, with the resume's text as large as still fits the whole of it on the card
// (fitted in fitResume); scrolling pans down the card. When it can't fit ("inner": phones,
// narrow screens), the card zooms to fit the screen and the resume scrolls inside it.
const resumeWide = (W) => Math.min(1020, W * 0.74);
function resumePose(W, H, fit) {
  const box = portrait(W);
  if (fit.mode === 'pan') return at(box, resumeWide(W) / box.w, W / 2, RESUME_TOP);
  const wide = isPhone(W) ? W - 24 : Math.min(1050, W * 0.77);
  return at(box, Math.min(wide / box.w, (H - 130) / box.h), W / 2, 110);
}

// how far the page scrolls through the resume: panning, the card slides up until its
// bottom edge is in view; inside, the resume slides up inside the still card
function resumeTravel(W, H, fit) {
  const p = resumePose(W, H, fit);
  if (fit.mode === 'pan') return Math.max(0, p.h * p.scale + RESUME_TOP + RESUME_BOTTOM - H);
  return Math.max(0, (fit.h || 0) - p.h * p.scale);
}

// resume → connect: a portrait card mid-screen (zoomed out a bit), which
// turns landscape, zooms out further and parks at the bottom with its top strip showing
function connectPoses(W, H) {
  const box = portrait(W);
  const ph = isPhone(W) ? Math.min(H * 0.8, (W - 48) * 1.5) : Math.min(H * 0.84, 820);
  const small = at(box, Math.min(ph / box.h, isPhone(W) ? (W - 48) / box.w : Infinity), W / 2, 0);
  small.y = (H - box.h * small.scale) / 2;
  const turned = quarter(small, -90); // landscape box, still showing portrait
  const k = Math.min(0.85, (W - 24) / (turned.w * turned.scale)); // zoomed out further
  const center = { ...turned, z: 0, scale: turned.scale * k, glow: 0 };
  center.y = (H - center.h * center.scale) / 2;
  return { small, turned, center, bottom: { ...center, y: H - CONNECT_PEEK } };
}

/**
 * Lays a face's content out at the size its section's card is seen at once settled
 * (the box times that pose's zoom), then scales it back down into the box, so the card's
 * own zoom brings it to that size. Written only when it changes.
 */
function layFace(inner, pose, bleed, text = 1) {
  if (!inner || !pose) return;
  // text > 1 lays the content out smaller than the card is seen, so the zoom enlarges it
  const fz = pose.scale / text;
  const key = `${fz.toFixed(4)}|${pose.w}|${pose.h}|${bleed.toFixed(1)}`;
  if (inner.dataset.laid === key) return;
  inner.dataset.laid = key;
  inner.style.setProperty('--fz', fz.toFixed(4));
  inner.style.setProperty('--card-h', `${(pose.h * fz).toFixed(1)}px`);
  inner.style.setProperty('--bleed', `${bleed.toFixed(1)}px`);
}


export default function CardStage({ onNavigate }) {
  const heroRef = useRef(null);
  const poseRef = useRef(null);
  const tiltRef = useRef(null);
  const flipRef = useRef(null);
  const measureRef = useRef(null);  // hidden copy of the resume, for its height
  const fitRef = useRef({ mode: 'inner', k: 1, h: 0 }); // how the resume sits on the card
  const frontInnerRef = useRef(null); // each face's content, laid out at its settled size
  const backInnerRef = useRef(null);
  const printRef = useRef(null);      // the back's print, as its own layer (its strength follows the scroll)
  const sheenRef = useRef(null);      // a band of light that passes over the card as Connect's print arrives
  const tiltKRef = useRef(1);
  const leanRef = useRef({ nx: 0, ny: 0 });
  const [face, setFace] = useState('hero');
  const [revealed, setRevealed] = useState(''); // which section's content is showing
  const [heroLine, setHeroLine] = useState({ x: 0, y: 0, w: 0, shown: true });
  // the print on the card stock, one image per section, each faded in from that section's
  // doodle side (PRINT_SIDES), drawn once when the browser is idle
  const [prints, setPrints] = useState({});
  const glowRef = useRef(null);
  const dealRef = useRef({ v: REDUCE ? 1 : 0 });              // the card being dealt in on load
  const [dealt, setDealt] = useState(REDUCE);

  useEffect(() => {
    let alive = true, urls = [], phone = null;
    const draw = () => {
      if (isPhone(window.innerWidth) === phone) return;
      phone = isPhone(window.innerWidth);
      const sides = phone ? PRINT_SIDES.phone : PRINT_SIDES.desktop;
      // one image per distinct shape and side; the portrait ones are drawn larger: those
      // cards are zoomed in
      const jobs = {};
      const keyOf = ([shape, side, ink, reach]) => `${shape}-${side}-${ink}-${reach ?? ''}`;
      for (const entry of Object.values(sides)) {
        const [shape, side, ink, reach] = entry;
        const key = keyOf(entry);
        if (jobs[key]) continue;
        const [w, h] = shape === 'L' ? [1400, 1000] : [1500, 2100];
        const far = reach ? { reach } : {};
        jobs[key] = printImage(EXTERNAL_PRINT, w, h, { side, alpha: IMAGE_PRINT_DEFAULTS.alpha * ink, ...far })
          .then((u) => u || printDoodle(w, h, { side, alpha: DOODLE_DEFAULTS.alpha * ink, ...far }));
      }
      const keys = Object.keys(jobs);
      Promise.all(keys.map((k) => jobs[k])).then((made) => {
        const byKey = Object.fromEntries(keys.map((k, i) => [k, made[i]]));
        if (!alive || isPhone(window.innerWidth) !== phone) { made.forEach((u) => u && URL.revokeObjectURL(u)); return; }
        const old = urls;
        urls = made;
        setPrints(Object.fromEntries(Object.entries(sides).map(([id, entry]) => [id, byKey[keyOf(entry)]])));
        old.forEach((u) => u && URL.revokeObjectURL(u));
      });
    };
    draw();
    window.addEventListener('resize', draw);
    return () => { alive = false; window.removeEventListener('resize', draw); urls.forEach((u) => u && URL.revokeObjectURL(u)); };
  }, []);

  // ── drive the card from the scroll position (GSAP ScrollTrigger, scrubbed) ──
  useEffect(() => {
    const pose = poseRef.current, flipper = flipRef.current;
    if (!pose || !flipper) return undefined;
    // 0 → 1 each, eased by the timeline
    const progress = {
      flip: 0, morph: 0, flip2: 0, morph2: 0, tilt2: 0, flip3: 0, morph3: 0,
      shrink: 0, turn: 0, shrink2: 0, slide: 0,
    };
    const deal = dealRef.current;
    let direct = null;          // a nav jump across sections, while it runs
    let last = { p: null, shown: 'hero' }; // the pose last drawn, where a jump starts from
    // one driver per transition (0 → 1, eased once by its tween); the steps are cut from it
    const drive = { about: 0, skills: 0, resume: 0, connect: 0 };

    const render = () => {
      const W = window.innerWidth, H = window.innerHeight;
      const hero = heroPose(W, H);
      const about = aboutPose(W, H);
      const aboutSmall = shrunk(about, isPhone(W) ? 0.8 : 0.6);
      // desktop: About is landscape and Skills portrait, so the card turns a quarter on the
      // way; phones are portrait throughout, so it only flips
      const turns = !isPhone(W);
      const aboutTurned = turns ? quarter(aboutSmall, 0) : aboutSmall;
      const skillsFlat = skillsFlatPose(W, H);
      const skills = skillsPose(W, H);
      const fit = fitRef.current;
      const resume = resumePose(W, H, fit);
      const connect = connectPoses(W, H);
      const travel = resumeTravel(W, H, fit);
      for (const [key, steps] of Object.entries(STEPS)) {
        let from = 0;
        for (const [step, share] of steps) {
          progress[step] = Math.min(1, Math.max(0, (drive[key] - from) / share));
          from += share;
        }
      }
      const g = progress;

      // resume: past its settle point, scrolling pans down the card (or, inside, the resume)
      const read = Math.max(0, Math.min(travel, window.scrollY - TIMELINE.resumeEnd * H)) * g.morph3;
      const resumeRead = fit.mode === 'pan' ? { ...resume, y: resume.y - read } : resume;

      // the stage furthest along wins; each sets the pose, the flip and the face shown
      let p, flip = 'none', shown;
      // how far the hero face's raised layers (name, plate, foil) stand off the card: fully
      // when it faces you, folding flat as it turns, so edge-on it's one solid card
      let lift = 1;
      const fold = (deg) => { const t = Math.min(1, Math.max(0, 1 - deg / 50)); return t * t * (3 - 2 * t); };
      if (g.slide > 0) {
        p = mix(connect.center, connect.bottom, g.slide); shown = 'connect';
      } else if (g.shrink2 > 0) {
        p = mix({ ...connect.turned, z: 0 }, connect.center, g.shrink2); shown = 'connect';
      } else if (g.turn > 0) {
        // the quarter turn to landscape: the landscape box, starting turned back to portrait
        // (at the start it looks exactly like the portrait card). The resume has faded out
        // during the zoom out, so the face swaps to Connect's here unseen, with no flip.
        p = { ...connect.turned, z: -90 + 90 * g.turn }; shown = 'connect';
      } else if (g.shrink > 0) {
        p = mix(resumeRead, connect.small, g.shrink); shown = 'resume';
      } else if (g.morph3 > 0) {
        p = mix(skills, resumeRead, g.morph3); shown = 'resume';
      } else if (g.flip3 > 0) {
        // a half turn end over end, in place: Skills goes over the top, Resume comes up
        // (past edge-on the face is swapped and drawn mirrored back, as in every flip)
        const a = g.flip3 * 180;
        p = skills; flip = `rotateX(${a <= 90 ? a : a - 180}deg)`; shown = a > 90 ? 'resume' : 'skills';
      } else if (g.tilt2 > 0) {
        p = mix(skillsFlat, skills, g.tilt2); shown = 'skills';
      } else if (g.morph2 > 0) {
        p = mix(aboutTurned, skillsFlat, g.morph2); shown = 'skills';
      } else if (g.flip2 > 0) {
        // top-over flip while turning a quarter (and shrinking a little);
        // edge-on, it swaps to the portrait box
        const a = g.flip2 * 180, turn = turns ? g.flip2 * 90 : 0;
        const L = mix(about, aboutSmall, g.flip2);
        if (a <= 90) { p = { ...L, z: turn }; flip = `rotateX(${a}deg)`; shown = 'about'; }
        else if (turns) { p = quarter(L, turn - 90); flip = `rotateY(${a - 180}deg)`; shown = 'skills'; }
        else { p = L; flip = `rotateX(${a - 180}deg)`; shown = 'skills'; }
      } else {
        // hero → about: sideways (rotate around the vertical axis), then glide
        const a = g.flip * 180;
        p = mix(hero, about, g.morph);
        flip = `rotateY(${a > 90 ? 180 - a : -a}deg)`;
        shown = a > 90 ? 'about' : 'hero';
        lift = fold(a);
      }
      // a nav jump across sections: one transition straight from where the card was to the
      // target section's settled pose. It zooms and moves (by centre and zoom, so the box can
      // turn), flips top over, and at edge-on swaps the face and, if landscape and portrait
      // differ, the box (the same trick as every quarter turn)
      if (direct) {
        const targets = { hero, about, skills, resume, connect: connect.bottom };
        const p0 = direct.p0, p1 = targets[direct.id], t = direct.v;
        const cy0 = p0.y + (p0.h * p0.scale) / 2, cy1 = p1.y + (p1.h * p1.scale) / 2;
        const scale = lerp(p0.scale, p1.scale, t), cy = lerp(cy0, cy1, t);
        const swap = p0.w !== p1.w, toPortrait = p0.w > p0.h;
        const a = 180 * t, sign = direct.forward ? 1 : -1;
        const first = a <= 90;
        const box = first ? { w: p0.w, h: p0.h } : { w: p1.w, h: p1.h };
        let z = p0.z * (1 - t);
        if (swap) z += first ? (toPortrait ? 90 * t : -90 * t) : (toPortrait ? 90 * t - 90 : 90 - 90 * t);
        p = {
          ...base, ...box, scale, z,
          cx: lerp(p0.cx, p1.cx, t), y: cy - (box.h * scale) / 2,
          rx: lerp(p0.rx, p1.rx, t), glow: lerp(p0.glow, p1.glow, t), bleed: lerp(p0.bleed, p1.bleed, t),
        };
        flip = `rotateX(${sign * (first ? a : a - 180)}deg)`;
        shown = first ? direct.face0 : direct.id;
        // into the hero, the face comes up flat and lifts as it settles
        lift = fold(first ? a : 180 - a);
      }
      last = { p, shown };
      flipper.style.transform = flip;

      // the box only ever takes one of two sizes (landscape or portrait); all the rest is transform
      pose.style.width = `${p.w}px`;
      pose.style.height = `${p.h}px`;
      pose.style.setProperty('--card-h', `${p.h}px`);
      pose.style.setProperty('--card-rx', p.rx.toFixed(2));
      pose.style.setProperty('--raise', lift.toFixed(3));
      pose.style.setProperty('--bleed', `${(p.bleed / p.scale).toFixed(1)}px`); // in the card's own units

      // each face's content is laid out at the size its section's card is seen at once
      // settled, and zoomed with the card from there (so it reads at its normal size when
      // the card is still, and grows and shrinks with it in between)
      const settled = { hero, about, skills, resume, connect: connect.bottom };
      layFace(frontInnerRef.current, hero, 0);
      const text = shown === 'skills' && !isPhone(W) ? SKILLS_TEXT : shown === 'resume' ? fit.k || 1 : 1;
      layFace(backInnerRef.current, settled[shown === 'hero' ? 'about' : shown], shown === 'about' ? about.bleed : 0, text);
      if (backInnerRef.current) backInnerRef.current.dataset.scroll = fit.mode;
      const scroller = backInnerRef.current?.firstElementChild;
      if (scroller) scroller.style.transform = shown === 'resume' && fit.mode !== 'pan' ? `translate3d(0, ${-read}px, 0)` : '';

      // dealt in on load: rises from below the screen, tipped back and turned, and settles
      // (tilt and zoom pivot on the card's top centre; the turn on its centre)
      const off = 1 - deal.v;
      pose.style.transform =
        `translate3d(${p.cx}px, ${p.y + off * H * 0.85}px, 0) ` +
        `rotateX(${p.rx + off * 38}deg) rotateZ(${off * -10}deg) scale(${p.scale}) ` +
        `translate3d(0, ${p.h / 2}px, 0) rotateZ(${p.z}deg) translate3d(${-p.w / 2}px, ${-p.h / 2}px, 0)`;

      // the light under the card follows it, centred on the part that's on screen
      const glow = glowRef.current;
      if (glow) {
        const v = seen(p);
        const size = Math.max(v.w, v.h * 0.7, 520) * 1.55;
        const top = Math.max(v.y, 0), bottom = Math.min(v.y + v.h, H);
        const cy = (bottom > top ? (top + bottom) / 2 : v.y + v.h / 2) + 40 + off * H * 0.85;
        glow.style.width = glow.style.height = `${size}px`;
        glow.style.transform = `translate3d(${p.cx - size / 2}px, ${cy - size / 2}px, 0)`;
        glow.style.setProperty('--glow-mix', `${Math.round(p.glow * 100)}%`);
        glow.style.opacity = deal.v.toFixed(3);
      }

      tiltKRef.current = 1 - progress.flip;
      if (tiltRef.current) writeLean(tiltRef.current, leanRef.current, tiltKRef.current);
      setFace(shown);

      // ── the print's hand-over from Resume to Connect ──
      // The two prints differ (a faint band at the Resume's foot; Connect's along its edge),
      // so swapping them reads as a pop. Instead the Resume's print fades out as the card
      // zooms out, the face swaps while no print shows, and Connect's arrives during the
      // quarter turn behind a band of light sweeping across the card, as if the turning
      // card caught the light. Driven by the scroll, so it is smooth at any speed and runs
      // backwards too. Only opacity and transform change: no repaints.
      const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
      let printA = 1, sweep = -1;
      if (!direct) {
        // Connect's print arrives across the quarter turn and the zoom after it (their
        // shares of the transition, from STEPS), so the light has room to travel
        const [, turnShare] = STEPS.connect[1], [, settleShare] = STEPS.connect[2];
        const arrive = (g.turn * turnShare + g.shrink2 * settleShare) / (turnShare + settleShare);
        if (g.slide > 0) printA = 1;
        else if (g.turn > 0) { printA = ease((arrive - 0.1) / 0.75); sweep = arrive; }
        else if (g.shrink > 0) printA = 1 - ease(g.shrink);
      }
      if (printRef.current) printRef.current.style.opacity = printA.toFixed(3);
      const sheen = sheenRef.current;
      if (sheen) {
        const on = sweep > 0 && sweep < 1;
        sheen.style.opacity = on ? Math.sin(Math.PI * sweep).toFixed(3) : '0';
        // in the band's own widths (it is 55% of the card): from just off the left edge to just off the right
        if (on) sheen.style.setProperty('--x', `${(-110 + 300 * ease(sweep)).toFixed(1)}%`);
      }

      // ── reveal once the card has settled in a pose ──
      let reveal = '';
      if (progress.slide >= 0.995) reveal = 'connect';
      else if (progress.shrink > 0) reveal = ''; // resume fades out before the card shrinks
      else if (progress.morph3 >= 0.995) reveal = 'resume';
      else if (progress.tilt2 >= 0.995 && progress.flip3 === 0) reveal = 'skills';
      else if (progress.morph >= 0.995 && progress.flip2 === 0) reveal = 'about';
      setRevealed(direct ? '' : reveal);

      const hv = seen(hero);
      const line = { x: hv.x, y: hv.y + hv.h + 24, w: hv.w, shown: progress.flip < 0.02 };
      setHeroLine((old) => (
        old.x === line.x && old.y === line.y && old.w === line.w && old.shown === line.shown ? old : line
      ));
    };

    // timeline time is measured in viewport heights of scroll, so the transitions line
    // up with the page; scrub smooths the motion. Each transition is one tween of a
    // driver (0 → 1, eased once), split into its steps, which run at an even pace.
    const T = TIMELINE;
    // (render works the steps out from the drivers itself, every time it draws: when
    // ScrollTrigger refreshes, it moves a timeline without firing its onUpdate)
    // reduced motion: no flying card, each transition cuts straight to its result
    const ease = REDUCE ? 'steps(1)' : 'power2.inOut';
    const tl = gsap.timeline({
      onUpdate: render,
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
      window.innerHeight * (T.resumeEnd + T.connectDelay) + resumeTravel(window.innerWidth, window.innerHeight, fitRef.current);
    const tl2 = gsap.timeline({
      onUpdate: render,
      scrollTrigger: {
        start: connectStart,
        end: () => connectStart() + window.innerHeight * T.connectLength,
        scrub: 0.3,
        invalidateOnRefresh: true,
      },
    });
    tl2.to(drive, { connect: 1, duration: LENGTH, ease }, 0);

    // How the resume sits on the card. Desktop: find the narrowest card (between two-column
    // width and the widest it may be) that still holds the whole resume at the card's ratio;
    // the card then zooms to that width ("pan"). If even the widest card can't hold it, or on
    // phones, the card fits the screen and the resume scrolls inside it ("inner").
    // Also sets the extra page length the Resume spacer needs.
    const fitResume = () => {
      const el = measureRef.current;
      if (!el) return;
      const W = window.innerWidth, H = window.innerHeight;
      const heightAt = (w) => { el.style.width = `${w}px`; return el.offsetHeight; };
      let fit = null;
      if (!isPhone(W)) {
        // the widest card; then the largest text (up to 1.1×) at which the resume, laid
        // out at the card's width over that factor, still fits the card's height
        const box = portrait(W), ratio = box.h / box.w, w = resumeWide(W);
        for (let k = 1.1; k >= 0.999; k -= 0.02) {
          const lw = w / k, h = heightAt(lw);
          if (h <= lw * ratio) { fit = { mode: 'pan', k, h }; break; }
        }
      }
      if (!fit) {
        const p = resumePose(W, H, { mode: 'inner' });
        fit = { mode: 'inner', k: 1, h: heightAt(p.w * p.scale) };
      }
      const before = resumeTravel(W, H, fitRef.current);
      fitRef.current = fit;
      const travel = resumeTravel(W, H, fit);
      document.documentElement.style.setProperty('--resume-travel', `${travel}px`);
      // Connect's scroll points depend on the resume's length: work them out again
      if (Math.abs(travel - before) > 0.5) requestAnimationFrame(() => { if (alive) { ScrollTrigger.refresh(); render(); } });
    };
    fitResume();

    const onResize = () => { fitResume(); render(); };

    // the nav's jump across sections: the page moves at once, the card takes one transition
    let directTween = null;
    cardDirector.jump = (id, y, done) => {
      if (!last.p) { jumpToY(y); if (done) done(); return; }
      directTween?.kill();
      direct = { v: 0, id, p0: last.p, face0: last.shown, forward: y > window.scrollY };
      jumpToY(y);
      directTween = gsap.to(direct, {
        v: 1,
        duration: REDUCE ? 0 : 1.2,
        ease: 'power2.inOut',
        onUpdate: render,
        onComplete: () => { direct = null; directTween = null; render(); if (done) done(); },
      });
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
    let roRaf = 0, alive = true;
    const relayout = () => {
      // (the fonts promise can resolve after this effect has been torn down)
      if (roRaf || !alive) return;
      roRaf = requestAnimationFrame(() => {
        roRaf = 0;
        fitResume();
        ScrollTrigger.refresh();
        render();
      });
    };
    const ro = new ResizeObserver(relayout);
    if (heroRef.current) ro.observe(heroRef.current);
    // the resume's height changes when the web fonts or its images arrive, so fit it
    // again then. fitResume resizes the copy itself, but always ends on the width it
    // chose, so the observer settles instead of looping.
    const roResume = new ResizeObserver(relayout);
    if (measureRef.current) roResume.observe(measureRef.current);
    document.fonts?.ready.then(relayout);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      alive = false;
      cancelAnimationFrame(roRaf);
      roResume.disconnect();
      ro.disconnect();
      tl.scrollTrigger?.kill();
      tl.kill();
      tl2.scrollTrigger?.kill();
      tl2.kill();
      dealTween?.kill();
      directTween?.kill();
      cardDirector.jump = null;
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
      style={{
        ...Object.fromEntries(Object.entries(prints).map(([id, u]) => [`--print-${id}`, u ? `url(${u})` : 'none'])),
      }}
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
              <div className="card-face-inner" ref={frontInnerRef}>
                <HeroFront ref={heroRef} />
              </div>
            </div>
            <div
              className={`card-face card-face--back card-face--${face}${face !== 'hero' ? ' is-shown' : ''}`}
              data-card-no={CARD_NO}
            >
              <div className="card-print" ref={printRef} aria-hidden="true" />
              <div className="card-sheen" ref={sheenRef} aria-hidden="true" />
              <div className={`card-face-inner card-face-inner--${face}`} ref={backInnerRef}>
                {face === 'about' && <AboutBack revealed={revealed === 'about'} />}
                {face === 'skills' && <SkillsBack revealed={revealed === 'skills'} />}
                {face === 'resume' && <ResumeBack revealed={revealed === 'resume'} />}
                {face === 'connect' && <ConnectBack revealed={revealed === 'connect'} />}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* connect: page content above the parked card */}
      <ConnectPanel shown={revealed === 'connect'} />

      {/* invisible copy of the resume, to measure its height at a given card width (fitResume) */}
      <div className="resume-measure" ref={measureRef} aria-hidden="true">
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

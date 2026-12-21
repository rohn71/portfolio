import { useCallback, useEffect, useRef, useState } from 'react';
import { scrollToY } from '../lib/smoothScroll';
import { cardDirector, cardTransitionZones } from '../components/card/CardStage';

export const SECTION_IDS = ['hero', 'about', 'skills', 'resume', 'connect'];

/**
 * Tracks which page section the viewer is on (the section under the middle of
 * the screen) and offers navigate(id) for nav clicks. While a nav-click scroll
 * is running, the target stays highlighted instead of every section on the way.
 */
export function useActiveSection() {
  const [active, setActive] = useState('hero');
  const lockRef = useRef(false);

  const detect = useCallback(() => {
    const probe = window.innerHeight * 0.5;
    let current = SECTION_IDS[0];
    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= probe) current = id;
    }
    return current;
  }, []);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!lockRef.current) setActive(detect());
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [detect]);

  const navigate = useCallback((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const H = window.innerHeight;
    const elTop = el.getBoundingClientRect().top + window.scrollY;
    // a section can name its own resting point (in viewport heights past its top),
    // e.g. About rests where the card has finished moving
    const top = id === 'hero'
      ? 0
      : el.dataset.navAt
        ? elTop + parseFloat(el.dataset.navAt) * H
        : Math.max(0, elTop - H * 0.5 + 10);

    setActive(id);
    lockRef.current = true;
    const done = () => {
      lockRef.current = false;
      setActive(detect());
    };
    // skipping over a section: the card goes straight there in one transition;
    // to the next section (or back to the previous one) it plays the usual one
    const skips = Math.abs(SECTION_IDS.indexOf(id) - SECTION_IDS.indexOf(detect())) > 1;
    if (skips && cardDirector.jump) cardDirector.jump(id, top, done);
    else scrollToY(top, done, cardTransitionZones());
  }, [detect]);

  return { active, navigate };
}

import { useEffect, useRef } from 'react';

// Damped pointer tilt. Writes transform on the element directly and stops when settled.
export function useTilt({ max = 10 } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return undefined;

    const zone = el.parentElement;
    let rect = zone.getBoundingClientRect();
    const remeasure = () => (rect = zone.getBoundingClientRect());
    const ro = new ResizeObserver(remeasure);
    ro.observe(zone);
    window.addEventListener('scroll', remeasure, { passive: true });

    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;

    const tick = now => {
      const dt = Math.min((now - (last || now)) / 1000, 1 / 30) || 1 / 60;
      last = now;
      const a = 1 - Math.exp(-8 * dt);
      cur.x += (target.x - cur.x) * a;
      cur.y += (target.y - cur.y) * a;
      el.style.transform = `rotateX(${(-cur.y * max).toFixed(2)}deg) rotateY(${(cur.x * max).toFixed(2)}deg)`;
      if (Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) < 0.001) { frame = 0; last = 0; }
      else frame = requestAnimationFrame(tick);
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const move = e => {
      target.x = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      target.y = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
      kick();
    };
    const leave = () => { target.x = 0; target.y = 0; kick(); };

    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener('scroll', remeasure);
      zone.removeEventListener('pointermove', move);
      zone.removeEventListener('pointerleave', leave);
    };
  }, [max]);

  return ref;
}

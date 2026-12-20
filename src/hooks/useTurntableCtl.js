import { useRef } from 'react';

// DOM side of a 3D turntable: records hover and horizontal pointer position.
export function useTurntableCtl() {
  const ctl = useRef({ hover: false, px: 0, turns: 0 });
  const zone = useRef(null);
  const handlers = {
    onPointerMove: e => {
      if (e.pointerType === 'touch' || !zone.current) return;
      const r = zone.current.getBoundingClientRect();
      ctl.current.hover = true;
      ctl.current.px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    },
    onPointerLeave: () => {
      ctl.current.hover = false;
      ctl.current.px = 0;
    },
  };
  const turn = () => (ctl.current.turns += 1);
  return { ctl, zone, handlers, turn };
}

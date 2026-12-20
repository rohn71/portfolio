import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { palette } from './palette';
import { prefersReducedMotion, easeAngle } from './util';

/* One stage per card (3d-feature-objects): a composed three-quarter pose,
   ±0.7 rad of yaw from the pointer plus a gentle 0.58 rad/s turn while
   hovered, eased with 1-exp(-10dt), and a shortest-path return on leave.
   ctl is a ref the DOM card writes: { hover, px, turns }. */
export default function Turntable({ ctl, baseYaw = 0, cam = [0, 1.1, 6.4], fov = 30, theme, children }) {
  const pivot = useRef();
  const reduced = useMemo(prefersReducedMotion, []);
  const st = useRef({ yaw: baseYaw, spin: 0 });

  useFrame((_, rawDt) => {
    const g = pivot.current;
    if (!g) return;
    const dt = Math.min(rawDt, 1 / 30);
    const c = ctl.current;
    const s = st.current;
    const base = baseYaw + c.turns * (Math.PI / 2);
    if (c.hover && !reduced) s.spin += 0.58 * dt;
    else s.spin = 0;
    const target = base + (c.hover && !reduced ? c.px * 0.7 + s.spin : 0);
    s.yaw = reduced ? target : easeAngle(s.yaw, target, dt);
    g.rotation.y = s.yaw;
  });

  // theme is read so the lights re-render with the page colours
  const ground = theme === 'dark' ? palette.bg : palette.surface2;
  return (
    <>
      <PerspectiveCamera makeDefault fov={fov} position={cam} onUpdate={c => c.lookAt(0, 0, 0)} />
      <hemisphereLight args={[palette.warm, ground, 0.9]} />
      <directionalLight position={[-3, 5, 4]} intensity={1.6} color={palette.warm} />
      <directionalLight position={[4, 2, -4]} intensity={0.9} color={palette.cool} />
      <group ref={pivot}>{children}</group>
    </>
  );
}

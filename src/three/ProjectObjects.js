import React, { useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { palette } from './palette';

/* GetLance: a freelance marketplace paid through Stripe → stacks of coins. */
function Coins() {
  const P = palette;
  const stacks = [
    { x: -0.95, z: 0.2, n: 4 },
    { x: 0, z: -0.25, n: 7 },
    { x: 0.95, z: 0.25, n: 5 },
  ];
  return (
    <group position={[0, -0.75, 0]} scale={1.3}>
      {stacks.map((s, k) =>
        Array.from({ length: s.n }, (_, i) => {
          const jitter = Math.sin(k * 11 + i * 7) * 0.035;
          return (
            <mesh key={`${k}-${i}`} position={[s.x + jitter, i * 0.13 + 0.065, s.z - jitter]} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 0.11, 40]} />
              <meshStandardMaterial color={i % 3 === 2 ? P.ink : P.yellow} roughness={0.42} metalness={0.05} />
            </mesh>
          );
        })
      )}
      {/* one coin rolled loose on its edge */}
      <mesh position={[0.25, 0.42, 1.0]} rotation={[0, 0.6, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.11, 40]} />
        <meshStandardMaterial color={P.yellow} roughness={0.42} metalness={0.05} />
      </mesh>
    </group>
  );
}

/* Fraud detection: a cloud of transactions with a few outliers flagged. */
function Cloud() {
  const P = palette;
  const ref = useRef();
  const { points, outliers } = useMemo(() => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
    const pts = Array.from({ length: 420 }, () => [gauss() * 0.75, gauss() * 0.42, gauss() * 0.55]);
    const out = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + 0.4;
      const r = 1.45 + rnd() * 0.35;
      return [Math.cos(a) * r, (rnd() - 0.5) * 1.1, Math.sin(a) * r * 0.7];
    });
    return { points: pts, outliers: out };
  }, []);

  useLayoutEffect(() => {
    const m = ref.current;
    const o = new THREE.Object3D();
    points.forEach((p, i) => {
      o.position.set(...p);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [points]);

  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, points.length]}>
        <sphereGeometry args={[0.035, 8, 6]} />
        <meshStandardMaterial color={P.teal} roughness={0.6} />
      </instancedMesh>
      {outliers.map((p, i) => (
        <group key={i} position={p}>
          <mesh>
            <sphereGeometry args={[0.07, 16, 12]} />
            <meshStandardMaterial color={P.clay} roughness={0.4} />
          </mesh>
          <mesh>
            <torusGeometry args={[0.17, 0.014, 8, 32]} />
            <meshStandardMaterial color={P.clay} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export const PROJECT_MODELS = { getlance: Coins, fraud: Cloud };
export const PROJECT_YAW = { getlance: -0.35, fraud: 0.3 };

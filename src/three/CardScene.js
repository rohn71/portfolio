import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { palette } from './palette';
import { prefersReducedMotion } from './util';

/* ID-1 card, portrait, in world units. The DOM stage is the same ratio. */
const W = 2.7;
const H = (W * 85.6) / 54;
const R = 0.165; // 22px corner on a 360px card
const T = 0.05;
const BEVEL = 0.012;
const FACE_Z = T / 2 + BEVEL + 0.0015;
const VIEW_PAD = 1.24; // the View is 24% larger than the stage so tilted corners never clip
const FOV = 30;
const CAM_Z = FACE_Z + (H * VIEW_PAD) / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));

/* Texture: 3 px per CSS px of a 360 px card */
const S = 3;
const TW = 360 * S;
const TH = Math.round(TW * (85.6 / 54));

function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const loadImage = src =>
  new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/* Paint the card front: the same layout as the HTML card in AccessCard.css. */
async function paintFront(canvas, { photo, claims, name }) {
  const ctx = canvas.getContext('2d');
  const P = palette;
  const [img, logo] = await Promise.all([loadImage(photo), loadImage('/images/logo.png')]);
  try {
    // pass sample text so the latin subset (not just the space glyph) is fetched
    const sample = name + claims.flat().join('');
    await Promise.all(['700 26px', '600 14px', '400 14px'].map(f => document.fonts.load(`${f} "Familjen Grotesk"`, sample)));
  } catch (e) { /* fall back to the system face */ }

  const pad = 24 * S;
  ctx.fillStyle = P.surface;
  ctx.fillRect(0, 0, TW, TH);

  // logo tile + chip
  const logoBg = P.logoBg;
  if (logoBg && logoBg !== 'transparent') {
    ctx.fillStyle = logoBg;
    rr(ctx, pad, pad, 40 * S, 40 * S, 9 * S);
    ctx.fill();
  }
  if (logo) ctx.drawImage(logo, pad + 4 * S, pad + 4 * S, 32 * S, 32 * S);
  const cw = 44 * S;
  const ch = 34 * S;
  const cx = TW - pad - cw;
  const cy = pad + 3 * S;
  ctx.fillStyle = P.yellow;
  rr(ctx, cx, cy, cw, ch, 7 * S);
  ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.fillRect(cx + cw / 2 - S / 2, cy, S, ch);
  ctx.fillRect(cx, cy + ch / 2 - S / 2, cw, S);

  // photo, cover-cropped at 52% 28%
  const top = pad + 40 * S + 16 * S;
  const bottomBlock = 130 * S;
  const pw = TW - pad * 2;
  const ph = TH - pad - bottomBlock - top;
  ctx.save();
  rr(ctx, pad, top, pw, ph, 14 * S);
  ctx.clip();
  ctx.fillStyle = P.surface2;
  ctx.fillRect(pad, top, pw, ph);
  if (img) {
    const scale = Math.max(pw / img.width, ph / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, pad + (pw - dw) * 0.52, top + (ph - dh) * 0.28, dw, dh);
  }
  ctx.restore();

  // name + claims
  let y = top + ph + 16 * S + 24 * S;
  ctx.fillStyle = P.text;
  ctx.font = `700 ${25.6 * S}px "Familjen Grotesk", system-ui, sans-serif`;
  ctx.fillText(name, pad, y);
  y += 14 * S;
  claims.forEach(([k, v]) => {
    y += 21 * S;
    ctx.font = `400 ${14 * S}px "Familjen Grotesk", system-ui, sans-serif`;
    ctx.fillStyle = P.text2;
    ctx.fillText(k, pad, y);
    ctx.font = `600 ${14 * S}px "Familjen Grotesk", system-ui, sans-serif`;
    ctx.fillStyle = P.text;
    ctx.fillText(v, pad + 96 * S, y);
  });
}

// window-level pointer, recorded only; smoothing happens per frame
const ptr = { x: 0, y: 0, active: false };
let listening = false;
function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.active = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => (ptr.active = false));
}

export default function CardScene({ stageRef, flipped, theme, photo, name, claims }) {
  const { gl, scene } = useThree();
  const reduced = useMemo(prefersReducedMotion, []);
  const group = useRef();
  const st = useRef({ tx: 0, ty: 0, rot: flipped ? Math.PI : 0 });

  useEffect(listen, []);

  // geometry: extruded body (caps + yellow edge) and a separate textured face
  const { body, face } = useMemo(() => {
    const shape = roundedShape(W, H, R);
    const b = new THREE.ExtrudeGeometry(shape, {
      depth: T, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 3, curveSegments: 16,
    });
    b.translate(0, 0, -T / 2);
    const f = new THREE.ShapeGeometry(shape, 16);
    const pos = f.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / W + 0.5;
      uv[i * 2 + 1] = pos.getY(i) / H + 0.5;
    }
    f.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return { body: b, face: f };
  }, []);

  const canvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = TW;
    c.height = TH;
    return c;
  }, []);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = gl.capabilities.getMaxAnisotropy();
    return t;
  }, [canvas, gl]);

  // glare: a soft spot that slides across the face as the card tilts
  const glare = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.25)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(1.5, 1.1);
    return t;
  }, []);
  const shadeMat = useRef();
  const glareMat = useRef();

  // repaint on theme change (the card follows the page colours)
  useEffect(() => {
    let live = true;
    paintFront(canvas, { photo, name, claims }).then(() => {
      if (live) texture.needsUpdate = true;
    });
    return () => { live = false; };
  }, [canvas, texture, theme, photo, name, claims]);

  // a soft studio environment for the clear-coat sheen; generated locally, no network
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useFrame((_, rawDt) => {
    const g = group.current;
    const el = stageRef.current;
    if (!g || !el) return;
    const dt = Math.min(rawDt, 1 / 30);
    const s = st.current;
    const target = flipped ? Math.PI : 0;

    if (reduced) {
      s.rot = target;
      s.tx = 0;
      s.ty = 0;
    } else {
      // tilt toward the pointer while it's near the card; level out when flipped
      let tx = 0;
      let ty = 0;
      if (ptr.active && !flipped) {
        const r = el.getBoundingClientRect();
        const nx = (ptr.x - (r.left + r.width / 2)) / (r.width * 0.9);
        const ny = (ptr.y - (r.top + r.height / 2)) / (r.height * 0.9);
        if (Math.abs(nx) < 1.6 && Math.abs(ny) < 1.4) {
          tx = THREE.MathUtils.clamp(nx, -1, 1);
          ty = THREE.MathUtils.clamp(ny, -1, 1);
        }
      }
      const a = 1 - Math.exp(-8 * dt);
      s.tx += (tx - s.tx) * a;
      s.ty += (ty - s.ty) * a;
      s.rot += (target - s.rot) * (1 - Math.exp(-9 * dt));
      if (Math.abs(target - s.rot) < 0.0005) s.rot = target;
    }

    const progress = s.rot / Math.PI; // 0 → 1 across the flip
    g.rotation.set(-s.ty * 0.16, s.rot + s.tx * 0.24, 0);
    g.position.z = Math.sin(progress * Math.PI) * 0.6; // lifts toward you mid-flip

    // fake lighting on the unlit face: shade with tilt, glare follows the pointer
    const tilt = Math.min(1, Math.hypot(s.tx, s.ty));
    if (shadeMat.current) shadeMat.current.opacity = 0.03 + tilt * 0.09 + Math.sin(progress * Math.PI) * 0.25;
    if (glareMat.current) {
      glareMat.current.opacity = reduced ? 0 : 0.06 + tilt * 0.22;
      glare.offset.set(-0.25 - s.tx * 0.45, -0.05 + s.ty * 0.35);
    }
  });

  const P = palette;
  return (
    <>
      <PerspectiveCamera makeDefault fov={FOV} position={[0, 0, CAM_Z]} near={0.1} far={50} />
      {/* balanced so a face-on card shows its true colours (ambient + key ≈ 1) */}
      <ambientLight intensity={0.6} />
      <directionalLight position={[-2.5, 3, 9]} intensity={0.5} color={P.warm} />
      <directionalLight position={[4, -2, 3]} intensity={0.12} color={P.cool} />

      <group ref={group}>
        <mesh geometry={body}>
          {/* group 0: caps (front/back), group 1: the edge */}
          <meshStandardMaterial attach="material-0" color={P.surface} roughness={0.62} envMapIntensity={0} />
          <meshPhysicalMaterial attach="material-1" color={P.yellow} roughness={0.35} metalness={0.1} clearcoat={0.8} clearcoatRoughness={0.2} envMapIntensity={0.6} />
        </mesh>
        <mesh geometry={face} position={[0, 0, FACE_Z]}>
          {/* unlit, so the painted front keeps its true colours */}
          <meshBasicMaterial map={texture} />
        </mesh>
        <mesh geometry={face} position={[0, 0, FACE_Z + 0.001]}>
          <meshBasicMaterial ref={shadeMat} color="#000000" transparent opacity={0.03} depthWrite={false} />
        </mesh>
        <mesh geometry={face} position={[0, 0, FACE_Z + 0.002]}>
          <meshBasicMaterial ref={glareMat} map={glare} transparent opacity={0.06} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
}

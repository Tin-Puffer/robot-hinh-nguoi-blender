/**
 * Shared building blocks for the low-poly tech world: canvas textures,
 * materials, primitives (Box, Desk, Monitor, Person, Bubble...), glow sprites
 * and the post-processing (bloom) pass.
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type V3 = [number, number, number];
export type PropArgs = { f: number; color: string; p: number };

// Canvas textures ---------------------------------------------------------------
const texCache = new Map<string, THREE.CanvasTexture>();
export const canvasTex = (
  key: string,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  w = 512,
  h = 512,
  srgb = true,
) => {
  if (!texCache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    texCache.set(key, t);
  }
  return texCache.get(key)!;
};

/** Soft radial glow used for fake light halos (additive sprites). */
export const glowTex = () =>
  canvasTex("glow", (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.25, "rgba(255,255,255,0.45)");
    r.addColorStop(0.6, "rgba(255,255,255,0.08)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  }, 256, 256);

/** Big text label rendered onto a transparent texture. */
export const labelTex = (text: string, color = "#ffffff", opts: { size?: number; w?: number; h?: number; bg?: string; weight?: number } = {}) => {
  const { size = 120, w = 512, h = 256, bg, weight = 900 } = opts;
  const t = canvasTex(`lbl-${text}-${color}-${size}-${w}x${h}-${bg}`, (g) => {
    if (bg) {
      g.fillStyle = bg;
      const r = 36;
      g.beginPath();
      g.roundRect(6, 6, w - 12, h - 12, r);
      g.fill();
    }
    const lines0 = text.split("\n");
    let fs = size;
    const fit = () => {
      g.font = `${weight} ${fs}px "Be Vietnam Pro", Arial, sans-serif`;
      return Math.max(...lines0.map((ln) => g.measureText(ln).width));
    };
    while (fs > 10 && (fit() > w * 0.9 || fs * 1.1 * lines0.length > h * 0.86)) fs -= 4;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = color;
    g.shadowBlur = bg ? 0 : 24;
    g.fillStyle = color;
    const lines = text.split("\n");
    lines.forEach((ln, i) => g.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.1 + fs * 0.05));
  }, w, h);
  // floating text with no backing plate: the world camera guard hides it near the HUD
  if (!bg) t.userData.label = true;
  return t;
};

export const gridTex = () => {
  const t = canvasTex("floorgrid", (g, w, h) => {
    g.fillStyle = "#060a14";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(56,232,255,0.22)";
    g.lineWidth = 3;
    g.strokeRect(0, 0, w, h);
    g.strokeStyle = "rgba(56,232,255,0.07)";
    g.lineWidth = 2;
    for (let k = 1; k < 4; k++) {
      g.beginPath();
      g.moveTo((k * w) / 4, 0);
      g.lineTo((k * w) / 4, h);
      g.moveTo(0, (k * h) / 4);
      g.lineTo(w, (k * h) / 4);
      g.stroke();
    }
  }, 256, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(40, 40);
  return t;
};

export const windowsTex = () => {
  const t = canvasTex("windows", (g, w, h) => {
    g.fillStyle = "#0a1020";
    g.fillRect(0, 0, w, h);
    const cols = ["#38e8ff", "#a78bfa", "#fde68a", "#f472b6", "#60a5fa"];
    for (let y = 8; y < h; y += 16) {
      for (let x = 6; x < w; x += 14) {
        const r = random(`w${x}-${y}`);
        if (r < 0.32) {
          g.fillStyle = cols[(random(`wc${x}-${y}`) * cols.length) | 0];
          g.globalAlpha = 0.35 + r * 1.8;
          g.fillRect(x, y, 7, 8);
        }
      }
    }
    g.globalAlpha = 1;
  }, 256, 512);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// Materials -------------------------------------------------------------------------
export const mat = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => (
  <meshStandardMaterial color={color} roughness={0.42} metalness={0.18} {...extra} />
);
/** Emissive "neon" material that blooms. */
export const neon = (color: string, intensity = 2.2, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => (
  <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} toneMapped={false} roughness={0.3} {...extra} />
);

// Primitives ------------------------------------------------------------------------------
export const Box: React.FC<{ p?: V3; s: V3; c: string; r?: V3; e?: string; ei?: number; m?: number; ro?: number }> = ({ p, s, c, r, e, ei = 0.6, m, ro }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <boxGeometry args={s} />
    {mat(c, { ...(e ? { emissive: e, emissiveIntensity: ei } : {}), ...(m !== undefined ? { metalness: m } : {}), ...(ro !== undefined ? { roughness: ro } : {}) })}
  </mesh>
);

/** Rounded box built from a capsule-ish extrude, for softer premium shapes. */
const rbCache = new Map<string, THREE.BufferGeometry>();
export const roundedBoxGeo = (w: number, h: number, d: number, r = 0.04) => {
  const key = `${w}-${h}-${d}-${r}`;
  if (!rbCache.has(key)) {
    // corner radius r in the w/h plane; the bevel can never be thicker than the slab
    const rr = Math.min(r, w / 2.05, h / 2.05);
    const bt = Math.min(rr, d / 2.05);
    const ci = Math.max(0.0005, rr - bt); // inner corner radius before the bevel grows it
    const shape = new THREE.Shape();
    const x0 = -w / 2 + bt, y0 = -h / 2 + bt, x1 = w / 2 - bt, y1 = h / 2 - bt;
    shape.moveTo(x0 + ci, y0);
    shape.lineTo(x1 - ci, y0);
    shape.absarc(x1 - ci, y0 + ci, ci, -Math.PI / 2, 0, false);
    shape.lineTo(x1, y1 - ci);
    shape.absarc(x1 - ci, y1 - ci, ci, 0, Math.PI / 2, false);
    shape.lineTo(x0 + ci, y1);
    shape.absarc(x0 + ci, y1 - ci, ci, Math.PI / 2, Math.PI, false);
    shape.lineTo(x0, y0 + ci);
    shape.absarc(x0 + ci, y0 + ci, ci, Math.PI, Math.PI * 1.5, false);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.0005, d - 2 * bt), bevelEnabled: true, bevelSize: bt, bevelThickness: bt, bevelSegments: 4, curveSegments: 8 });
    geo.translate(0, 0, -(d - 2 * bt) / 2);
    geo.computeVertexNormals();
    rbCache.set(key, geo);
  }
  return rbCache.get(key)!;
};

export const RBox: React.FC<{ p?: V3; s: V3; c: string; r?: V3; rad?: number; e?: string; ei?: number; m?: number; ro?: number }> = ({ p, s, c, r, rad = 0.04, e, ei = 0.8, m, ro }) => (
  <mesh position={p} rotation={r} geometry={roundedBoxGeo(s[0], s[1], s[2], Math.min(rad, s[0] / 2.1, s[1] / 2.1, s[2] / 2.1))} castShadow receiveShadow>
    {mat(c, { ...(e ? { emissive: e, emissiveIntensity: ei } : {}), ...(m !== undefined ? { metalness: m } : {}), ...(ro !== undefined ? { roughness: ro } : {}) })}
  </mesh>
);

/** Additive glow halo sprite (fake bloom around small lights). */
/** Global multiplier for glow halos (the cinematic worlds lower it to avoid blow-outs). */
export const GLOW = { gain: 1 };
export const Glow: React.FC<{ p?: V3; c: string; s?: number; o?: number }> = ({ p, c, s = 1, o = 0.6 }) => (
  <sprite position={p} scale={[s, s, s]}>
    <spriteMaterial map={glowTex()} color={c} transparent opacity={o * GLOW.gain} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
  </sprite>
);

export const Desk: React.FC<{ y?: number; w?: number; c?: string }> = ({ y = 0.78, w = 1.6, c = "#b8763c" }) => (
  <group>
    <RBox p={[0, y, 0]} s={[w, 0.08, 0.85]} c={c} rad={0.03} ro={0.5} />
    {[-1, 1].map((sx) =>
      [-1, 1].map((sz) => <Box key={`${sx}${sz}`} p={[sx * (w / 2 - 0.1), y / 2, sz * 0.32]} s={[0.06, y, 0.06]} c="#1f2937" m={0.7} ro={0.3} />),
    )}
  </group>
);

export const Screen: React.FC<{ w: number; h: number; tex?: THREE.Texture; c?: string; z?: number; glow?: number }> = ({ w, h, tex, c = "#38e8ff", z = 0, glow = 1.2 }) => (
  <mesh position={[0, 0, z]}>
    <planeGeometry args={[w, h]} />
    <meshStandardMaterial map={tex} emissiveMap={tex} color="#000000" emissive={tex ? "#ffffff" : c} emissiveIntensity={glow} toneMapped={false} />
  </mesh>
);

export const Monitor: React.FC<{ p: V3; tex?: THREE.Texture; scroll?: number; w?: number; h?: number; c?: string }> = ({ p, tex, scroll = 0, w = 0.95, h = 0.6, c }) => {
  if (tex) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 0.45);
    tex.offset.set(0, -scroll);
  }
  return (
    <group position={p}>
      <RBox p={[0, h / 2 + 0.18, 0]} s={[w + 0.08, h + 0.08, 0.05]} c="#0f141f" rad={0.02} m={0.6} ro={0.25} />
      <group position={[0, h / 2 + 0.18, 0.028]}>
        <Screen w={w} h={h} tex={tex} c={c} glow={0.9} />
      </group>
      <Box p={[0, 0.09, -0.02]} s={[0.06, 0.18, 0.06]} c="#374151" m={0.8} ro={0.25} />
      <RBox p={[0, 0.01, 0]} s={[0.35, 0.02, 0.2]} c="#374151" rad={0.008} m={0.8} ro={0.25} />
    </group>
  );
};

const SKIN = ["#f1c27d", "#e0ac69", "#c68642", "#f6d3b0"];
const HAIR = ["#1f1305", "#3b2414", "#111827", "#6b3e1e"];
const PANTS = ["#1e293b", "#334155", "#3f3a33", "#1f2a44"];
const SHOE = ["#0f172a", "#f8fafc", "#7c2d12", "#111827"];

/** Darken / lighten a hex colour (for collars, sleeves, soles). */
const shade = (c: string, k: number) => {
  const col = new THREE.Color(c);
  return "#" + (k < 0 ? col.lerp(new THREE.Color("#000000"), -k) : col.lerp(new THREE.Color("#ffffff"), k)).getHexString();
};

/** Arm with sleeve, forearm and hand; `bend` folds the elbow. */
const Arm: React.FC<{ side: number; color: string; skin: string; swing: number; bend: number }> = ({ side, color, skin, swing, bend }) => (
  <group position={[side * 0.205, 0.735, 0]} rotation={[swing, 0, side * 0.1]}>
    <mesh position={[0, -0.1, 0]} castShadow>
      <capsuleGeometry args={[0.05, 0.13, 6, 12]} />
      {mat(color, { roughness: 0.75 })}
    </mesh>
    <group position={[0, -0.2, 0]} rotation={[bend, 0, 0]}>
      <mesh position={[0, -0.08, 0]} castShadow>
        <capsuleGeometry args={[0.04, 0.11, 6, 12]} />
        {mat(skin, { roughness: 0.65 })}
      </mesh>
      <mesh position={[0, -0.19, 0.005]} scale={[0.9, 1.1, 0.75]} castShadow>
        <sphereGeometry args={[0.048, 14, 12]} />
        {mat(skin, { roughness: 0.65 })}
      </mesh>
    </group>
  </group>
);

/**
 * Stylised character (chibi proportions): shoes, trousers, belt, tapered shirt
 * with collar, two-segment arms with hands, a face (eyes with highlights, brows,
 * nose, smile, ears, blush) and one of four hair styles picked by `seed`.
 * `wave` lifts the right arm, `sit` folds the legs.
 */
export const Person: React.FC<{ p: V3; color: string; s?: number; r?: number; seed?: number; wave?: number; sit?: boolean; f?: number }> = ({ p, color, s = 1, r = 0, seed = 0, wave = 0, sit = false, f = 0 }) => {
  const skin = SKIN[seed % SKIN.length];
  const hair = HAIR[(seed * 3 + 1) % HAIR.length];
  const pants = PANTS[(seed * 5 + 2) % PANTS.length];
  const shoe = SHOE[(seed * 7 + 1) % SHOE.length];
  const style = (seed * 11 + 3) % 4;
  const glasses = seed % 5 === 2;
  const bob = Math.sin(f * 0.08 + seed) * 0.012;
  const breathe = 1 + Math.sin(f * 0.06 + seed) * 0.012;
  const look = Math.sin(f * 0.021 + seed * 1.7) * 0.18;
  const blink = (f + seed * 13) % 110 < 4 ? 0.15 : 1;
  const waveA = wave ? -2.7 + Math.sin(f * 0.25) * 0.35 * wave : 0;
  const idle = Math.sin(f * 0.05 + seed) * 0.05;
  return (
    <group position={p} scale={s} rotation={[0, r, 0]}>
      {/* legs + shoes */}
      {[-1, 1].map((k) => (
        <group key={k} position={[k * 0.075, sit ? 0.36 : 0.4, 0]} rotation={[sit ? -1.5 : 0, 0, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow>
            <capsuleGeometry args={[0.058, 0.2, 6, 12]} />
            {mat(pants, { roughness: 0.85 })}
          </mesh>
          <group position={[0, -0.33, 0]} rotation={[sit ? 1.5 : 0, 0, 0]}>
            <mesh position={[0, 0.0, 0.035]} geometry={roundedBoxGeo(0.11, 0.07, 0.19, 0.03)} castShadow>
              {mat(shoe, { roughness: 0.5 })}
            </mesh>
            <mesh position={[0, -0.03, 0.035]} geometry={roundedBoxGeo(0.115, 0.02, 0.2, 0.008)}>
              {mat(shade(shoe, shoe === "#f8fafc" ? -0.25 : 0.4), { roughness: 0.7 })}
            </mesh>
          </group>
        </group>
      ))}
      <group position={[0, bob, 0]}>
        {/* hips + belt */}
        <mesh position={[0, 0.42, 0]} scale={[1, 0.55, 0.8]} castShadow>
          <sphereGeometry args={[0.15, 18, 12]} />
          {mat(pants, { roughness: 0.85 })}
        </mesh>
        <mesh position={[0, 0.455, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.142, 0.016, 8, 28]} />
          {mat("#1c1917", { roughness: 0.4, metalness: 0.3 })}
        </mesh>
        <mesh position={[0, 0.455, 0.145]}>
          <boxGeometry args={[0.045, 0.03, 0.012]} />
          {mat("#d4d4d8", { metalness: 0.9, roughness: 0.25 })}
        </mesh>
        {/* shirt: tapered torso, shoulders, collar, buttons */}
        <group scale={[breathe, 1, breathe]}>
          <mesh position={[0, 0.6, 0]} scale={[1, 1, 0.78]} castShadow>
            <cylinderGeometry args={[0.175, 0.15, 0.3, 24]} />
            {mat(color, { roughness: 0.72 })}
          </mesh>
          <mesh position={[0, 0.745, 0]} scale={[1, 0.42, 0.78]} castShadow>
            <sphereGeometry args={[0.178, 24, 14]} />
            {mat(color, { roughness: 0.72 })}
          </mesh>
          <mesh position={[0, 0.79, 0.01]} rotation={[Math.PI / 2 - 0.25, 0, 0]}>
            <torusGeometry args={[0.062, 0.018, 8, 20]} />
            {mat(shade(color, 0.35), { roughness: 0.7 })}
          </mesh>
          {[0.7, 0.62, 0.54].map((y) => (
            <mesh key={y} position={[0, y, 0.137]}>
              <sphereGeometry args={[0.011, 8, 8]} />
              {mat(shade(color, -0.45))}
            </mesh>
          ))}
        </group>
        {/* arms */}
        <Arm side={-1} color={color} skin={skin} swing={idle} bend={-0.25} />
        {wave ? (
          <group position={[0.205, 0.735, 0]} rotation={[0, 0, -waveA]}>
            <mesh position={[0, -0.1, 0]} castShadow>
              <capsuleGeometry args={[0.05, 0.13, 6, 12]} />
              {mat(color, { roughness: 0.75 })}
            </mesh>
            <group position={[0, -0.2, 0]} rotation={[0, 0, Math.sin(f * 0.25) * 0.4]}>
              <mesh position={[0, -0.08, 0]} castShadow>
                <capsuleGeometry args={[0.04, 0.11, 6, 12]} />
                {mat(skin, { roughness: 0.65 })}
              </mesh>
              <mesh position={[0, -0.19, 0]} scale={[0.9, 1.1, 0.75]}>
                <sphereGeometry args={[0.05, 14, 12]} />
                {mat(skin, { roughness: 0.65 })}
              </mesh>
            </group>
          </group>
        ) : (
          <Arm side={1} color={color} skin={skin} swing={-idle} bend={-0.25} />
        )}
        {/* neck + head */}
        <mesh position={[0, 0.81, 0]}>
          <cylinderGeometry args={[0.04, 0.045, 0.06, 12]} />
          {mat(skin, { roughness: 0.65 })}
        </mesh>
        <group position={[0, 0.95, 0]} rotation={[0, look, 0]}>
          <mesh scale={[1, 1.02, 0.95]} castShadow>
            <sphereGeometry args={[0.145, 32, 24]} />
            {mat(skin, { roughness: 0.6 })}
          </mesh>
          {/* ears */}
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.142, -0.005, -0.005]} scale={[0.45, 0.8, 0.6]}>
              <sphereGeometry args={[0.04, 12, 10]} />
              {mat(skin, { roughness: 0.6 })}
            </mesh>
          ))}
          {/* eyes: white, iris, highlight */}
          {[-1, 1].map((k) => (
            <group key={k} position={[k * 0.052, 0.012, 0.122]} scale={[1, blink, 1]}>
              <mesh scale={[1, 1.15, 0.55]}>
                <sphereGeometry args={[0.026, 14, 12]} />
                <meshStandardMaterial color="#ffffff" roughness={0.2} />
              </mesh>
              <mesh position={[0, -0.002, 0.012]} scale={[1, 1.15, 0.5]}>
                <sphereGeometry args={[0.017, 12, 10]} />
                <meshStandardMaterial color="#1c1410" roughness={0.15} />
              </mesh>
              <mesh position={[0.006, 0.008, 0.021]}>
                <sphereGeometry args={[0.005, 8, 6]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}
          {/* brows */}
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.054, 0.058, 0.128]} rotation={[0.2, 0, k * -0.12]}>
              <boxGeometry args={[0.05, 0.011, 0.012]} />
              {mat(hair, { roughness: 0.8 })}
            </mesh>
          ))}
          {/* nose, smile, blush */}
          <mesh position={[0, -0.018, 0.142]} scale={[1, 0.8, 0.8]}>
            <sphereGeometry args={[0.016, 10, 8]} />
            {mat(shade(skin, -0.08), { roughness: 0.6 })}
          </mesh>
          <mesh position={[0, -0.058, 0.122]} rotation={[0.35, 0, Math.PI]}>
            <torusGeometry args={[0.024, 0.0055, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#7f1d1d" roughness={0.5} />
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.088, -0.03, 0.105]} scale={[1, 0.6, 0.3]}>
              <sphereGeometry args={[0.022, 10, 8]} />
              <meshStandardMaterial color="#f87171" transparent opacity={0.35} roughness={0.8} />
            </mesh>
          ))}
          {glasses && (
            <group position={[0, 0.012, 0.15]}>
              {[-1, 1].map((k) => (
                <mesh key={k} position={[k * 0.052, 0, 0]}>
                  <torusGeometry args={[0.032, 0.005, 6, 20]} />
                  {mat("#111827", { metalness: 0.6, roughness: 0.3 })}
                </mesh>
              ))}
              <mesh>
                <boxGeometry args={[0.04, 0.006, 0.006]} />
                {mat("#111827")}
              </mesh>
            </group>
          )}
          {/* hair */}
          <mesh position={[0, 0.03, -0.012]} scale={[1.07, 0.92, 1.06]}>
            <sphereGeometry args={[0.148, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2.05]} />
            {mat(hair, { roughness: 0.75 })}
          </mesh>
          <mesh position={[0, 0.0, -0.03]} scale={[1.04, 0.9, 0.95]}>
            <sphereGeometry args={[0.148, 24, 16, Math.PI * 0.62, Math.PI * 0.76, Math.PI * 0.3, Math.PI * 0.5]} />
            {mat(hair, { roughness: 0.75, side: THREE.DoubleSide })}
          </mesh>
          {style === 0 &&
            [-0.07, -0.025, 0.02, 0.065].map((x, k) => (
              <mesh key={k} position={[x, 0.105, 0.075]} rotation={[0.9, 0, x * 3]} scale={[1, 1, 0.7]}>
                <coneGeometry args={[0.035, 0.08, 8]} />
                {mat(hair, { roughness: 0.75 })}
              </mesh>
            ))}
          {style === 1 && (
            <mesh position={[0.03, 0.09, 0.09]} rotation={[0.6, 0, -0.5]} scale={[1.6, 0.55, 0.8]}>
              <sphereGeometry args={[0.06, 14, 10]} />
              {mat(hair, { roughness: 0.75 })}
            </mesh>
          )}
          {style === 2 && (
            <>
              <mesh position={[0, 0.13, -0.09]}>
                <sphereGeometry args={[0.06, 16, 12]} />
                {mat(hair, { roughness: 0.75 })}
              </mesh>
              <mesh position={[0, 0.06, 0.1]} rotation={[0.9, 0, 0]} scale={[1.9, 0.5, 0.7]}>
                <sphereGeometry args={[0.05, 14, 10]} />
                {mat(hair, { roughness: 0.75 })}
              </mesh>
            </>
          )}
          {style === 3 && (
            <mesh position={[0, -0.06, -0.06]} scale={[1.05, 1.25, 0.8]}>
              <sphereGeometry args={[0.15, 22, 16, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.5]} />
              {mat(hair, { roughness: 0.75, side: THREE.DoubleSide })}
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
};

export const Bubble: React.FC<{ p: V3; c: string; s?: number; dots?: boolean; tex?: THREE.Texture }> = ({ p, c, s = 1, dots = true, tex }) => (
  <group position={p} scale={s}>
    <mesh geometry={roundedBoxGeo(0.7, 0.42, 0.08, 0.035)}>
      {mat(c, { emissive: c, emissiveIntensity: 0.55 })}
    </mesh>
    {tex && (
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[0.36, 0.36]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
    )}
    <mesh position={[-0.2, -0.26, 0]} rotation={[0, 0, Math.PI]}>
      <coneGeometry args={[0.08, 0.14, 3]} />
      {mat(c, { emissive: c, emissiveIntensity: 0.55 })}
    </mesh>
    {dots && [-0.17, 0, 0.17].map((x) => (
      <mesh key={x} position={[x, 0, 0.05]}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    ))}
  </group>
);

/** Floating flat label in 3D (always faces +z). */
export const Label3D: React.FC<{ p: V3; text: string; color?: string; w?: number; h?: number; size?: number; bg?: string; o?: number; r?: V3 }> = ({ p, text, color = "#fff", w = 1, h = 0.5, size = 120, bg, o = 1, r }) => (
  <mesh position={p} rotation={r}>
    <planeGeometry args={[w, h]} />
    <meshBasicMaterial map={labelTex(text, color, { size, bg, w: 512, h: Math.round((512 * h) / w) })} transparent opacity={o} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
  </mesh>
);

/** A glowing tube along a list of points. */
export const Tube: React.FC<{ pts: V3[]; c: string; r?: number; ei?: number; seg?: number }> = ({ pts, c, r = 0.02, ei = 2.5, seg = 48 }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), seg, r, 8, false), [JSON.stringify(pts), r, seg]);
  return (
    <mesh geometry={geo}>
      {neon(c, ei)}
    </mesh>
  );
};

/** Pulses traveling along a polyline (data packets). */
export const Packets: React.FC<{ a: V3; b: V3; f: number; c: string; n?: number; speed?: number; size?: number; arc?: number }> = ({ a, b, f, c, n = 4, speed = 0.02, size = 0.06, arc = 0 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const t = (f * speed + i / n) % 1;
      const y = Math.sin(t * Math.PI) * arc;
      return (
        <group key={i} position={[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t]}>
          <mesh>
            <sphereGeometry args={[size, 12, 12]} />
            {neon(c, 3)}
          </mesh>
        </group>
      );
    })}
  </>
);

// Rendering setup ---------------------------------------------------------------------
/**
 * Configures tone mapping / environment reflections, enables shadows on every
 * mesh and renders through a bloom composer (priority 1 takes over r3f's render).
 */
export const PostFX: React.FC<{ bloom?: number; radius?: number; threshold?: number; exposure?: number; env?: number }> = ({ bloom = 0.75, radius = 0.45, threshold = 1.5, exposure = 0.95, env = 0.22 }) => {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = exposure;
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    (scene as any).environmentIntensity = env;
    pmrem.dispose();
    const c = new EffectComposer(gl);
    c.setPixelRatio(1);
    c.setSize(size.width, size.height);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), bloom, radius, threshold));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, size.width, size.height]);
  useFrame(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.userData.shadow === undefined) {
        const mt = m.material as THREE.Material;
        const solid = !(mt as any).transparent && (mt as THREE.MeshStandardMaterial).isMeshStandardMaterial;
        m.castShadow = solid;
        m.receiveShadow = solid;
        m.userData.shadow = true;
      }
    });
    composer.render();
  }, 1);
  return null;
};

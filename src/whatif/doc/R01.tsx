/**
 * R-01 — the hero humanoid of the robot documentary.
 *
 * Fully procedural, ~1.75 m tall, faces +z, feet at y = 0.
 *   - smooth lathe-turned shells (thigh, shin, upper arm, forearm, chest, pelvis)
 *     with panel seams and bolts, white clearcoat over a dark metal frame
 *   - rotary actuators at every joint (housing, accent ring, bolt circle)
 *   - hands with a palm and five fingers (three phalanges each, thumb two)
 *   - helmet head with a dark visor, LED eye strip, ear sensors, top camera
 *   - back battery pack with charge bars, chest computer + fan (x-ray / explode)
 * Build controls: `parts` (what has been assembled), `shell` (0 = bare frame,
 * 1 = fully clad), `explode` (0..1 exploded view), `xray` (shell → glass),
 * `eyes` (visor LED brightness), `variant` (colours / head) for reference robots.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import { neon, roundedBoxGeo, type V3 } from "../techKit";

// --------------------------------------------------------------- pose ----------
export type Pose = {
  rootY: number; // body bob (m)
  lean: number; // whole-body pitch
  waist: V3;
  neck: [number, number]; // pitch, yaw
  lSh: V3; rSh: V3; // shoulder x (forward swing), y (twist), z (abduction)
  lEl: number; rEl: number; // elbow flex (positive bends forward)
  lWr: number; rWr: number;
  lHip: [number, number]; rHip: [number, number]; // pitch (positive = leg forward), roll
  lKnee: number; rKnee: number; // flex (positive)
  lAnk: number; rAnk: number;
  lGrip: number; rGrip: number; // 0 open .. 1 fist
};

export const REST: Pose = {
  rootY: 0, lean: 0, waist: [0, 0, 0], neck: [0, 0],
  lSh: [0, 0, 0.08], rSh: [0, 0, -0.08], lEl: 0.15, rEl: 0.15, lWr: 0, rWr: 0,
  lHip: [0, 0], rHip: [0, 0], lKnee: 0.02, rKnee: 0.02, lAnk: 0, rAnk: 0, lGrip: 0.25, rGrip: 0.25,
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t));
export const mixPose = (a: Pose, b: Pose, t: number): Pose => {
  const o: any = {};
  for (const k of Object.keys(a) as (keyof Pose)[]) {
    const va = a[k] as any, vb = b[k] as any;
    o[k] = Array.isArray(va) ? lerpV(va, vb, t) : lerp(va, vb, t);
  }
  return o;
};
export const withPose = (p: Partial<Pose>): Pose => ({ ...REST, ...p });

/** Idle: slight breathing sway and look-around. */
export const idlePose = (f: number, seed = 0): Pose =>
  withPose({
    rootY: Math.sin(f * 0.05 + seed) * 0.004,
    waist: [Math.sin(f * 0.05 + seed) * 0.015, Math.sin(f * 0.013 + seed) * 0.05, 0],
    neck: [Math.sin(f * 0.017 + seed) * 0.05, Math.sin(f * 0.011 + seed * 2) * 0.25],
    lSh: [Math.sin(f * 0.05 + seed) * 0.03, 0, 0.1], rSh: [-Math.sin(f * 0.05 + seed) * 0.03, 0, -0.1],
  });

/** Walk cycle; phase advances with frame * speed. */
export const walkPose = (f: number, speed = 1, stride = 1): Pose => {
  const ph = f * 0.11 * speed;
  const s = Math.sin(ph), c = Math.cos(ph);
  const lift = (x: number) => Math.max(0, x);
  return withPose({
    rootY: Math.abs(Math.sin(ph)) * 0.025 * stride - 0.02,
    lean: 0.05 * stride,
    waist: [0, s * 0.07 * stride, 0],
    neck: [0.02, -s * 0.04],
    lHip: [s * 0.42 * stride, 0.02], rHip: [-s * 0.42 * stride, -0.02],
    lKnee: 0.1 + lift(-c) * 0.75 * stride, rKnee: 0.1 + lift(c) * 0.75 * stride,
    lAnk: -s * 0.18 * stride, rAnk: s * 0.18 * stride,
    lSh: [-s * 0.35 * stride, 0, 0.1], rSh: [s * 0.35 * stride, 0, -0.1],
    lEl: 0.35 + lift(s) * 0.25, rEl: 0.35 + lift(-s) * 0.25,
  });
};

/** Reach forward with the right hand (t: 0..1), optional grip. */
export const reachPose = (t: number, grip = 0, height = 0): Pose =>
  withPose({
    lean: 0.08 * t,
    waist: [0.12 * t, -0.15 * t, 0],
    neck: [0.22 * t, -0.1 * t],
    rSh: [-1.05 * t - height * 0.5, 0.15 * t, -0.12],
    rEl: 0.15 + 0.55 * t * (1 - height * 0.5),
    rWr: -0.2 * t,
    rGrip: lerp(0.15, 1, grip),
    lSh: [0.1 * t, 0, 0.12],
    lKnee: 0.12 * t, rKnee: 0.12 * t, lHip: [-0.1 * t, 0], rHip: [-0.1 * t, 0], rootY: -0.03 * t,
  });

/** Wave with the right hand. */
export const wavePose = (f: number): Pose =>
  withPose({ rSh: [-2.65, 0, -0.38], rEl: 0.3 + Math.sin(f * 0.2) * 0.3, rWr: Math.sin(f * 0.2) * 0.2, rGrip: 0, neck: [0.05, -0.15] });

/** Carry a box with both arms. */
export const carryPose = (f: number, walking = true): Pose => {
  const w = walking ? walkPose(f, 0.85, 0.75) : REST;
  return { ...w, lSh: [-0.7, 0, 0.06], rSh: [-0.7, 0, -0.06], lEl: 0.95, rEl: 0.95, lWr: 0.2, rWr: 0.2, lGrip: 0.5, rGrip: 0.5 };
};

/** Off balance (t 0..1) then recover — for the balance chapter. */
export const stumblePose = (t: number): Pose =>
  withPose({
    lean: -0.25 * t, waist: [-0.15 * t, 0, 0.1 * t],
    lSh: [-0.5 * t, 0, 0.9 * t], rSh: [-0.4 * t, 0, -1.1 * t], lEl: 0.3, rEl: 0.3,
    lHip: [0.35 * t, 0.08 * t], lKnee: 0.5 * t, rKnee: 0.25 * t, rHip: [-0.1 * t, 0],
    lGrip: 0, rGrip: 0,
  });

// ------------------------------------------------------------ materials --------
export type Variant = { shell: string; frame: string; accent: string; visor: string; head: "visor" | "ring" | "round"; label?: string };
export const R01_LOOK: Variant = { shell: "#e8ebef", frame: "#1b1e24", accent: "#38bdf8", visor: "#05070c", head: "visor", label: "R-01" };

const matCache = new Map<string, THREE.Material>();
const M = (key: string, make: () => THREE.Material) => {
  if (!matCache.has(key)) matCache.set(key, make());
  return matCache.get(key)!;
};
const shellMat = (c: string, xray: number) =>
  xray > 0.01
    ? M(`shx-${c}-${xray.toFixed(2)}`, () => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: 1 - xray * 0.82, roughness: 0.15, metalness: 0, clearcoat: 1, depthWrite: xray < 0.5 }))
    : M(`sh-${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.9 }));
const frameMat = (c: string) => M(`fr-${c}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.85 }));
const rubberMat = () => M("rubber", () => new THREE.MeshStandardMaterial({ color: "#0c0d10", roughness: 0.85, metalness: 0.1 }));
const steelMat = () => M("steel2", () => new THREE.MeshStandardMaterial({ color: "#5b6270", roughness: 0.35, metalness: 0.9, envMapIntensity: 0.6 }));
const visorMat = (c: string) => M(`vi-${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.04, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.4 }));

// ------------------------------------------------------------ geometry ---------
const geoCache = new Map<string, THREE.BufferGeometry>();
const G = (key: string, make: () => THREE.BufferGeometry) => {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key)!;
};
/** Lathe shell from (radius, y) control points, smoothed with a spline. */
const lathe = (key: string, pts: [number, number][], seg = 40) =>
  G(`lathe-${key}`, () => {
    // LatheGeometry faces outward only when the profile runs bottom → top
    const ordered = pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts;
    const curve = new THREE.SplineCurve(ordered.map(([r, y]) => new THREE.Vector2(r, y)));
    const g = new THREE.LatheGeometry(curve.getPoints(28), seg);
    g.computeVertexNormals();
    return g;
  });

// limb shells (local: joint at y=0, limb extends to -L)
const THIGH = () => lathe("thigh", [[0.001, 0.02], [0.072, 0.0], [0.082, -0.08], [0.078, -0.2], [0.064, -0.33], [0.052, -0.4], [0.001, -0.41]]);
const SHIN = () => lathe("shin", [[0.001, -0.01], [0.058, -0.03], [0.066, -0.12], [0.056, -0.27], [0.044, -0.37], [0.001, -0.39]]);
const UPPER = () => lathe("upper", [[0.001, 0.0], [0.05, -0.02], [0.056, -0.09], [0.05, -0.2], [0.042, -0.26], [0.001, -0.27]]);
const FORE = () => lathe("fore", [[0.001, 0.0], [0.045, -0.02], [0.05, -0.08], [0.041, -0.2], [0.034, -0.24], [0.001, -0.25]]);
const CHEST = () => lathe("chest2", [[0.001, -0.02], [0.14, -0.015], [0.172, 0.05], [0.185, 0.12], [0.175, 0.18], [0.13, 0.225], [0.05, 0.24], [0.001, 0.242]], 48);
const ABDO = () => lathe("abdo", [[0.001, -0.005], [0.105, 0.0], [0.118, 0.06], [0.125, 0.12], [0.135, 0.15], [0.001, 0.152]], 40);
const PELVIS = () => lathe("pelvis", [[0.001, 0.06], [0.11, 0.06], [0.14, 0.0], [0.13, -0.06], [0.08, -0.1], [0.001, -0.11]], 40);

// -------------------------------------------------------------- parts -----------
const Actuator: React.FC<{ r?: number; l?: number; accent: string; frame: string; axis?: "x" | "z"; glow?: number }> = ({ r = 0.05, l = 0.07, accent, frame, axis = "x", glow = 1 }) => (
  <group rotation={axis === "x" ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]}>
    <mesh material={frameMat(frame)} castShadow>
      <cylinderGeometry args={[r, r, l, 28]} />
    </mesh>
    {[-1, 1].map((s) => (
      <group key={s} position={[0, (s * l) / 2, 0]}>
        <mesh material={steelMat()}>
          <cylinderGeometry args={[r * 0.72, r * 0.72, 0.006, 28]} />
        </mesh>
        <mesh position={[0, s * 0.004, 0]}>
          <torusGeometry args={[r * 0.86, 0.004, 6, 32]} />
          {neon(accent, 0.55 * glow)}
        </mesh>
        {Array.from({ length: 6 }, (_, k) => (
          <mesh key={k} material={steelMat()} position={[Math.cos((k / 6) * Math.PI * 2) * r * 0.55, s * 0.004, Math.sin((k / 6) * Math.PI * 2) * r * 0.55]}>
            <cylinderGeometry args={[0.005, 0.005, 0.006, 6]} />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);

/** Panel seam ring around a lathe shell. */
const Seam: React.FC<{ y: number; r: number }> = ({ y, r }) => (
  <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={rubberMat()}>
    <torusGeometry args={[r, 0.0028, 4, 40]} />
  </mesh>
);

/** Inner load-bearing strut (always there; visible when the shell is off). */
const Strut: React.FC<{ L: number; frame: string; w?: number }> = ({ L, frame, w = 0.028 }) => (
  <group position={[0, -L / 2, 0]}>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * w * 0.9, 0, 0]} material={frameMat(frame)} castShadow>
        <boxGeometry args={[w * 0.55, L * 0.92, w * 1.4]} />
      </mesh>
    ))}
    {[-0.3, 0, 0.3].map((t) => (
      <mesh key={t} position={[0, t * L, 0]} material={frameMat(frame)}>
        <boxGeometry args={[w * 2.2, 0.012, w * 1.2]} />
      </mesh>
    ))}
    <mesh position={[0, 0, w * 0.9]} material={M("cable", () => new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.5 }))}>
      <cylinderGeometry args={[0.005, 0.005, L * 0.9, 6]} />
    </mesh>
  </group>
);

const Finger: React.FC<{ len: number[]; curl: number; frame: string; shell: string; r?: number }> = ({ len, curl, frame, shell, r = 0.0085 }) => {
  const seg = (i: number): React.ReactNode =>
    i >= len.length ? null : (
      <group rotation={[curl * (i === 0 ? 1.0 : 1.25), 0, 0]}>
        <mesh material={frameMat(frame)}>
          <sphereGeometry args={[r * 1.05, 10, 8]} />
        </mesh>
        <mesh position={[0, -len[i] / 2, 0]} material={shellMat(shell, 0)} castShadow>
          <capsuleGeometry args={[r, len[i] - r * 1.6, 4, 10]} />
        </mesh>
        <group position={[0, -len[i], 0]}>{seg(i + 1)}</group>
      </group>
    );
  return <>{seg(0)}</>;
};

export const Hand: React.FC<{ side: number; grip: number; v: Variant; pad: number }> = ({ side, grip, v, pad }) => (
  <group>
    {/* palm */}
    <mesh position={[0, -0.05, 0]} geometry={roundedBoxGeo(0.085, 0.1, 0.032, 0.012)} material={shellMat(v.shell, 0)} castShadow />
    <mesh position={[0, -0.05, 0.0165]} geometry={roundedBoxGeo(0.07, 0.08, 0.004, 0.01)} material={rubberMat()} />
    {/* palm camera (Figure-style) + tactile pads glow when pad>0 */}
    <mesh position={[0, -0.04, 0.019]}>
      <circleGeometry args={[0.008, 16]} />
      <meshBasicMaterial color="#0f172a" />
    </mesh>
    {[-0.027, -0.009, 0.009, 0.027].map((x, k) => (
      <group key={k} position={[x, -0.1, 0]}>
        <Finger len={[0.034, 0.026, 0.02].map((l) => l * (k === 0 || k === 3 ? 0.88 : 1))} curl={grip * (1.05 - k * 0.03)} frame={v.frame} shell={v.shell} />
        {pad > 0 && (
          <mesh position={[0, -0.07 + grip * 0.02, 0.012 + grip * 0.03]}>
            <sphereGeometry args={[0.006, 8, 6]} />
            {neon("#f97316", 2 * pad)}
          </mesh>
        )}
      </group>
    ))}
    {/* thumb */}
    <group position={[side * 0.042, -0.035, 0.012]} rotation={[0.5, 0, side * (0.9 - grip * 0.5)]}>
      <Finger len={[0.032, 0.026]} curl={grip * 0.8} frame={v.frame} shell={v.shell} r={0.0095} />
    </group>
  </group>
);

const Head: React.FC<{ v: Variant; eyes: number; f: number; xray: number }> = ({ v, eyes, f, xray }) => (
  <group>
    {/* neck */}
    <mesh position={[0, 0.035, 0]} material={frameMat(v.frame)}>
      <cylinderGeometry args={[0.035, 0.045, 0.07, 20]} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.028, 0.035, -0.02]} rotation={[0.2, 0, 0]} material={rubberMat()}>
        <cylinderGeometry args={[0.007, 0.007, 0.075, 8]} />
      </mesh>
    ))}
    <group position={[0, 0.16, 0]}>
      {v.head === "round" ? (
        <mesh scale={[1, 1.05, 1]} material={shellMat(v.shell, xray)} castShadow>
          <sphereGeometry args={[0.11, 40, 30]} />
        </mesh>
      ) : (
        <mesh scale={[0.95, 1.12, 1.02]} material={shellMat(v.shell, xray)} castShadow>
          <sphereGeometry args={[0.11, 40, 30]} />
        </mesh>
      )}
      {/* visor / face */}
      {v.head !== "ring" ? (
        <mesh scale={[0.98, 1.0, 1.06]} rotation={[0, 0, 0]} material={visorMat(v.visor)}>
          <sphereGeometry args={[0.112, 40, 24, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.3, Math.PI * 0.38]} />
        </mesh>
      ) : (
        <mesh position={[0, 0, 0.098]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.055, 0.008, 10, 40]} />
          {neon(v.accent, 2.2 * eyes)}
        </mesh>
      )}
      {/* LED eye strip behind the visor */}
      {v.head !== "ring" && eyes > 0.01 && (
        <group position={[0, 0.012, 0.124]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.032, 0, 0]} rotation={[0, s * 0.3, 0]}>
              <capsuleGeometry args={[0.0075, 0.03, 4, 10]} />
              {neon(v.accent, 2.4 * eyes * (0.85 + 0.15 * Math.sin(f * 0.08)))}
            </mesh>
          ))}
        </group>
      )}
      {/* ear sensors + top camera */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.106, 0, 0]} rotation={[0, 0, (s * Math.PI) / 2]}>
          <mesh material={frameMat(v.frame)}>
            <cylinderGeometry args={[0.032, 0.032, 0.02, 24]} />
          </mesh>
          <mesh position={[0, s * -0.011, 0]}>
            <torusGeometry args={[0.024, 0.003, 6, 24]} />
            {neon(v.accent, 0.9 * Math.max(0.2, eyes))}
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.118, 0.03]} geometry={roundedBoxGeo(0.07, 0.02, 0.04, 0.008)} material={frameMat(v.frame)} />
      {[-0.018, 0.018].map((x) => (
        <mesh key={x} position={[x, 0.118, 0.051]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.004, 14]} />
          <meshStandardMaterial color="#020617" roughness={0.05} metalness={0.5} />
        </mesh>
      ))}
    </group>
  </group>
);

// ------------------------------------------------------------- robot -----------
export type R01Props = {
  pose?: Pose;
  f?: number;
  v?: Variant;
  shell?: number; // 0..1
  explode?: number; // 0..1
  xray?: number; // 0..1
  eyes?: number; // 0..1
  parts?: { legs?: boolean; torso?: boolean; arms?: boolean; hands?: boolean; head?: boolean; battery?: boolean };
  flow?: number; // energy flow along the limbs (battery chapter)
  pads?: number; // tactile pads glow
  dof?: number; // highlight joints (degrees-of-freedom chapter)
  heat?: number; // thermal view tint 0..1
};

/** Collect exploded offsets: each part slides outward by `e * k`. */
const ex = (e: number, x: number, y: number, z: number): V3 => [x * e, y * e, z * e];

export const R01: React.FC<R01Props> = ({ pose = REST, f = 0, v = R01_LOOK, shell = 1, explode = 0, xray = 0, eyes = 1, parts = {}, flow = 0, pads = 0, dof = 0, heat = 0 }) => {
  const P = { legs: true, torso: true, arms: true, hands: true, head: true, battery: true, ...parts };
  const S = Math.max(0, Math.min(1, shell));
  const shellOn = S > 0.02;
  const e = explode;
  const shScale = 0.6 + 0.4 * S; // shells "grow" onto the frame as they are fitted
  const sm = shellMat(heat > 0.01 ? "#7c3aed" : v.shell, xray);
  const jointGlow = 1 + dof * 2.5 * (0.6 + 0.4 * Math.sin(f * 0.2));

  const Leg = (side: number) => {
    const hip = side < 0 ? pose.lHip : pose.rHip;
    const knee = side < 0 ? pose.lKnee : pose.rKnee;
    const ank = side < 0 ? pose.lAnk : pose.rAnk;
    return (
      <group position={[side * 0.1, 0, 0]}>
        <group position={ex(e, side * 0.25, -0.05, 0)} rotation={[-hip[0], 0, side * hip[1]]}>
          <Actuator r={0.058} l={0.09} accent={v.accent} frame={v.frame} glow={jointGlow} />
          <Strut L={0.41} frame={v.frame} w={0.032} />
          {shellOn && (
            <group position={ex(e, side * 0.15, 0, 0.1)} scale={[shScale, 1, shScale]}>
              <mesh geometry={THIGH()} material={sm} castShadow position={[0, -0.03, 0]} />
              <Seam y={-0.13} r={0.081} />
              <Seam y={-0.3} r={0.067} />
            </group>
          )}
          <group position={[0, -0.43, 0]}>
            <group position={ex(e, side * 0.1, -0.1, 0)} rotation={[knee, 0, 0]}>
              <Actuator r={0.062} l={0.1} accent={v.accent} frame={v.frame} glow={jointGlow} />
              <Strut L={0.4} frame={v.frame} w={0.03} />
              {shellOn && (
                <group position={ex(e, side * 0.15, 0, 0.12)} scale={[shScale, 1, shScale]}>
                  <mesh geometry={SHIN()} material={sm} castShadow position={[0, -0.02, 0]} />
                  <Seam y={-0.2} r={0.06} />
                  {/* knee cap */}
                  <mesh position={[0, 0.0, 0.058]} geometry={roundedBoxGeo(0.07, 0.08, 0.03, 0.015)} material={sm} />
                </group>
              )}
              <group position={[0, -0.42, 0]} rotation={[-ank, 0, 0]}>
                <group position={ex(e, 0, -0.15, 0.05)}>
                  <Actuator r={0.04} l={0.075} accent={v.accent} frame={v.frame} glow={jointGlow} />
                  {/* foot */}
                  <mesh position={[0, -0.055, 0.04]} geometry={roundedBoxGeo(0.1, 0.05, 0.24, 0.02)} material={shellOn ? sm : frameMat(v.frame)} castShadow />
                  <mesh position={[0, -0.083, 0.04]} geometry={roundedBoxGeo(0.104, 0.014, 0.245, 0.006)} material={rubberMat()} />
                  <mesh position={[0, -0.05, 0.16]} geometry={roundedBoxGeo(0.098, 0.04, 0.05, 0.016)} material={frameMat(v.frame)} />
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    );
  };

  const Arm = (side: number) => {
    const sh = side < 0 ? pose.lSh : pose.rSh;
    const el = side < 0 ? pose.lEl : pose.rEl;
    const wr = side < 0 ? pose.lWr : pose.rWr;
    const grip = side < 0 ? pose.lGrip : pose.rGrip;
    return (
      <group position={[side * 0.262, 0.13, 0]}>
        <group position={ex(e, side * 0.3, 0.05, 0)} rotation={[sh[0], sh[1], sh[2]]}>
          <Actuator r={0.056} l={0.085} accent={v.accent} frame={v.frame} glow={jointGlow} />
          {shellOn && (
            <mesh position={[side * 0.012, 0.02, 0]} scale={[1.05 * shScale, 0.75, 1 * shScale]} material={sm} castShadow>
              <sphereGeometry args={[0.07, 28, 18, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
            </mesh>
          )}
          <group position={[0, -0.03, 0]}>
            <Strut L={0.27} frame={v.frame} w={0.026} />
            {shellOn && (
              <group position={ex(e, side * 0.12, 0, 0.08)} scale={[shScale, 1, shScale]}>
                <mesh geometry={UPPER()} material={sm} castShadow />
                <Seam y={-0.14} r={0.053} />
              </group>
            )}
            <group position={[0, -0.28, 0]}>
              <group position={ex(e, side * 0.08, -0.08, 0)} rotation={[-el, 0, 0]}>
                <Actuator r={0.044} l={0.075} accent={v.accent} frame={v.frame} glow={jointGlow} />
                <Strut L={0.25} frame={v.frame} w={0.022} />
                {shellOn && (
                  <group position={ex(e, side * 0.1, 0, 0.1)} scale={[shScale, 1, shScale]}>
                    <mesh geometry={FORE()} material={sm} castShadow />
                    <Seam y={-0.12} r={0.047} />
                    {/* status light on the forearm */}
                    <mesh position={[0, -0.09, 0.048]}>
                      <boxGeometry args={[0.02, 0.05, 0.004]} />
                      {neon(v.accent, 1.2)}
                    </mesh>
                  </group>
                )}
                <group position={[0, -0.26, 0]} rotation={[wr, 0, 0]}>
                  <mesh material={frameMat(v.frame)} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.025, 0.025, 0.05, 18]} />
                  </mesh>
                  {P.hands && (
                    <group position={ex(e, side * 0.06, -0.12, 0.04)}>
                      <Hand side={side} grip={grip} v={v} pad={pads} />
                    </group>
                  )}
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    );
  };

  return (
    <group position={[0, pose.rootY, 0]} rotation={[pose.lean, 0, 0]}>
      {/* ---------------- legs + pelvis ---------------- */}
      <group position={[0, 0.98, 0]}>
        {P.legs && (
          <>
            {Leg(-1)}
            {Leg(1)}
          </>
        )}
        <mesh material={frameMat(v.frame)} castShadow>
          <boxGeometry args={[0.24, 0.06, 0.1]} />
        </mesh>
        {shellOn && (
          <group scale={[0.95 * shScale, 1, 0.74 * shScale]} position={ex(e, 0, -0.08, 0.12)}>
            <mesh geometry={PELVIS()} material={sm} castShadow />
            <Seam y={0.0} r={0.14} />
          </group>
        )}
        {/* --------------- torso (waist joint) --------------- */}
        {P.torso && (
          <group position={[0, 0.06, 0]} rotation={pose.waist}>
            {/* spine column */}
            <mesh position={[0, 0.12, -0.02]} material={frameMat(v.frame)}>
              <cylinderGeometry args={[0.035, 0.04, 0.24, 16]} />
            </mesh>
            {[0.04, 0.1, 0.16, 0.22].map((y) => (
              <mesh key={y} position={[0, y, -0.02]} material={steelMat()}>
                <cylinderGeometry args={[0.05, 0.05, 0.012, 20]} />
              </mesh>
            ))}
            {/* ribs (frame) */}
            {!shellOn && [0.16, 0.26, 0.36].map((y) => (
              <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 0.62, 1]} material={frameMat(v.frame)}>
                <torusGeometry args={[0.15, 0.009, 6, 32]} />
              </mesh>
            ))}
            {/* computer + fan + battery (seen in x-ray / exploded / bare frame) */}
            <group position={ex(e, 0, 0.05, 0.35)}>
              <mesh position={[0, 0.3, 0.02]} geometry={roundedBoxGeo(0.16, 0.1, 0.07, 0.01)} material={frameMat("#0f172a")} />
              <mesh position={[0, 0.3, 0.057]}>
                <planeGeometry args={[0.13, 0.07]} />
                <meshBasicMaterial color="#14532d" toneMapped={false} />
              </mesh>
              {Array.from({ length: 4 }, (_, k) => (
                <mesh key={k} position={[-0.045 + k * 0.03, 0.3, 0.0585]}>
                  <boxGeometry args={[0.018, 0.018, 0.003]} />
                  {neon(k % 2 ? v.accent : "#22c55e", 1.2)}
                </mesh>
              ))}
              <group position={[0, 0.18, 0.04]} rotation={[Math.PI / 2, f * 0.4, 0]}>
                <mesh material={frameMat(v.frame)}>
                  <cylinderGeometry args={[0.045, 0.045, 0.02, 24]} />
                </mesh>
                {Array.from({ length: 7 }, (_, k) => (
                  <mesh key={k} position={[0, 0.011, 0]} rotation={[0, (k / 7) * Math.PI * 2, 0]} material={steelMat()}>
                    <boxGeometry args={[0.006, 0.003, 0.08]} />
                  </mesh>
                ))}
              </group>
            </group>
            {P.battery && (
              <group position={ex(e, 0, 0.05, -0.4)}>
                <mesh position={[0, 0.22, -0.13]} geometry={roundedBoxGeo(0.22, 0.26, 0.08, 0.02)} material={frameMat("#20242c")} castShadow />
                {Array.from({ length: 5 }, (_, k) => (
                  <mesh key={k} position={[-0.07 + k * 0.035, 0.32, -0.171]}>
                    <boxGeometry args={[0.025, 0.012, 0.004]} />
                    {neon(k < 4 ? "#22c55e" : "#334155", k < 4 ? 1.5 + flow : 0.2)}
                  </mesh>
                ))}
                {flow > 0 &&
                  Array.from({ length: 10 }, (_, k) => {
                    const t = (f * 0.03 + k / 10) % 1;
                    return (
                      <mesh key={k} position={[Math.sin(k * 2.1) * 0.12, 0.22 + (t - 0.5) * 0.8 * (k % 2 ? 1 : -1), 0.0]}>
                        <sphereGeometry args={[0.012, 8, 6]} />
                        {neon(v.accent, 3 * flow)}
                      </mesh>
                    );
                  })}
              </group>
            )}
            {/* chest shell */}
            {shellOn && (
              <group position={ex(e, 0, 0.12, 0.3)} scale={[0.9 * shScale, 1, 0.68 * shScale]}>
                {/* abdomen (narrow waist) + chest plate */}
                <mesh position={[0, 0.02, 0]} geometry={ABDO()} material={sm} castShadow />
                <Seam y={0.1} r={0.121} />
                <group position={[0, 0.2, 0]}>
                  <mesh geometry={CHEST()} material={sm} castShadow />
                  <Seam y={0.03} r={0.158} />
                  <Seam y={0.19} r={0.162} />
                </group>
              </group>
            )}
            {shellOn && xray < 0.5 && v.label && (
              <group position={[-0.075, 0.33, 0.124 + e * 0.3]} rotation={[0, -0.32, 0]}>
                <mesh>
                  <planeGeometry args={[0.07, 0.03]} />
                  <meshBasicMaterial map={labelPlate(v.label, v.accent)} transparent toneMapped={false} />
                </mesh>
              </group>
            )}
            {shellOn && (
              <mesh position={[0, 0.26, 0.126 + e * 0.3]}>
                <boxGeometry args={[0.1, 0.006, 0.004]} />
                {neon(v.accent, 1.3 * Math.max(0.3, eyes))}
              </mesh>
            )}
            {/* arms */}
            {P.arms && (
              <group position={[0, 0.3, 0]}>
                {Arm(-1)}
                {Arm(1)}
              </group>
            )}
            {/* head */}
            {P.head && (
              <group position={ex(e, 0, 0.35, 0)}>
                <group position={[0, 0.45, 0]} rotation={[pose.neck[0], pose.neck[1], 0]}>
                  <Head v={v} eyes={eyes} f={f} xray={xray} />
                </group>
              </group>
            )}
          </group>
        )}
      </group>
    </group>
  );
};

const plateCache = new Map<string, THREE.CanvasTexture>();
const labelPlate = (text: string, accent: string) => {
  const k = `${text}-${accent}`;
  if (!plateCache.has(k)) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 110;
    const g = c.getContext("2d")!;
    g.fillStyle = "#1b1e24";
    g.font = "900 78px Arial";
    g.textBaseline = "middle";
    g.fillText(text, 6, 58);
    g.fillStyle = accent;
    g.fillRect(6, 98, 120, 8);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    plateCache.set(k, t);
  }
  return plateCache.get(k)!;
};

/** Reference-robot looks (illustrative, not replicas). */
export const LOOKS: Record<string, Variant> = {
  r01: R01_LOOK,
  optimus: { shell: "#f1f2f4", frame: "#121318", accent: "#e5e7eb", visor: "#020203", head: "visor" },
  atlas: { shell: "#d7dbe0", frame: "#2a2d33", accent: "#fbbf24", visor: "#0b0c10", head: "ring" },
  unitree: { shell: "#3a3f48", frame: "#101215", accent: "#60a5fa", visor: "#050608", head: "visor" },
  digit: { shell: "#3f4652", frame: "#1d2128", accent: "#f97316", visor: "#0a0b0e", head: "round" },
  neo: { shell: "#c9c2b6", frame: "#3a3530", accent: "#e7e5e4", visor: "#1c1917", head: "round" },
  vin: { shell: "#f4f5f7", frame: "#151821", accent: "#ef4444", visor: "#05070c", head: "visor" },
  ghost: { shell: "#38bdf8", frame: "#0c4a6e", accent: "#a5f3fc", visor: "#082f49", head: "visor" },
};

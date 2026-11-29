/**
 * Shot table for the robot documentary. Each shot maps segment progress
 * t ∈ [0,1] (plus frames) to a zone, a camera and the actors on stage.
 */
import React from "react";
import * as THREE from "three";
import { Person, neon, type V3 } from "../techKit";
import { RobotArm, metal } from "../techLabDetail";
import { Car } from "../techPropsEV";
import { Hand, R01, LOOKS, REST, carryPose, idlePose, mixPose, reachPose, stumblePose, walkPose, wavePose, withPose, type Pose, type R01Props } from "./R01";
import { camPath, orbit, Cup, Tray, Tote, type CamKey } from "./docKit";
import { GhostBot, Cloth, type HouseState, type SimState, type ExpoBot } from "./zones";
import type { HallState } from "./zoneHall";
import { WheelBot } from "./zoneHall";

export type Zone = "hall" | "house" | "warehouse" | "sim" | "expo" | "core" | "city" | "globe";
export type Actor = { p: V3; ry?: number; s?: number; pose: Pose; props?: Partial<R01Props>; ghost?: boolean; fail?: boolean };
export type ShotOut = {
  zone: Zone;
  cam: CamKey;
  hall?: HallState & { parts?: ("bay" | "carline" | "test" | "workshop")[] };
  house?: HouseState;
  sim?: SimState;
  expo?: { bots?: ExpoBot[]; focus?: number; map?: number; spin?: number };
  core?: { links?: number };
  city?: { door?: number; night?: number };
  warehouse?: { digits?: boolean };
  globe?: { pins?: string[]; arcs?: [string, string][]; arcT?: number; rot?: number; tiltX?: number };
  robots?: Actor[];
  extra?: React.ReactNode;
  overlay?: string;
  depth?: boolean;
  aperture?: number;
  pov?: boolean; // first-person: no camera guard / drift
  avoid?: V3[]; // extra bodies (people) the camera must not pass through
  bloom?: number;
};
type ShotFn = (t: number, lf: number, f: number, dur: number) => ShotOut;

const BAY: V3 = [0, 0.16, 0];
const sm = (a: number, b: number, t: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ss = (a: number, b: number, t: number) => { const x = sm(a, b, t); return x * x * (3 - 2 * x); };
const TEST: V3 = [13, 0, -1];
const tp = (dx: number, dy: number, dz: number): V3 => [TEST[0] + dx, TEST[1] + dy, TEST[2] + dz];
const HOUSE_TABLE: V3 = [0.2, 0, -1.3];
const ht = (dx: number, dy: number, dz: number): V3 => [HOUSE_TABLE[0] + dx, HOUSE_TABLE[1] + dy, HOUSE_TABLE[2] + dz];

/** R-01 standing in front of the dining table, facing it. */
const r01AtTable = (pose: Pose, props: Partial<R01Props> = {}): Actor => ({ p: ht(0.1, 0, 0.75), ry: Math.PI, pose, props });

export const SHOTS: Record<string, ShotFn> = {
  // ------------------------------------------------------------------ CH 1
  carline: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["carline", "bay"], screen: "LINE 04 · BODY SHOP" },
    cam: camPath([
      { pos: [-14, 1.1, -10.5], look: [-6, 1.2, -15], fov: 38 },
      { pos: [-4, 1.3, -11.2], look: [3, 1.3, -14], fov: 36 },
      { pos: [1.6, 1.55, -11.4], look: [3.2, 1.35, -13.8], fov: 32 },
    ], t),
    aperture: 0.0004,
  }),
  carline_high: (t) => ({
    zone: "hall",
    hall: { parts: ["carline", "bay", "workshop"] },
    cam: camPath([{ pos: [2, 2.2, -11], look: [3.2, 1.3, -14], fov: 34 }, { pos: [-2, 9, -3], look: [2, 0.8, -16], fov: 42 }], t),
    aperture: 0.00012,
  }),
  explode_hero: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay"], lights: 0.35, arms: 0, noArms: true },
    robots: [{ p: BAY, pose: idlePose(f), props: { explode: ss(0.05, 0.45, t) * (1 - ss(0.85, 1, t) * 0.3), xray: 0.0 } }],
    cam: orbit([0, 1.1, 0], 3.6 - t * 0.6, 0.5, -0.6 + t * 1.4, 1.0),
    aperture: 0.0003,
  }),
  lab_lights: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay", "test", "workshop"], lights: ss(0.0, 0.55, t), arms: 0, screen: "PROJECT R-01" },
    cam: camPath([{ pos: [0, 2.2, 8.5], look: [0, 1.6, -2], fov: 40 }, { pos: [0, 2.0, 6.0], look: [0, 1.8, -3], fov: 38 }], t),
    aperture: 0.0002,
  }),
  // ------------------------------------------------------------------ CH 2
  arms_line: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["carline"], worker: false },
    cam: camPath([{ pos: [-12, 3.4, -9.2], look: [-8, 1.4, -16], fov: 40 }, { pos: [-5, 2.9, -9.6], look: [-1, 1.5, -16], fov: 38 }], t),
    aperture: 0.0003,
  }),
  wheel_vs_legs: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["workshop", "bay"], wheeled: ss(0.05, 0.6, t), arms: 0 },
    robots: [{ p: [-12.6, 0, -0.2], ry: 0.3, pose: idlePose(f), props: { shell: 0, parts: { arms: false, head: false, hands: false, torso: false } } }],
    cam: camPath([{ pos: [-15.5, 1.4, 3.4], look: [-12, 0.6, -0.4], fov: 38 }, { pos: [-14.2, 1.1, 3.6], look: [-10.4, 0.5, -1.0], fov: 36 }], t),
    aperture: 0.0004,
  }),
  house_measure: (t, lf, f) => ({
    zone: "house",
    house: { measure: ss(0.15, 0.9, t) },
    robots: [{ p: [-3.2, 0, 1.6], ry: -1.2, pose: idlePose(f), ghost: true }],
    cam: camPath([{ pos: [2.5, 1.7, 4.6], look: [-2.8, 1.0, -0.2], fov: 40 }, { pos: [0.4, 1.5, 3.8], look: [-3.8, 1.0, 0.4], fov: 40 }], t),
    aperture: 0.0002,
  }),
  workbench: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["workshop", "bay"], arms: 0.3 },
    robots: [{ p: [-12, 0, -1.55], ry: Math.PI, pose: reachPose(0.6 + 0.3 * Math.sin(f * 0.04), 0.6, 0.2) }],
    cam: camPath([{ pos: [-10.2, 1.6, 0.6], look: [-12, 1.0, -2.2], fov: 36 }, { pos: [-13.8, 1.5, 0.4], look: [-12, 1.0, -2.2], fov: 36 }], t),
    aperture: 0.0005,
  }),
  expo_two: (t, lf, f) => ({
    zone: "expo",
    expo: { focus: t < 0.5 ? 0 : 3 },
    cam: t < 0.5
      ? camPath([{ pos: [-3.4, 1.6, 1.8], look: [-4.6, 1.2, -2.4], fov: 36 }, { pos: [-2.6, 1.4, 1.2], look: [-4.4, 1.2, -2.6], fov: 32 }], t * 2)
      : camPath([{ pos: [2.4, 1.5, 1.0], look: [1.4, 1.1, -3.8], fov: 34 }, { pos: [1.8, 1.3, 0.6], look: [1.2, 1.1, -3.9], fov: 32 }], t * 2 - 1),
    aperture: 0.0004,
  }),
  map_vn: (t, lf, f) => ({
    zone: "globe",
    globe: { pins: ["vn", "lv"], arcs: [["vn", "lv"]], arcT: ss(0.2, 0.7, t), rot: 2.86 - ss(0.1, 0.9, t) * 2.0 },
    cam: { pos: [0, 0.6, 9 - t * 1.2], look: [0, 0.4, 0], fov: 38 },
    aperture: 0,
  }),
  assembly_start: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay", "test", "workshop"], arms: ss(0.3, 0.6, t) },
    robots: [{ p: [0, 0.16 + 1.2 * (1 - ss(0.0, 0.6, t)), 0], pose: REST, props: { shell: 0, parts: { legs: false, arms: false, head: false, hands: false, battery: false } } }],
    cam: camPath([{ pos: [5.5, 3.2, 6.5], look: [0, 1.4, 0], fov: 38 }, { pos: [2.2, 1.7, 3.2], look: [0, 1.25, 0], fov: 34 }], t),
    aperture: 0.0004,
  }),
  // ------------------------------------------------------------------ CH 3
  frame_build: (t, lf, f) => {
    const legs = t > 0.15, arms = t > 0.45, head = t > 0.75;
    return {
      zone: "hall",
      hall: { parts: ["bay"], noArms: true },
      robots: [{ p: BAY, pose: REST, props: { shell: 0, explode: Math.max(0, 0.6 - t) * 0.6, parts: { legs, arms, hands: arms, head, battery: false } } }],
      cam: orbit([0, 1.0, 0], 4.6, 1.1 - t * 0.5, 0.4 + t * 1.0, 1.0),
      aperture: 0.0004,
    };
  },
  actuator_macro: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay"], noArms: true },
    robots: [{ p: BAY, pose: withPose({ rEl: 0.3 + 0.9 * (0.5 + 0.5 * Math.sin(f * 0.06)), rSh: [-0.3, 0, -0.15] }), props: { shell: 0.4, xray: 0.6, dof: 0.4 } }],
    cam: camPath([{ pos: [-0.9, 1.35, 0.9], look: [-0.22, 1.15, 0.05], fov: 30 }, { pos: [-0.65, 1.25, 0.55], look: [-0.24, 1.12, 0.05], fov: 26 }], t),
    aperture: 0.001,
  }),
  shoulder_axes: (t, lf, f) => {
    const ph = f * 0.05;
    const pose = t < 0.4 ? withPose({ lEl: 0.2 + 1.3 * (0.5 + 0.5 * Math.sin(ph)) }) : withPose({ lSh: [-0.9 * (0.5 + 0.5 * Math.sin(ph)), 0.4 * Math.sin(ph * 0.7), 0.2 + 0.9 * (0.5 + 0.5 * Math.cos(ph * 0.8))], lEl: 0.3 });
    return {
      zone: "hall",
      hall: { parts: ["bay"], arms: 0, noArms: true },
      robots: [{ p: BAY, pose, props: { dof: 0.6 } }],
      extra: t > 0.4 ? (
        <group position={[0.215, 1.48, 0]}>
          {[[Math.PI / 2, 0, 0, "#f472b6"], [0, 0, 0, "#22c55e"], [0, Math.PI / 2, 0, "#facc15"]].map(([x, y, z, c], k) => (
            <mesh key={k} rotation={[x as number, y as number, z as number]}>
              <torusGeometry args={[0.16 + k * 0.025, 0.006, 8, 48, Math.PI * 1.7]} />
              {neon(c as string, 2.2)}
            </mesh>
          ))}
        </group>
      ) : null,
      cam: camPath([{ pos: [1.6, 1.45, 1.9], look: [0.2, 1.25, 0], fov: 32 }, { pos: [1.2, 1.55, 1.3], look: [0.2, 1.35, 0], fov: 30 }], t),
      aperture: 0.0006,
    };
  },
  dof_glow: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay"], lights: 0.45, noArms: true },
    robots: [{ p: BAY, pose: mixPose(REST, wavePose(f), 0.3 * Math.sin(f * 0.03) + 0.3), props: { shell: 1 - ss(0.1, 0.4, t) * 0.75, xray: ss(0.1, 0.4, t) * 0.7, dof: ss(0.2, 0.5, t) } }],
    cam: orbit([0, 1.0, 0], 3.4 - 0.4 * t, 0.35, -0.5 + 0.8 * t, 1.0),
    aperture: 0.0003,
  }),
  ref_g1_atlas: (t, lf, f) => ({
    zone: "expo",
    expo: { bots: [{ look: "unitree", s: 0.76, label: "UNITREE G1" }, { look: "atlas", label: "ATLAS" }], focus: -1, spin: 0 },
    cam: camPath([{ pos: [0, 1.6, 4.6], look: [0, 1.0, -3.2], fov: 38 }, { pos: [0, 1.4, 3.6], look: [0, 1.0, -3.4], fov: 36 }], t),
    robots: [],
    aperture: 0.0002,
  }),
  hand_build: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay"], noArms: true, lights: 0.7 },
    extra: (
      <group position={[0, 1.15, 1.6]}>
        <mesh position={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.04, 0.06, 0.6, 16]} />
          {metal("#2a303b")}
        </mesh>
        <group rotation={[0, -0.5 + t * 0.6, 0]} scale={2.6}><group rotation={[-0.25, 0, Math.PI]} position={[0, -0.12, 0]}>
          <Hand side={1} grip={0.15 + 0.75 * (0.5 + 0.5 * Math.sin(f * 0.06))} v={LOOKS.r01} pad={0} />
        </group></group>
      </group>
    ),
    cam: camPath([{ pos: [0.5, 1.3, 2.55], look: [0, 1.02, 1.6], fov: 30 }, { pos: [0.3, 1.25, 2.3], look: [0, 1.02, 1.6], fov: 26 }], t),
    aperture: 0.0012,
  }),
  egg_test: (t, lf, f) => {
    const phase = Math.min(2, Math.floor(t * 3));
    const local = (t * 3) % 1;
    const grip = phase === 0 ? 0.35 * ss(0.3, 0.6, local) : phase === 1 ? ss(0.3, 0.55, local) : 0.62 * ss(0.3, 0.6, local);
    return {
      zone: "hall",
      hall: { parts: ["test"], eggs: phase >= 1 && local > 0.55 ? 2 : phase === 2 ? 2 : 0 },
      robots: [{ p: tp(-1.6, 0, 2.05), ry: Math.PI, pose: reachPose(0.85, grip, -0.25), props: { pads: grip } }],
      cam: camPath([{ pos: tp(-0.55, 1.25, 1.75), look: tp(-1.55, 0.95, 1.6), fov: 30 }, { pos: tp(-0.8, 1.15, 1.7), look: tp(-1.55, 0.93, 1.6), fov: 26 }], t),
      aperture: 0.001,
    };
  },
  battery_flow: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay"], lights: 0.6, noArms: true },
    robots: [{ p: BAY, pose: idlePose(f), props: { shell: 0.6, xray: 0.75, flow: ss(0.2, 0.5, t), heat: ss(0.7, 0.85, t), explode: 0.25 * (1 - ss(0.0, 0.25, t)) } }],
    cam: orbit([0, 1.25, 0], 2.2, 0.3, Math.PI * 0.85 + t * 0.6, 1.25),
    aperture: 0.0006,
  }),
  test_tether: (t, lf, f) => {
    const step = Math.floor(t * 3), ph = (t * 3) % 1;
    const pose = step === 0 ? withPose({ lHip: [0.6 * Math.sin(ph * Math.PI), 0], lKnee: 0.9 * Math.sin(ph * Math.PI) }) : step === 1 ? withPose({ lEl: 1.4 * Math.sin(ph * Math.PI), rEl: 1.4 * Math.sin(ph * Math.PI) }) : withPose({ waist: [0, 0, 0.25 * Math.sin(ph * Math.PI * 2)], lSh: [0, 0, 0.4], rSh: [0, 0, -0.4] });
    return {
      zone: "hall",
      hall: { parts: ["test", "bay"] },
      robots: [
        { p: tp(-0.6, 0, -0.4), pose, props: {} },
        { p: tp(1.4, 0, -0.4), pose, ghost: true },
      ],
      extra: <mesh position={tp(-0.6, 2.55, -0.4)}><cylinderGeometry args={[0.008, 0.008, 1.9, 6]} /><meshStandardMaterial color="#111" /></mesh>,
      cam: camPath([{ pos: tp(0.6, 1.6, 4.6), look: tp(0.4, 1.0, -0.4), fov: 36 }, { pos: tp(0.3, 1.4, 3.6), look: tp(0.4, 1.0, -0.4), fov: 34 }], t),
      aperture: 0.0003,
    };
  },
  shell_fit: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay"], noArms: true },
    robots: [{ p: BAY, pose: REST, props: { shell: ss(0.0, 0.6, t), eyes: 0 } }],
    extra: (
      <group position={[0, 0, 0.95]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[0.6, 1.0, 0.45]} />
          {metal("#cbd5e1", { m: 0.5 })}
        </mesh>
        <group position={[0, 1.0, 0]} scale={ss(0.6, 0.8, t)}><Cup p={[0, 0, 0]} c="#2563eb" s={1.4} /></group>
      </group>
    ),
    cam: camPath([{ pos: [2.8, 1.6, 3.2], look: [0, 1.1, 0.2], fov: 36 }, { pos: [1.2, 1.5, 2.4], look: [0, 1.35, 0.3], fov: 32 }], t),
    aperture: 0.0004,
  }),
  eyes_on: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay"], lights: 0.4 },
    robots: [{ p: BAY, pose: withPose({ neck: [0.12 * ss(0.4, 0.8, t), 0] }), props: { eyes: ss(0.25, 0.4, t) * (0.6 + 0.4 * (Math.sin(lf * 0.9) > -0.6 || t > 0.45 ? 1 : 0)) } }],
    cam: camPath([{ pos: [0.2, 1.72, 1.1], look: [0, 1.66, 0], fov: 30 }, { pos: [0.05, 1.68, 0.62], look: [0, 1.66, 0], fov: 26 }], t),
    aperture: 0.0012,
  }),
  // ------------------------------------------------------------------ CH 4
  pov_pixels: (t) => ({ zone: "house", house: {}, pov: true, cam: { pos: ht(0.1, 1.62, 0.8), look: ht(0, 0.75, -0.1), fov: 52 }, overlay: "pov-pixels", aperture: 0 }),
  pov_detect: (t) => ({ zone: "house", house: {}, pov: true, cam: { pos: ht(0.1 + Math.sin(t * 3) * 0.25, 1.6, 0.8), look: ht(0, 0.75, -0.1), fov: 50 }, overlay: "pov-detect", aperture: 0 }),
  depth_view: (t) => ({ zone: "house", house: {}, pov: true, cam: camPath([{ pos: ht(0.1, 1.62, 0.8), look: ht(0, 0.75, -0.1), fov: 52 }, { pos: ht(1.4, 2.4, 2.6), look: ht(0, 0.6, -0.6), fov: 48 }], ss(0.45, 1, t)), depth: t > 0.18, overlay: t > 0.18 ? "depth" : "pov", aperture: 0 }),
  lidar_scan: (t, lf, f) => ({ zone: "house", house: {}, robots: [r01AtTable(idlePose(f))], cam: orbit(ht(0, 0.5, 0.2), 4.4, 2.2, 0.6 + t * 0.8, 0.8), overlay: "lidar", aperture: 0.0002 }),
  palm_cam: (t, lf, f) => ({
    zone: "house",
    house: {},
    robots: [r01AtTable(reachPose(ss(0.0, 0.5, t), 0, -0.15), { pads: ss(0.6, 0.8, t) })],
    cam: { pos: ht(0.1, 1.62, 0.58), look: ht(0.25, 0.76, 0.0), fov: 50 },
    pov: true,
    overlay: "palm",
    aperture: 0,
  }),
  command_cup: (t, lf, f) => ({ zone: "house", house: {}, robots: [r01AtTable(withPose({ neck: [0.3, 0.25 * Math.sin(t * 3)] }))], cam: camPath([{ pos: ht(1.6, 1.55, -1.5), look: ht(0.1, 1.15, 0.5), fov: 36 }, { pos: ht(1.1, 1.5, -1.2), look: ht(0.1, 1.25, 0.6), fov: 34 }], t), overlay: "command", aperture: 0.0004 }),
  vla_core: (t, lf, f) => ({ zone: "core", core: { links: ss(0.1, 0.5, t) }, robots: [{ p: [0, 0, 2.4], ry: Math.PI, pose: idlePose(f) }], cam: camPath([{ pos: [0, 2.0, 8.5], look: [0, 2.6, -1], fov: 42 }, { pos: [0, 2.4, 6.2], look: [0, 3.0, -1.5], fov: 40 }], t), aperture: 0.0002 }),
  kitchen_auto: (t, lf, f) => {
    const k = t * 4;
    const stage = Math.floor(k), ph = k % 1;
    const pose = stage % 2 ? reachPose(Math.sin(ph * Math.PI), ss(0.3, 0.5, ph), 0.1) : walkPose(f, 0.8, 0.7);
    const x = [-2.8, -3.0, -0.3, -0.1][stage] ?? -0.1;
    return {
      zone: "house",
      house: {},
      robots: [{ p: [x + (stage % 2 ? 0 : Math.sin(ph * Math.PI) * 0.6), 0, stage < 2 ? -0.6 : -0.45], ry: stage < 2 ? -Math.PI / 2 : Math.PI, pose }],
      cam: camPath([{ pos: [2.8, 1.8, 3.6], look: [-1.8, 1.0, -1.0], fov: 40 }, { pos: [1.4, 1.6, 2.8], look: [-1.0, 1.0, -1.0], fov: 40 }], t),
      overlay: "timer",
      aperture: 0.0002,
    };
  },
  kitchen_confused: (t, lf, f) => ({
    zone: "house",
    house: { shuffle: ss(0.05, 0.5, t), dim: 1 - 0.5 * ss(0.3, 0.6, t) },
    robots: [r01AtTable(mixPose(idlePose(f), withPose({ neck: [0.35, 0.4 * Math.sin(f * 0.07)] }), 0.8), { eyes: 0.6 + 0.4 * Math.sin(f * 0.4) })],
    cam: camPath([{ pos: ht(-1.3, 1.5, -1.4), look: ht(0.1, 1.2, 0.5), fov: 34 }, { pos: ht(-0.9, 1.5, -1.1), look: ht(0.1, 1.3, 0.6), fov: 32 }], t),
    overlay: "status",
    aperture: 0.0005,
  }),
  first_step: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["test"] },
    robots: [{ p: tp(0, 0, 2.2), ry: Math.PI, pose: mixPose(REST, withPose({ waist: [0, 0, 0.12], rHip: [0.4, 0], rKnee: 0.6, lKnee: 0.1, lean: 0.05 }), ss(0.4, 0.95, t)) }],
    cam: camPath([{ pos: tp(0.2, 0.45, -1.6), look: tp(0, 0.5, 2.2), fov: 34 }, { pos: tp(0.6, 0.3, 0.6), look: tp(0, 0.25, 2.0), fov: 30 }], t),
    aperture: 0.0008,
  }),
  // ------------------------------------------------------------------ CH 5
  stumble: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["test"] },
    robots: [{ p: tp(0, 0.02 * Math.sin(t * 20), 1.4 - t * 0.6), ry: Math.PI, pose: mixPose(walkPose(f, 0.6, 0.6), stumblePose(1), ss(0.35, 0.55, t) * (1 - ss(0.8, 1, t) * 0.4)) }],
    extra: <mesh position={tp(0, 2.55, 1.2 - t * 0.6)}><cylinderGeometry args={[0.008, 0.008, 1.9, 6]} /><meshStandardMaterial color="#111" /></mesh>,
    cam: orbit(tp(0, 1.0, 1.1), 3.2, 0.2, -0.6 + t * 0.4, 0.9),
    aperture: 0.0005,
  }),
  to_sim: (t, lf, f) => (t < 0.45
    ? { zone: "hall", hall: { parts: ["test"], lights: 1 - ss(0.2, 0.45, t) }, robots: [{ p: tp(0, 0, 0.8), ry: Math.PI, pose: idlePose(f), props: { xray: ss(0.15, 0.45, t) } }], cam: orbit(tp(0, 1.0, 0.8), 3.6, 0.4, 0.3 + t * 1.5, 1.0), aperture: 0.0003 }
    : { zone: "sim", sim: { cells: 5 }, robots: [{ p: [0, 0, 1.5], ry: Math.PI, pose: idlePose(f), ghost: true }], cam: orbit([0, 1.0, 0], 4.2 + (t - 0.45) * 4, 0.6 + (t - 0.45) * 3, 0.3 + t * 1.5, 1.0), aperture: 0 }),
  sim_field: (t, lf, f) => ({ zone: "sim", sim: { cells: 9 }, cam: camPath([{ pos: [0, 2.5, 5], look: [0, 1, -4], fov: 42 }, { pos: [0, 16, 9], look: [0, 0, -14], fov: 48 }], t), aperture: 0 }),
  rl_three: (t, lf, f) => {
    const k = ss(0.05, 0.95, t);
    const bot = (x: number, skill: number): Actor => ({ p: [x, 0, 1.2 - k * skill * 3.2], ry: Math.PI, pose: skill < 0.3 ? stumblePose(0.7 + 0.3 * Math.sin(f * 0.1)) : walkPose(f, 0.4 + skill * 0.6, skill), ghost: true, fail: skill < 0.3 });
    return { zone: "sim", sim: { cells: 1 }, robots: [bot(-2.2, 0.1), bot(0, 0.45), bot(2.2, 1)], cam: camPath([{ pos: [0, 2.4, 6.5], look: [0, 1.0, -0.5], fov: 40 }, { pos: [0, 2.8, 7.5], look: [0, 0.8, -1.5], fov: 40 }], t), overlay: "scores", aperture: 0 };
  },
  domain_rand: (t, lf, f) => ({ zone: "sim", sim: { cells: 7, terrain: 1, highlight: ss(0.3, 0.9, t) }, cam: orbit([0, 0.6, -6], 9, 3.5, -0.6 + t * 0.7, 0.6), aperture: 0 }),
  sim2real: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["test"], lights: 0.8 },
    robots: [{ p: tp(-0.9, 0, 0.4), ry: Math.PI / 2, pose: idlePose(f), ghost: true }, { p: tp(0.9, 0, 0.4), ry: -Math.PI / 2, pose: t > 0.6 ? walkPose(f, 0.7, 0.8) : idlePose(f, 2), props: { eyes: 1 } }],
    extra: (
      <group>
        {Array.from({ length: 10 }, (_, k) => {
          const u = ((lf * 0.02 + k / 10) % 1);
          return (
            <mesh key={k} position={tp(-0.9 + u * 1.8, 1.4 + Math.sin(u * Math.PI) * 0.35, 0.4)}>
              <sphereGeometry args={[0.025, 8, 6]} />
              {neon("#38bdf8", 3)}
            </mesh>
          );
        })}
      </group>
    ),
    cam: camPath([{ pos: tp(0, 1.5, 3.8), look: tp(0, 1.2, 0.4), fov: 36 }, { pos: tp(0.6, 1.3, 3.0), look: tp(0.4, 1.1, 0.4), fov: 34 }], t),
    aperture: 0.0004,
  }),
  teleop_demo: (t, lf, f) => {
    const g = 0.5 + 0.5 * Math.sin(f * 0.05);
    return {
      zone: "house",
      house: {},
      robots: [r01AtTable(reachPose(g, ss(0.4, 0.6, g)))],
      extra: <Person p={ht(-1.05, 0, 0.55)} color="#2563eb" seed={3} r={Math.PI * 0.85} f={f} wave={0} s={1.65} />,
      avoid: [ht(-1.05, 0, 0.55)],
      cam: camPath([{ pos: ht(3.6, 1.8, 3.4), look: ht(0.7, 1.0, 0.5), fov: 36 }, { pos: ht(3.2, 1.7, 3.0), look: ht(0.7, 1.0, 0.6), fov: 34 }], t),
      aperture: 0.0004,
    };
  },
  door_expo: (t, lf, f) => ({ zone: "expo", expo: { map: ss(0.5, 1, t) }, robots: [{ p: [0, 0, 6 - t * 2.5], ry: Math.PI, pose: walkPose(f, 0.7, 0.8) }], cam: camPath([{ pos: [0.6, 1.6, 9.5], look: [0, 1.3, 2], fov: 38 }, { pos: [0.9, 1.9, 8.5], look: [0, 1.4, -2], fov: 40 }], t), aperture: 0.0002 }),
  // ------------------------------------------------------------------ CH 6
  expo_map: (t, lf, f) => ({ zone: "expo", expo: { map: 1 }, robots: [{ p: [0.3, 0, 3.4], ry: Math.PI, pose: idlePose(f) }], cam: camPath([{ pos: [0.9, 1.75, 4.6], look: [0, 1.4, -2], fov: 40 }, { pos: [0, 5.5, 8], look: [0, 0.5, -1], fov: 46 }], t), aperture: 0.0002 }),
  optimus_line: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay", "carline"], worker: false, screen: "OPTIMUS · FREMONT" },
    robots: Array.from({ length: 5 }, (_, k) => ({ p: [-4 + k * 2, 0.16, -8.5] as V3, pose: idlePose(f + k * 20, k), props: { shell: Math.min(1, k * 0.3), v: LOOKS.optimus } })),
    cam: camPath([{ pos: [-6, 1.6, -5.4], look: [-2, 1.1, -8.5], fov: 36 }, { pos: [2, 1.5, -5.6], look: [5, 1.1, -8.5], fov: 36 }], t),
    aperture: 0.0004,
  }),
  fig03_bmw: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["carline"], worker: false },
    robots: [{ p: [1.0 - t * 2.5, 0, -11.4], ry: -Math.PI / 2, pose: carryPose(f), props: { v: { ...LOOKS.vin, accent: "#e5e7eb", label: "" } } }],
    extra: <group position={[1.0 - t * 2.5 - 0.47, 0.98, -11.4]}><Tote c="#334155" r={0} /></group>,
    cam: camPath([{ pos: [3, 1.6, -8.2], look: [0.5, 1.1, -11.4], fov: 36 }, { pos: [-1.5, 1.4, -8.0], look: [-1.5, 1.1, -11.4], fov: 34 }], t),
    aperture: 0.0004,
  }),
  atlas_spin: (t, lf, f) => ({ zone: "expo", expo: { bots: [{ look: "atlas", label: "ATLAS" }], focus: 0, spin: Math.sin(t * Math.PI * 2) * 0.6 }, cam: camPath([{ pos: [0, 1.4, -0.6], look: [0, 1.15, -4], fov: 34 }, { pos: [0.6, 1.2, -1.4], look: [0, 1.2, -4], fov: 30 }], t), aperture: 0.0006 }),
  warehouse_digit: (t, lf, f) => ({ zone: "warehouse", cam: camPath([{ pos: [2.9, 1.7, 7.5], look: [0, 1.0, 0], fov: 40 }, { pos: [2.7, 1.5, 3.8], look: [-0.6, 1.0, -4], fov: 38 }], t), aperture: 0.0003 }),
  neo_home: (t, lf, f) => ({
    zone: "house",
    house: { night: 0 },
    robots: [{ p: [-2.6, 0, 0.2], ry: -1.2, pose: t < 0.5 ? walkPose(f, 0.5, 0.6) : idlePose(f), props: { v: { ...LOOKS.neo, label: "" } } }],
    cam: camPath([{ pos: [1.5, 1.5, 4.2], look: [-2.4, 1.0, 0], fov: 38 }, { pos: [0.2, 1.4, 3.3], look: [-2.6, 1.1, 0.1], fov: 34 }], t),
    overlay: t > 0.55 ? "teleop" : undefined,
    aperture: 0.0004,
  }),
  china_line: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["bay", "workshop"], arms: 1, screen: "SUPPLY CHAIN · ACTUATORS" },
    robots: Array.from({ length: 6 }, (_, k) => ({ p: [-5 + k * 2, 0.16, -6.5] as V3, s: 0.76, pose: walkPose(f + k * 13, 0.6, 0.35), props: { v: LOOKS.unitree } })),
    cam: camPath([{ pos: [-7, 1.3, -3.2], look: [-2, 0.8, -6.5], fov: 38 }, { pos: [4, 1.3, -3.4], look: [5, 0.8, -6.5], fov: 38 }], t),
    aperture: 0.0003,
  }),
  vn_timeline: (t, lf, f) => ({ zone: "globe", globe: { pins: ["vn"], rot: 2.75 + t * 0.15, tiltX: -0.15 }, cam: { pos: [-0.8, 1.2, 6.8 - t * 0.6], look: [-0.8, 1.0, 0], fov: 34 }, overlay: "vn-timeline", aperture: 0 }),
  ifr_stat: (t, lf, f) => ({ zone: "globe", globe: { pins: ["us", "cn", "de", "vn"], arcs: [["us", "cn"], ["cn", "vn"], ["de", "us"]], arcT: ss(0.05, 0.6, t), rot: 1.2 + t * 1.6 }, cam: { pos: [0, 0.4, 10.5], look: [0, 0, 0], fov: 36 }, aperture: 0 }),
  tshirt_intro: (t, lf, f) => ({ zone: "house", house: { shirt: 0, night: 0.0 }, robots: [r01AtTable(withPose({ neck: [0.45, 0] }))], cam: camPath([{ pos: ht(0.9, 1.75, -1.9), look: ht(0.1, 0.95, 0.3), fov: 36 }, { pos: ht(0.3, 1.65, -1.6), look: ht(0.1, 1.0, 0.4), fov: 34 }], t), aperture: 0.0008 }),
  // ------------------------------------------------------------------ CH 7
  split_compute: (t, lf, f) => ({ zone: "house", house: { shirt: 0.05 }, robots: [r01AtTable(withPose({ neck: [0.45, 0.2 * Math.sin(f * 0.05)], rSh: [-0.4, 0, -0.1] }))], cam: { pos: ht(1.6, 1.35, 1.5), look: ht(0.2, 0.9, 0.2), fov: 36 }, overlay: "compute", aperture: 0.0005 }),
  moravec: (t, lf, f) => ({ zone: "core", core: { links: 0.2 }, cam: { pos: [0, 2.6, 7.5 - t], look: [0, 2.8, -1], fov: 42 }, overlay: "moravec", aperture: 0 }),
  cloth: (t, lf, f) => ({ zone: "house", house: { shirt: ss(0.1, 0.6, t) * 0.6 }, robots: [r01AtTable(reachPose(0.75, 0.8, -0.3))], cam: camPath([{ pos: ht(0.8, 1.2, 0.6), look: ht(0.15, 0.68, 0.05), fov: 32 }, { pos: ht(0.55, 1.05, 0.4), look: ht(0.15, 0.68, 0.05), fov: 28 }], t), aperture: 0.001 }),
  speedfolding: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["workshop"], lights: 0.9 },
    extra: (
      <group position={[-12, 0, -2.4]}>
        <group position={[0, 0.79, 0]} scale={0.42}>
          <RobotArm base={[-1.9, 0, -0.7]} target={[-0.6 + 0.35 * Math.sin(f * 0.06), 0.5 + 0.25 * Math.sin(f * 0.05), 0.3]} f={f} color="#e2e8f0" laser={0} />
          <RobotArm base={[1.9, 0, -0.7]} target={[0.6 - 0.35 * Math.sin(f * 0.06), 0.5 + 0.25 * Math.cos(f * 0.05), 0.3]} f={f + 30} color="#e2e8f0" laser={0} />
        </group>
        <Cloth p={[0, 0.83, 0.15]} f={f} lift={0.3 * (0.5 + 0.5 * Math.sin(f * 0.06))} fold={ss(0.3, 0.8, t)} s={0.7} />
      </group>
    ),
    cam: camPath([{ pos: [-12, 1.9, -0.2], look: [-12, 0.95, -2.2], fov: 36 }, { pos: [-11.6, 1.7, -0.6], look: [-12, 0.95, -2.2], fov: 34 }], t),
    aperture: 0.0005,
  }),
  factory_vs_home: (t, lf, f) => (t < 0.5
    ? { zone: "hall", hall: { parts: ["carline"], worker: true }, cam: camPath([{ pos: [-6, 2.0, -10.5], look: [0, 1.2, -16], fov: 38 }, { pos: [-2, 2.0, -10.5], look: [4, 1.2, -16], fov: 38 }], t * 2), aperture: 0.0003 }
    : { zone: "house", house: { shuffle: 1 }, robots: [r01AtTable(idlePose(f))], cam: orbit(ht(0, 0.8, -0.2), 3.6, 1.2, 0.6 + (t - 0.5) * 1.2, 0.8), aperture: 0.0003 }),
  battery_drain: (t, lf, f) => ({ zone: "warehouse", warehouse: { digits: false }, robots: [{ p: [0, 0, 4 - ss(0, 0.6, t) * 6], ry: Math.PI, pose: carryPose(f), props: { eyes: 1 - ss(0.55, 0.8, t) * 0.7 } }], extra: <group position={[0, 0.98, 4 - ss(0, 0.6, t) * 6 - 0.47]}><Tote c="#f97316" r={Math.PI / 2} /></group>, cam: camPath([{ pos: [2.9, 1.7, 7], look: [0, 1.1, 2], fov: 38 }, { pos: [2.8, 1.5, 1.8], look: [0, 1.0, -2], fov: 36 }], t), overlay: "battery", aperture: 0.0003 }),
  safety_zone: (t, lf, f) => {
    const slow = 1 - ss(0.3, 0.6, t);
    return {
      zone: "hall",
      hall: { parts: ["bay", "workshop"] },
      robots: [{ p: [-4 + slow * 0.6 * t, 0, 2.2], ry: Math.PI / 2, pose: slow > 0.05 ? walkPose(f, 0.8 * slow + 0.05, slow) : idlePose(f) }],
      extra: (
        <group>
          <Person p={[2.5 - ss(0.05, 0.45, t) * 3.6, 0, 2.6]} color="#f59e0b" seed={2} r={-Math.PI / 2} f={f} s={1.7} />
          <mesh position={[-4 + 0.6 * t, 0.02, 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.3, 1.6, 64]} />
            <meshBasicMaterial color={t > 0.3 ? "#ef4444" : "#22c55e"} transparent opacity={0.45} toneMapped={false} />
          </mesh>
          <mesh position={[-4 + 0.6 * t, 1.0, 2.2]}>
            <cylinderGeometry args={[1.45, 1.45, 2.0, 48, 1, true]} />
            <meshBasicMaterial color={t > 0.3 ? "#ef4444" : "#22c55e"} transparent opacity={0.07} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ),
      avoid: [[2.5 - ss(0.05, 0.45, t) * 3.6, 0, 2.6]],
      cam: camPath([{ pos: [-1, 2.4, 7.5], look: [-2, 1.0, 2.2], fov: 38 }, { pos: [-1.5, 2.0, 6.2], look: [-2.4, 1.0, 2.2], fov: 36 }], t),
      overlay: t > 0.3 ? "status" : undefined,
      aperture: 0.0003,
    };
  },
  price: (t, lf, f) => ({ zone: "expo", expo: { bots: [{ look: "unitree", s: 0.76, label: "UNITREE G1" }], focus: 0, spin: t * 1.2 }, cam: camPath([{ pos: [0, 1.2, -0.2], look: [0, 0.9, -4], fov: 34 }, { pos: [0.5, 1.0, -1.1], look: [0, 0.95, -4], fov: 30 }], t), aperture: 0.0006 }),
  shirt_folded: (t, lf, f) => ({ zone: "house", house: { shirt: 0, shirtFold: 1, night: ss(0.3, 0.8, t) }, robots: [r01AtTable(idlePose(f))], cam: camPath([{ pos: ht(0.6, 1.2, 0.9), look: ht(0.1, 0.7, 0.05), fov: 32 }, { pos: [2.6, 1.9, 3.3], look: [-0.4, 1.3, -2.6], fov: 42 }], ss(0.15, 1, t)), aperture: 0.0004 }),
  // ------------------------------------------------------------------ CH 8
  city_future: (t, lf, f) => ({ zone: "city", city: { door: 1, night: 0 }, robots: [{ p: [3 - t * 3, 0, 7.2], ry: -Math.PI / 2, pose: walkPose(f, 0.7, 0.8), s: 1 }, { p: [-6 + t * 2, 0, 6.4], ry: Math.PI / 2, pose: walkPose(f, 0.7, 0.8), props: { v: LOOKS.digit } }], cam: camPath([{ pos: [-6, 14, -6], look: [0, 3, 28], fov: 44 }, { pos: [2, 5, 2], look: [0, 2, 20], fov: 42 }], t), aperture: 0 }),
  worker_teach: (t, lf, f) => ({
    zone: "hall",
    hall: { parts: ["carline", "bay"], worker: false },
    robots: [{ p: [2.0, 0, -12.8], ry: Math.PI, pose: reachPose(0.5 + 0.4 * Math.sin(f * 0.04), 0.6) }],
    extra: <Person p={[3.0, 0, -12.6]} color="#f59e0b" seed={8} r={-Math.PI / 2 - 0.4} f={f} wave={1} s={1.7} />,
    avoid: [[3.0, 0, -12.6]],
    cam: camPath([{ pos: [5.6, 1.8, -8.6], look: [2.4, 1.2, -12.8], fov: 38 }, { pos: [5.0, 1.7, -9.2], look: [2.4, 1.2, -12.8], fov: 36 }], t),
    aperture: 0.0004,
  }),
  elder_stat: (t, lf, f) => ({
    zone: "house",
    house: { dim: 0.7 },
    extra: (
      <group position={[0.2, 0, 1.4]}>
        {Array.from({ length: 6 }, (_, k) => (
          <Person key={k} p={[(k - 2.5) * 0.65, 0, 0]} color={k === 3 ? "#f59e0b" : "#64748b"} seed={k === 3 ? 6 : k} f={f} s={k === 3 ? 1.75 : 1.6} />
        ))}
      </group>
    ),
    cam: { pos: [0.2, 1.5, 5.4 - t * 0.5], look: [0.2, 1.1, 1.4], fov: 36 },
    aperture: 0.0002,
  }),
  elder_help: (t, lf, f) => ({ zone: "house", house: { elder: true, night: 0.3 }, robots: [{ p: [3.2, 0, 2.0], ry: Math.PI * 0.85, pose: reachPose(0.4 + 0.3 * ss(0.2, 0.6, t), 0.7, -0.2) }], extra: <Cup p={[3.65, 0.43, 1.3]} c="#e0f2fe" />, cam: camPath([{ pos: [5.2, 1.4, 4.4], look: [3.6, 0.8, 1.3], fov: 36 }, { pos: [4.7, 1.3, 3.7], look: [3.6, 0.8, 1.3], fov: 34 }], t), aperture: 0.0006 }),
  privacy: (t, lf, f) => ({ zone: "hall", hall: { parts: ["bay"], lights: 0.5 }, robots: [{ p: BAY, pose: idlePose(f) }], cam: camPath([{ pos: [0.3, 1.8, 1.6], look: [0, 1.75, 0], fov: 32 }, { pos: [0.05, 1.78, 0.5], look: [0, 1.75, 0], fov: 24 }], t), overlay: "privacy", aperture: 0.001 }),
  montage: (t, lf, f) => {
    const k = Math.min(3, Math.floor(t * 4));
    if (k === 0) return { zone: "hall", hall: { parts: ["carline"], worker: false }, cam: { pos: [-6, 2.4, -8.8], look: [-6, 1.4, -16], fov: 34 }, aperture: 0.0004 };
    if (k === 1) return { zone: "core", core: { links: 1 }, cam: { pos: [0, 3, 5.5], look: [0, 3, -2], fov: 36 }, aperture: 0 };
    if (k === 2) return { zone: "sim", sim: { cells: 5 }, cam: { pos: [0, 3, 6], look: [0, 1, -2], fov: 40 }, aperture: 0 };
    return { zone: "hall", hall: { parts: ["bay"], noArms: true }, robots: [{ p: BAY, pose: REST, props: { shell: 0 } }], cam: orbit([0, 1, 0], 3.2, 0.5, 0.9 + (t - 0.75) * 1.2, 1), aperture: 0.0003 };
  },
  recap: (t, lf, f) => {
    const k = Math.min(4, Math.floor(t * 5));
    if (k === 0) return { zone: "hall", hall: { parts: ["bay"], noArms: true }, robots: [{ p: BAY, pose: REST, props: { shell: 0, parts: { arms: false, head: false } } }], cam: orbit([0, 1, 0], 3.4, 0.7, 0.9, 1), aperture: 0.0003 };
    if (k === 1) return { zone: "hall", hall: { parts: ["bay"] }, robots: [{ p: BAY, pose: withPose({ rSh: [-1.2, 0, -0.1], rEl: 0.5, rGrip: 0.5 + 0.5 * Math.sin(f * 0.1) }) }], cam: { pos: [0.85, 1.35, 1.3], look: [0.3, 1.22, 0.6], fov: 26 }, aperture: 0.001 };
    if (k === 2) return { zone: "hall", hall: { parts: ["bay"], lights: 0.4 }, robots: [{ p: BAY, pose: REST }], cam: { pos: [0.05, 1.68, 0.62], look: [0, 1.66, 0], fov: 26 }, aperture: 0.001 };
    if (k === 3) return { zone: "sim", sim: { cells: 7 }, cam: { pos: [0, 9, 8], look: [0, 0, -8], fov: 46 }, aperture: 0 };
    return { zone: "house", house: { shirt: 0, shirtFold: 1 }, robots: [r01AtTable(idlePose(f))], cam: { pos: ht(0.6, 1.2, 0.9), look: ht(0.1, 0.7, 0.05), fov: 32 }, aperture: 0.0005 };
  },
  door_open: (t, lf, f) => {
    const walkT = ss(0.25, 1, t);
    return {
      zone: "city",
      city: { door: ss(0.0, 0.3, t), night: 0 },
      robots: [{ p: [0, 0, -3.2 + walkT * 9], pose: walkT > 0 && walkT < 1 ? walkPose(f, 0.75, 0.9) : idlePose(f) }],
      cam: camPath([{ pos: [0.4, 1.4, -7.5], look: [0, 1.5, 4], fov: 40 }, { pos: [0.6, 2.0, -6], look: [0, 1.5, 8], fov: 42 }, { pos: [0, 12, -10], look: [0, 2, 22], fov: 48 }], t),
      aperture: 0.0002,
    };
  },
  outro: (t, lf, f) => ({ zone: "city", city: { door: 1, night: ss(0.2, 0.9, t) * 0.8 }, robots: [{ p: [0, 0, 6 + t * 10], pose: walkPose(f, 0.75, 0.9) }], cam: { pos: [0, 11 + t * 3, -9 - t * 2], look: [0, 2, 24], fov: 48 }, overlay: "outro", aperture: 0 }),
};

export { R01, GhostBot, Car, Cup, Tray, WheelBot };

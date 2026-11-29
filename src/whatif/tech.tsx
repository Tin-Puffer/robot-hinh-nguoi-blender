/**
 * Low-poly "tech world" v2: a path of hexagonal neon platforms, one per topic,
 * each carrying its own animated props. Rendered with ACES tone mapping, soft
 * shadows, environment reflections and bloom, inside a night city with a star
 * sky. The camera flies between stations so consecutive `tech` segments feel
 * like one continuous shot.
 *
 * Station props live in techProps*.tsx and are looked up by `kind`.
 */
import React, { useContext, useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Sfx } from "./Sfx";
import { C, TimelineCtx, clamp, pop, wordFrame, type SceneProps } from "./helpers";
import { Glow, PostFX, Person, Tube, canvasTex, gridTex, mat, neon, windowsTex, type PropArgs, type V3 } from "./techKit";
import { JOB_PROPS } from "./techPropsJobs";
import { AI_PROPS } from "./techPropsAI";
import { CHIP_PROPS } from "./techPropsChip";
import { CABLE_PROPS } from "./techPropsCable";
import { HACK_PROPS, HackerCore } from "./techPropsHack";
import { WEB_PROPS } from "./techPropsWeb";
import { BATTERY_PROPS } from "./techPropsBattery";
import { STARLINK_PROPS } from "./techPropsStarlink";
import { PRIVACY_PROPS } from "./techPropsPrivacy";
import { DEEPFAKE_PROPS } from "./techPropsDeepfake";
import { IMAGE_PROPS } from "./techPropsImage";
import { EV_PROPS } from "./techPropsEV";
import { PASSKEY_PROPS } from "./techPropsPasskey";
import { QUANTUM_PROPS } from "./techPropsQuantum";

type Station = { kind: string; name: string; color: string };

const PROPS: Record<string, React.FC<PropArgs>> = { ...JOB_PROPS, ...AI_PROPS, ...CHIP_PROPS, ...CABLE_PROPS, ...HACK_PROPS, ...WEB_PROPS, ...BATTERY_PROPS, ...STARLINK_PROPS, ...PRIVACY_PROPS, ...DEEPFAKE_PROPS, ...IMAGE_PROPS, ...EV_PROPS, ...PASSKEY_PROPS, ...QUANTUM_PROPS };

const BG = "#070b16";
export const stationPos = (i: number): V3 => [i % 2 === 0 ? -2.3 : 2.3, 0, -i * 6];

// Camera framings ------------------------------------------------------------
const camFor = (i: number, view: string, count: number): { pos: V3; look: V3 } => {
  if (i < 0) {
    const mid = -((count - 1) * 6) / 2;
    return view === "b"
      ? { pos: [-5.5, 6.5, 8.5], look: [0, -1.5, mid - 6] }
      : { pos: [5, 8.5, 10], look: [0, -2, mid - 4] };
  }
  const p = stationPos(i);
  if (view === "c") return { pos: [p[0] + (i % 2 ? -1.5 : 1.5), p[1] + 2.5, p[2] + 4.3], look: [p[0], p[1] + 1.15, p[2]] };
  return view === "b"
    ? { pos: [p[0] - 3.4, p[1] + 2.5, p[2] + 4.6], look: [p[0], p[1] + 1.1, p[2]] }
    : { pos: [p[0] + 3.3, p[1] + 3.0, p[2] + 5.2], look: [p[0], p[1] + 1.0, p[2]] };
};

const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const CameraSync: React.FC<{ pos: V3; look: V3 }> = ({ pos, look }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...pos);
  camera.lookAt(...look);
  camera.updateMatrixWorld();
  return null;
};

const numberTex = (n: number, color: string) =>
  canvasTex(`num2-${n}-${color}`, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = "900 380px 'Be Vietnam Pro', Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = color;
    g.shadowBlur = 50;
    g.fillStyle = color;
    g.fillText(String(n), w / 2, h / 2 + 20);
    g.shadowBlur = 0;
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.font = "900 372px 'Be Vietnam Pro', Arial, sans-serif";
    g.globalCompositeOperation = "source-atop";
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(255,255,255,0.75)");
    grad.addColorStop(0.5, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });

// Environment ---------------------------------------------------------------------
const SkyDome: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(120, 32, 16);
    const cols: number[] = [];
    const top = new THREE.Color("#02040c");
    const mid = new THREE.Color("#0b1634");
    const hor = new THREE.Color("#2a1650");
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k) / 120;
      const c = y > 0.12 ? mid.clone().lerp(top, Math.min(1, (y - 0.12) / 0.6)) : hor.clone().lerp(mid, Math.max(0, Math.min(1, (y + 0.05) / 0.17)));
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    return g;
  }, []);
  const stars = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pts: number[] = [];
    for (let k = 0; k < 900; k++) {
      const th = random(`st${k}`) * Math.PI * 2;
      const ph = 0.08 + random(`sp${k}`) * 1.3;
      const r = 110;
      pts.push(Math.cos(th) * Math.cos(ph) * r, Math.sin(ph) * r, Math.sin(th) * Math.cos(ph) * r);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geo}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} />
      </mesh>
      <points geometry={stars}>
        <pointsMaterial color="#cfe8ff" size={0.35} sizeAttenuation fog={false} transparent opacity={0.9} />
      </points>
    </group>
  );
};

const City: React.FC<{ length: number; f: number }> = ({ length, f }) => {
  const blds = useMemo(() => {
    const base = windowsTex();
    const out: { p: V3; s: V3; tex: THREE.Texture; ant: boolean; roof: string }[] = [];
    const roofs = ["#38e8ff", "#a78bfa", "#f472b6", "#60a5fa"];
    for (let k = 0; k < 70; k++) {
      const side = k % 2 === 0 ? -1 : 1;
      const x = side * (11 + random(`bx${k}`) * 22);
      const z = 14 - random(`bz${k}`) * (length + 50);
      const w = 1.6 + random(`bw${k}`) * 2.6;
      const d = 1.6 + random(`bd${k}`) * 2.6;
      const h = 2.5 + Math.pow(random(`bh${k}`), 1.6) * 16;
      const tex = base.clone();
      tex.needsUpdate = true;
      tex.repeat.set(w / 3, h / 6);
      tex.offset.set(random(`bo${k}`), random(`bp${k}`));
      out.push({ p: [x, h / 2, z], s: [w, h, d], tex, ant: h > 11, roof: roofs[k % roofs.length] });
    }
    return out;
  }, [length]);
  return (
    <group>
      {blds.map((b, k) => (
        <group key={k} position={b.p}>
          <mesh>
            <boxGeometry args={b.s} />
            <meshStandardMaterial color="#0b1222" roughness={0.6} metalness={0.4} emissive="#ffffff" emissiveMap={b.tex} emissiveIntensity={0.9} map={b.tex} />
          </mesh>
          {/* glowing roof trim */}
          <mesh position={[0, b.s[1] / 2 + 0.03, 0]}>
            <boxGeometry args={[b.s[0] + 0.06, 0.06, b.s[2] + 0.06]} />
            {neon(b.roof, 1.6)}
          </mesh>
          {b.ant && (
            <group position={[0, b.s[1] / 2, 0]}>
              <mesh position={[0, 0.9, 0]}>
                <cylinderGeometry args={[0.03, 0.05, 1.8, 6]} />
                {mat("#334155")}
              </mesh>
              <mesh position={[0, 1.85, 0]}>
                <sphereGeometry args={[0.09, 10, 10]} />
                {neon("#ff3b5c", Math.floor(f / 20 + k) % 2 ? 4 : 0.4)}
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
};

/** Slowly rotating holographic rings floating above the path. */
const HoloRings: React.FC<{ length: number; f: number }> = ({ length, f }) => (
  <group>
    {Array.from({ length: Math.max(2, Math.ceil(length / 14)) }, (_, k) => (
      <group key={k} position={[k % 2 ? 7 : -7, 7 + (k % 3), -k * 14 - 4]} rotation={[0.9 + k * 0.2, f * 0.004 * (k % 2 ? 1 : -1), 0.3]}>
        <mesh>
          <torusGeometry args={[2.4 + (k % 2) * 0.8, 0.025, 8, 96]} />
          {neon(k % 2 ? "#a78bfa" : "#38e8ff", 2.5)}
        </mesh>
        <mesh rotation={[0, 0, f * 0.01]}>
          <torusGeometry args={[1.8 + (k % 2) * 0.8, 0.012, 6, 96, Math.PI * 1.3]} />
          {neon("#ffffff", 1.6)}
        </mesh>
      </group>
    ))}
  </group>
);

/** Floating AI core that hovers over a station while it "takes over". */
const AICore: React.FC<{ f: number; color: string; s: number }> = ({ f, color, s }) => (
  <group position={[0, 2.85 + Math.sin(f * 0.06) * 0.1, 0]} scale={s}>
    <mesh rotation={[f * 0.02, f * 0.03, 0]}>
      <icosahedronGeometry args={[0.4, 0]} />
      <meshBasicMaterial color={color} wireframe toneMapped={false} />
    </mesh>
    <mesh rotation={[0, -f * 0.02, f * 0.015]}>
      <octahedronGeometry args={[0.25, 0]} />
      <meshStandardMaterial color="#0b1020" metalness={0.9} roughness={0.15} />
    </mesh>
    <mesh>
      <sphereGeometry args={[0.14, 20, 20]} />
      {neon("#ffffff", 4)}
    </mesh>
    {[0, 1, 2].map((k) => (
      <mesh key={k} rotation={[Math.PI / 2 + k * 0.6, f * 0.03 + k, 0]}>
        <torusGeometry args={[0.55 + k * 0.08, 0.008, 6, 64]} />
        {neon(color, 3)}
      </mesh>
    ))}
    <Glow c={color} s={2.4} o={0.55} />
    <mesh position={[0, -1.1, 0]}>
      <coneGeometry args={[0.9, 2.0, 32, 1, true]} />
      <meshBasicMaterial color={color} transparent opacity={0.07 + 0.04 * Math.sin(f * 0.2)} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  </group>
);

/** Rising sparkles + ring used for neutral "info" focus. */
const FocusFX: React.FC<{ f: number; color: string; s: number }> = ({ f, color, s }) => (
  <group scale={s}>
    <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, f * 0.01]}>
      <ringGeometry args={[1.55, 1.62, 6, 1]} />
      <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.9} />
    </mesh>
    {Array.from({ length: 14 }, (_, k) => {
      const t = (f * 0.01 + k / 14) % 1;
      const a = k * 2.4;
      return (
        <mesh key={k} position={[Math.cos(a) * 1.5, t * 2.6, Math.sin(a) * 1.5]}>
          <octahedronGeometry args={[0.035 * (1 - t) + 0.01, 0]} />
          {neon(color, 3)}
        </mesh>
      );
    })}
  </group>
);

const Platform: React.FC<{ i: number; st: Station; f: number; lf: number; active: boolean; phase: string; phaseP: number; numbered: boolean; core?: string }> = ({ i, st, f, lf, active, phase, phaseP, numbered, core }) => {
  const pos = stationPos(i);
  const num = numberTex(i + 1, st.color);
  const glow = active ? 1 : 0.35;
  const Props = PROPS[st.kind];
  const hexVerts = Array.from({ length: 6 }, (_, k) => {
    const a = (k / 6) * Math.PI * 2;
    return [Math.sin(a) * 2.02, Math.cos(a) * 2.02] as const;
  });
  return (
    <group position={pos}>
      {/* under-glow pool */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7, 7]} />
        <meshBasicMaterial map={canvasTex("pool", (g, w, h) => {
          const r = g.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w / 2);
          r.addColorStop(0, "rgba(255,255,255,0.9)");
          r.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = r;
          g.fillRect(0, 0, w, h);
        }, 256, 256)} color={st.color} transparent opacity={0.1 + glow * 0.14} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* base: two tiers of dark brushed metal */}
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[2.12, 2.25, 0.2, 6]} />
        <meshStandardMaterial color="#0c1322" metalness={0.75} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[1.98, 2.08, 0.12, 6]} />
        <meshStandardMaterial color="#121c33" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* glossy top with inner hex pattern */}
      <mesh position={[0, 0.315, 0]}>
        <cylinderGeometry args={[1.9, 1.9, 0.02, 6]} />
        <meshStandardMaterial color="#17223d" metalness={0.35} roughness={0.22} />
      </mesh>
      <group rotation={[0, Math.PI / 6, 0]}>
        {/* neon rim (hexagonal torus) */}
        <mesh position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.0, 0.028, 6, 6]} />
          {neon(st.color, active ? 2.4 : 1.1)}
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.24, 0.02, 6, 6]} />
          {neon(st.color, active ? 1.4 : 0.6)}
        </mesh>
        <mesh position={[0, 0.322, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.3, 0.008, 4, 6]} />
          {neon(st.color, 0.8)}
        </mesh>
      </group>
      {/* corner pylons */}
      {hexVerts.map(([x, z], k) =>
        k === 0 ? null : (
          <group key={k} position={[x, 0.32, z]}>
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.035, 0.05, 0.24, 6]} />
              <meshStandardMaterial color="#1f2a44" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.27, 0]}>
              <sphereGeometry args={[0.04, 10, 10]} />
              {neon(st.color, active ? 4 : 1.4)}
            </mesh>
          </group>
        ),
      )}
      {/* holographic rank number standing at the front edge */}
      {numbered && (
        <group position={[0, 0.9, 1.78]}>
          <mesh>
            <planeGeometry args={[0.95, 0.95]} />
            <meshBasicMaterial map={num} transparent toneMapped={false} opacity={0.45 + glow * 0.55} depthWrite={false} />
          </mesh>
          <mesh position={[0, -0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.18, 0.24, 6]} />
            <meshBasicMaterial color={st.color} toneMapped={false} transparent opacity={0.4 + glow * 0.6} />
          </mesh>
        </group>
      )}
      {active && <pointLight position={[0, 2.6, 1.2]} color={st.color} intensity={3} distance={6} decay={1.8} />}
      <group position={[0, 0.33, 0]}>
        {Props && <Props f={lf + i * 37} color={st.color} p={active ? phaseP : 0} />}
        {active && phase === "risk" && (core === "hacker" ? <HackerCore f={f} s={phaseP} /> : core === "warn" ? <HackerCore f={f} s={phaseP} glyph="⚠" c="#f97316" /> : core === "eye" ? <HackerCore f={f} s={phaseP} glyph="👁" c="#a78bfa" /> : <AICore f={f} color={st.color} s={phaseP} />)}
        {active && phase === "info" && <FocusFX f={f} color={st.color} s={phaseP} />}
        {active && phase === "survive" && (
          <group scale={phaseP}>
            <Person p={[0, 0, 1.15]} color={st.color} s={1.15} seed={i} wave={1} f={f} />
            <mesh position={[0, 0.02, 1.15]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.32, 0.42, 48]} />
              <meshBasicMaterial color="#facc15" toneMapped={false} />
            </mesh>
            {/* shield */}
            <group position={[0, 1.55 + Math.sin(f * 0.1) * 0.05, 1.15]} rotation={[0, Math.sin(f * 0.05) * 0.4, 0]}>
              <mesh>
                <cylinderGeometry args={[0.16, 0.16, 0.04, 6]} />
                {neon("#facc15", 2.2)}
              </mesh>
              <Glow c="#facc15" s={0.9} o={0.5} />
            </group>
          </group>
        )}
      </group>
    </group>
  );
};

export const World: React.FC<{ stations: Station[]; active: number; f: number; lf?: number; phase: string; phaseP: number; numbered?: boolean; fx?: boolean; core?: string }> = ({ stations, active, f, lf, phase, phaseP, numbered = true, fx = true, core }) => {
  const length = Math.max(1, stations.length) * 6;
  const focus = active >= 0 ? stationPos(active) : ([0, 0, -((stations.length - 1) * 6) / 2] as V3);
  const floor = useMemo(() => gridTex(), []);
  const light = useMemo(() => new THREE.DirectionalLight("#dbeafe", 1.7), []);
  light.position.set(focus[0] + 4, 9, focus[2] + 6);
  light.target.position.set(focus[0], 0, focus[2]);
  light.target.updateMatrixWorld();
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  const sc = light.shadow.camera as THREE.OrthographicCamera;
  const ext = active >= 0 ? 4 : length / 2 + 4;
  sc.left = -ext;
  sc.right = ext;
  sc.top = ext;
  sc.bottom = -ext;
  sc.near = 1;
  sc.far = 40;
  sc.updateProjectionMatrix();
  light.shadow.bias = -0.0004;
  light.shadow.radius = 4;
  return (
    <>
      {fx && <PostFX />}
      <fog attach="fog" args={["#05070f", 22, 95]} />
      <SkyDome />
      <ambientLight intensity={0.25} />
      <hemisphereLight args={["#7dd3fc", "#120a24", 0.4]} />
      <primitive object={light} />
      <primitive object={light.target} />
      <directionalLight position={[-8, 6, -12]} intensity={0.5} color="#c084fc" />
      <directionalLight position={[8, 4, -10]} intensity={0.6} color="#22d3ee" />
      {/* glossy grid floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, -length / 2]}>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial map={floor} color="#ffffff" metalness={0.2} roughness={0.75} emissive="#38e8ff" emissiveMap={floor} emissiveIntensity={0.45} />
      </mesh>
      <City length={length} f={f} />
      <HoloRings length={length} f={f} />
      {/* connecting light path with data packets */}
      {stations.slice(0, -1).map((_, i) => {
        const a = stationPos(i);
        const b = stationPos(i + 1);
        const dx = b[0] - a[0];
        const dz = b[2] - a[2];
        const L = Math.hypot(dx, dz);
        const ux = dx / L;
        const uz = dz / L;
        const pa: V3 = [a[0] + ux * 2.2, 0.06, a[2] + uz * 2.2];
        const pb: V3 = [b[0] - ux * 2.2, 0.06, b[2] - uz * 2.2];
        return (
          <group key={i}>
            <Tube pts={[pa, [(pa[0] + pb[0]) / 2, 0.06, (pa[2] + pb[2]) / 2], pb]} c="#38e8ff" r={0.025} ei={1.6} seg={8} />
            {Array.from({ length: 3 }, (_, k) => {
              const t = (f * 0.012 + k / 3) % 1;
              return (
                <mesh key={k} position={[pa[0] + (pb[0] - pa[0]) * t, 0.08, pa[2] + (pb[2] - pa[2]) * t]}>
                  <sphereGeometry args={[0.06, 10, 10]} />
                  {neon("#ffffff", 4)}
                </mesh>
              );
            })}
          </group>
        );
      })}
      {stations.map((st, i) => (
        <Platform key={i} i={i} st={st} f={f} lf={lf ?? f} active={i === active} phase={phase} phaseP={phaseP} numbered={numbered} core={core} />
      ))}
      {/* data particles drifting upward */}
      {Array.from({ length: 70 }, (_, i) => {
        const y = ((f * 0.01 + random(`dpy${i}`) * 8) % 8) - 0.5;
        return (
          <mesh key={`p${i}`} position={[(random(`dpx${i}`) - 0.5) * 16, y, -random(`dpz${i}`) * (length + 8) + 4]} rotation={[f * 0.02 + i, f * 0.03, 0]}>
            <boxGeometry args={[0.045, 0.045, 0.045]} />
            {neon(i % 3 ? "#38e8ff" : "#a78bfa", 2.5)}
          </mesh>
        );
      })}
    </>
  );
};

// HUD helpers ------------------------------------------------------------------------
const glass = (border: string): React.CSSProperties => ({
  background: "linear-gradient(160deg, rgba(20,30,60,0.78), rgba(7,11,22,0.82))",
  border: `2px solid ${border}`,
  boxShadow: `0 0 50px ${border}44, inset 0 1px 0 rgba(255,255,255,0.15), 0 20px 60px rgba(0,0,0,0.5)`,
  backdropFilter: "blur(14px)",
});

const DEFAULT_BADGES: Record<string, string> = {
  risk: "⚠️ AI ĐANG THAY THẾ",
  survive: "🛡️ CÁCH KHÔNG BỊ THAY THẾ",
};
const BADGE_COLORS: Record<string, string> = { risk: "#fca5a5", survive: "#facc15" };

// Scene ---------------------------------------------------------------------------
export const TechScene: React.FC<SceneProps> = ({ seg }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const tl = useContext(TimelineCtx);
  const world: any = tl?.world ?? {};
  const stations: Station[] = world.stations ?? [];
  const accent = tl?.theme?.accent ?? C.cyan;
  const t = seg.tech ?? {};
  const i: number = t.station ?? -1;
  const from: number = t.from ?? i;
  const view = t.view ?? "a";
  const fromView = t.fromView ?? (from === i ? (view === "a" ? "b" : "a") : from < 0 ? "a" : "b");
  const gf = Math.round((seg.start ?? 0) * fps) + frame; // global frame keeps ambient motion continuous

  // fly from the previous framing, then drift slowly (with a slight dolly-in)
  const target = camFor(i, view, stations.length);
  const start = camFor(from, fromView, stations.length);
  const fly = from === i && view === fromView ? 1 : interpolate(frame, [0, 36], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const drift = Math.sin(gf * 0.012) * 0.35;
  const pos = lerp3(start.pos, target.pos, fly);
  // arc the camera upward mid-flight for a more cinematic move
  pos[1] += Math.sin(fly * Math.PI) * (from !== i ? 1.2 : 0.3);
  pos[0] += drift * fly;
  const dolly = interpolate(frame, [36, 400], [0, 0.6], clamp) * (i >= 0 ? 1 : 0);
  const look = lerp3(start.look, target.look, fly);
  const dir: V3 = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]];
  const dl = Math.hypot(...dir);
  pos[0] += (dir[0] / dl) * dolly;
  pos[1] += (dir[1] / dl) * dolly;
  pos[2] += (dir[2] / dl) * dolly;

  const phase = t.phase ?? "";
  const phaseP = pop(frame, 26, fps, 13);
  const st = i >= 0 ? stations[i] : null;
  const badges = { ...DEFAULT_BADGES, ...(world.badges ?? {}) };
  const badge = t.badge ?? badges[phase] ?? "";
  const badgeColor = t.badgeColor ?? BADGE_COLORS[phase] ?? st?.color ?? accent;
  const numbered = world.numbered !== false;

  const head = pop(frame, 20, fps);
  const statAt = t.stat ? wordFrame(seg.words, t.stat.at ?? "", fps, 30) : 0;
  const statK = t.stat ? interpolate(frame, [statAt, statAt + 30], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;
  const statP = t.stat ? pop(frame, statAt - 4, fps) : 0;
  const tipP = pop(frame, 34, fps);
  const quoteP = pop(frame, 10, fps, 15);
  const cardAt = t.card ? wordFrame(seg.words, t.card.at ?? "", fps, 24) : 0;
  const cardP = t.card ? pop(frame, cardAt, fps, 14) : 0;
  const l1 = pop(frame, 4, fps);
  const l2 = pop(frame, 10, fps);
  const sub = t.subtitle ? pop(frame, 18, fps) : 0;

  return (
    <AbsoluteFill style={{ background: BG }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 42, near: 0.05, far: 300 }} shadows={{ type: THREE.PCFSoftShadowMap }} gl={{ antialias: true }}>
        <CameraSync pos={pos} look={look} />
        <World stations={stations} active={i} f={gf} lf={frame} phase={phase} phaseP={phaseP} numbered={numbered} core={world.core} />
      </ThreeCanvas>

      {/* title for the hook */}
      {t.title && (
        <div style={{ position: "absolute", top: 170, width: "100%", textAlign: "center", fontWeight: 800, lineHeight: 1.05 }}>
          <div style={{ fontSize: t.titleSize ?? 120, transform: `scale(${l1})`, textShadow: "0 8px 40px rgba(0,0,0,0.85)" }}>{t.title[0]}</div>
          {t.title.slice(1).map((ln: string, k: number) => (
            <div key={k} style={{ fontSize: (t.titleSize ?? 120) * 0.94, color: accent, transform: `scale(${pop(frame, 10 + k * 6, fps)})`, textShadow: `0 0 40px ${accent}aa, 0 8px 30px rgba(0,0,0,0.8)` }}>{ln}</div>
          ))}
          {t.subtitle && (
            <div style={{ marginTop: 28, display: "inline-block", padding: "12px 30px", borderRadius: 999, fontSize: 40, fontWeight: 700, opacity: sub, transform: `translateY(${(1 - sub) * 20}px)`, ...glass(`${accent}88`) }}>
              {t.subtitle}
            </div>
          )}
        </div>
      )}

      {/* rank badge */}
      {st && (
        <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: head, transform: `translateY(${(1 - head) * -30}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22, padding: "16px 34px 16px 18px", borderRadius: 28, ...glass(st.color) }}>
            {numbered && (
              <div style={{ width: 88, height: 88, borderRadius: 20, background: `linear-gradient(145deg, #ffffff, ${st.color} 45%)`, color: "#0b1020", fontSize: 60, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 30px ${st.color}aa` }}>
                {i + 1}
              </div>
            )}
            <div>
              <div style={{ fontSize: 54, fontWeight: 800, lineHeight: 1.1 }}>{st.name}</div>
              {badge && <div style={{ fontSize: 30, fontWeight: 800, color: badgeColor, letterSpacing: 2 }}>{badge}</div>}
            </div>
          </div>
        </div>
      )}

      {/* survival / key tip */}
      {t.tip && (
        <div style={{ position: "absolute", top: 1060, left: 0, right: 0, textAlign: "center" }}>
          <span style={{ display: "inline-block", padding: "18px 36px", borderRadius: 24, background: "linear-gradient(135deg, #fde047, #facc15 60%, #f59e0b)", color: "#111827", fontSize: 46, fontWeight: 800, transform: `scale(${tipP})`, boxShadow: "0 0 40px #facc1566, 0 10px 40px rgba(0,0,0,0.5)" }}>
            {t.tipIcon ?? "✅"} {t.tip}
          </span>
        </div>
      )}

      {/* info card (title + lines) */}
      {t.card && (
        <div style={{ position: "absolute", top: t.card.top ?? 900, left: 90, right: 90, padding: "26px 34px", borderRadius: 30, textAlign: "center", transform: `scale(${cardP})`, opacity: Math.min(1, cardP * 2), ...glass(`${st?.color ?? accent}aa`) }}>
          <div style={{ fontSize: 56, fontWeight: 800, color: st?.color ?? accent, lineHeight: 1.15 }}>{t.card.title}</div>
          {(t.card.lines ?? []).map((ln: string, k: number) => (
            <div key={k} style={{ fontSize: 38, fontWeight: 600, color: "#e2e8f0", marginTop: 8, opacity: interpolate(frame, [cardAt + 8 + k * 8, cardAt + 16 + k * 8], [0, 1], clamp) }}>
              {ln}
            </div>
          ))}
        </div>
      )}

      {/* stat card */}
      {t.stat && (
        <div style={{ position: "absolute", top: 930, left: 110, right: 110, padding: "24px 30px", borderRadius: 30, textAlign: "center", transform: `scale(${statP})`, opacity: Math.min(1, statP * 2), ...glass(`${accent}88`) }}>
          <div style={{ fontSize: 110, fontWeight: 800, lineHeight: 1, color: accent, textShadow: `0 0 30px ${accent}88` }}>
            {t.stat.prefix}
            {(t.stat.decimals ? (t.stat.value * statK).toFixed(t.stat.decimals).replace(".", ",") : Math.round(t.stat.value * statK).toLocaleString("de-DE"))}
            <span style={{ fontSize: 52 }}>{t.stat.suffix}</span>
          </div>
          <div style={{ fontSize: 36, fontWeight: 600, color: C.muted, marginTop: 8 }}>{t.stat.label}</div>
          <div style={{ height: 8, borderRadius: 4, background: "rgba(255,255,255,0.1)", marginTop: 16, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${statK * 100}%`, background: `linear-gradient(90deg, ${accent}55, ${accent})`, boxShadow: `0 0 16px ${accent}` }} />
          </div>
        </div>
      )}

      {/* closing quote */}
      {t.quote && (
        <div style={{ position: "absolute", top: 760, left: 70, right: 70, padding: "40px 40px", borderRadius: 34, textAlign: "center", transform: `scale(${quoteP})`, ...glass(accent) }}>
          {String(t.quote)
            .split("\n")
            .map((line: string, k: number) => (
              <div key={k} style={{ fontSize: k === 0 ? 62 : 50, fontWeight: 800, lineHeight: 1.25, color: k === 0 ? "#ffffff" : accent }}>
                {line}
              </div>
            ))}
        </div>
      )}

      {from !== i && <Sfx at={0} name="whoosh" volume={0.5} />}
      {t.stat && <Sfx at={statAt} name="pop" volume={0.5} />}
      {t.card && <Sfx at={cardAt} name="pop" volume={0.45} />}
      {t.tip && <Sfx at={34} name="pop" volume={0.5} />}
      {phase === "risk" && <Sfx at={26} name="riser" volume={0.25} />}
    </AbsoluteFill>
  );
};

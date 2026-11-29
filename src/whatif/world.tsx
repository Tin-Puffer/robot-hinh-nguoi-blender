/**
 * Scene `world` — shared engine for the redesigned tech episodes.
 *
 * Every episode picks a *layout* (conveyor, tower, exploded, split, diorama,
 * network, micro: see worldLayouts.tsx) that decides where the station props go,
 * what the environment looks like and how the camera frames each station. The
 * engine adds the cinematic rig used by the AI-image lab: HDRI reflections, GTAO,
 * bloom, depth of field, soft shadows, scanned Poly Haven props, smooth camera
 * blends (orbiting around the layout centre when it has one) and the HUD.
 *
 * Segment config lives in `seg.tech` (same keys as the old tech scene):
 *   station, from, view (a|b|c|d|e), phase (info|risk|survive), title, subtitle,
 *   card {title, lines, at}, stat {...}, tip, tipIcon, badge, quote
 */
import React, { useContext } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Sfx } from "./Sfx";
import { C, TimelineCtx, clamp, pop, wordFrame, type SceneProps } from "./helpers";
import { GLOW, Glow, neon, type PropArgs, type V3 } from "./techKit";
import { CameraSync } from "./tech";
import { LabPostFX } from "./techLabDetail";
import { Model, useAssets } from "./techAssets";
import { HackerCore } from "./techPropsHack";
import { JOB_PROPS } from "./techPropsJobs";
import { AI_PROPS } from "./techPropsAI";
import { CHIP_PROPS } from "./techPropsChip";
import { CABLE_PROPS } from "./techPropsCable";
import { HACK_PROPS } from "./techPropsHack";
import { WEB_PROPS } from "./techPropsWeb";
import { BATTERY_PROPS } from "./techPropsBattery";
import { STARLINK_PROPS } from "./techPropsStarlink";
import { PRIVACY_PROPS } from "./techPropsPrivacy";
import { DEEPFAKE_PROPS } from "./techPropsDeepfake";
import { EV_PROPS } from "./techPropsEV";
import { PASSKEY_PROPS } from "./techPropsPasskey";
import { QUANTUM_PROPS } from "./techPropsQuantum";
import { LAYOUTS, type Cam, type Station, type WorldCfg } from "./worldLayouts";

const PROPS: Record<string, React.FC<PropArgs>> = { ...JOB_PROPS, ...AI_PROPS, ...CHIP_PROPS, ...CABLE_PROPS, ...HACK_PROPS, ...WEB_PROPS, ...BATTERY_PROPS, ...STARLINK_PROPS, ...PRIVACY_PROPS, ...DEEPFAKE_PROPS, ...EV_PROPS, ...PASSKEY_PROPS, ...QUANTUM_PROPS };

// ------------------------------------------------------------------ camera ----
/** Station framings in the station's local frame (x right, y up, z toward viewer). */
const VIEWS: Record<string, { pos: V3; look: V3 }> = {
  a: { pos: [3.3, 3.2, 6.4], look: [0, 1.05, 0] },
  b: { pos: [-3.3, 3.0, 6.2], look: [0, 1.05, 0] },
  c: { pos: [1.2, 2.1, 3.6], look: [0, 1.15, 0] },
  d: { pos: [0.35, 6.4, 2.2], look: [0, 0.6, 0] },
  e: { pos: [2.6, 0.8, 5.8], look: [0, 1.4, 0] },
};

const rotY = (v: V3, yaw: number): V3 => [v[0] * Math.cos(yaw) + v[2] * Math.sin(yaw), v[1], -v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw)];

export const stationCam = (cfg: WorldCfg, i: number, view: string, n: number): Cam => {
  const L = LAYOUTS[cfg.layout];
  if (i < 0) return L.overview(n, view, cfg);
  const pl = L.place(i, n, cfg);
  const v = (L.views?.[view] ?? VIEWS[view] ?? VIEWS.a);
  const po = rotY(v.pos.map((c) => c * pl.s) as V3, pl.yaw);
  const lo = rotY(v.look.map((c) => c * pl.s) as V3, pl.yaw);
  return { pos: [pl.p[0] + po[0], pl.p[1] + po[1], pl.p[2] + po[2]], look: [pl.p[0] + lo[0], pl.p[1] + lo[1], pl.p[2] + lo[2]] };
};

const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Blend between two framings: orbit around `center` when the layout has one, else a lifted straight move. */
const blendCam = (A: Cam, Bc: Cam, k: number, center: V3 | null): Cam => {
  if (!center) {
    const pos = lerp3(A.pos, Bc.pos, k);
    const d = Math.hypot(Bc.pos[0] - A.pos[0], Bc.pos[2] - A.pos[2]);
    pos[1] += Math.sin(k * Math.PI) * Math.min(1.6, 0.15 * d + 0.3);
    return { pos, look: lerp3(A.look, Bc.look, k) };
  }
  const rel = (p: V3): [number, number, number] => [Math.hypot(p[0] - center[0], p[2] - center[2]), Math.atan2(p[0] - center[0], p[2] - center[2]), p[1]];
  const [ra, ta, ya] = rel(A.pos);
  let [rb, tb, yb] = rel(Bc.pos);
  if (tb - ta > Math.PI) tb -= Math.PI * 2;
  if (ta - tb > Math.PI) tb += Math.PI * 2;
  const dth = Math.abs(tb - ta);
  const rMin = dth > 1.2 ? 1.25 * Math.max(ra, rb) : Math.max(ra, rb);
  const r = ra + (rb - ra) * k + Math.max(0, rMin - (ra + (rb - ra) * k)) * Math.sin(k * Math.PI);
  const th = ta + (tb - ta) * k;
  const y = ya + (yb - ya) * k + Math.sin(k * Math.PI) * (dth > 0.35 ? 0.9 : 0.25);
  return { pos: [center[0] + Math.sin(th) * r, y, center[2] + Math.cos(th) * r], look: lerp3(A.look, Bc.look, k) };
};

// ------------------------------------------------------------------ HUD -------
const glass = (border: string): React.CSSProperties => ({
  background: "linear-gradient(160deg, rgba(15,20,35,0.82), rgba(6,8,16,0.86))",
  border: `2px solid ${border}`,
  boxShadow: `0 0 40px ${border}33, inset 0 1px 0 rgba(255,255,255,0.12), 0 20px 60px rgba(0,0,0,0.5)`,
  backdropFilter: "blur(12px)",
});

const PHASE_BADGE: Record<string, [string, string]> = {
  risk: ["⚠️ RỦI RO", "#fca5a5"],
  survive: ["🛡️ CÁCH BẢO VỆ", "#facc15"],
};

// ------------------------------------------------------------------ scene -----
export const WorldScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const tl = useContext(TimelineCtx);
  const cfg = ((tl?.world as any) ?? { layout: "conveyor" }) as WorldCfg;
  const L = LAYOUTS[cfg.layout];
  const stations: Station[] = cfg.stations ?? [];
  const n = stations.length;
  const accent = tl?.theme?.accent ?? C.cyan;
  const assets = useAssets([...new Set([...(L.models ?? []), ...(cfg.models ?? [])])], cfg.hdri ?? L.hdri ?? "aircraft_workshop_01_1k.hdr");
  const t = seg.tech ?? {};
  const i: number = t.station ?? -1;
  const from: number = t.from ?? i;
  const view: string = t.view ?? "a";
  const fromView: string = t.fromView ?? (from === i ? (view === "a" ? "b" : "a") : from < 0 ? "a" : "b");
  const gf = Math.round((seg.start ?? 0) * fps) + frame;
  const u = frame / Math.max(1, dur);

  // camera: previous framing → this framing, then a slow dolly + handheld sway
  const target = stationCam(cfg, i, view, n);
  const start = stationCam(cfg, from, fromView, n);
  const same = from === i && view === fromView;
  const k = same ? 1 : interpolate(frame, [0, 42], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const center = L.center ? L.center(n, cfg) : null;
  let cam = same ? target : blendCam(start, target, k, from === i ? null : center);
  const dir: V3 = [cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]];
  const dl = Math.hypot(...dir) || 1;
  const dolly = interpolate(frame, [42, Math.max(43, dur)], [0, Math.min(0.9, dl * 0.12)], clamp);
  cam = {
    pos: [cam.pos[0] + (dir[0] / dl) * dolly + Math.sin(gf * 0.013) * 0.06, Math.min(L.maxY ?? 1e9, cam.pos[1] + (dir[1] / dl) * dolly + Math.cos(gf * 0.011) * 0.04), cam.pos[2] + (dir[2] / dl) * dolly],
    look: cam.look,
  };
  const focus = Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]);

  const phase: string = t.phase ?? "";
  const phaseP = pop(frame, 26, fps, 13);
  const st = i >= 0 ? stations[i] : null;
  const badge: string = t.badge ?? (cfg.badges ?? {})[phase] ?? PHASE_BADGE[phase]?.[0] ?? "";
  const badgeColor: string = t.badgeColor ?? PHASE_BADGE[phase]?.[1] ?? st?.color ?? accent;

  const head = pop(frame, 6, fps, 14);
  const statAt = t.stat ? wordFrame(seg.words, t.stat.at ?? "", fps, 30) : 0;
  const statK = t.stat ? interpolate(frame, [statAt, statAt + 30], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;
  const statP = t.stat ? pop(frame, statAt - 4, fps) : 0;
  const cardAt = t.card ? wordFrame(seg.words, t.card.at ?? "", fps, 24) : 0;
  const cardP = t.card ? pop(frame, cardAt, fps, 14) : 0;
  const tipP = pop(frame, 30, fps);
  const quoteP = pop(frame, 12, fps, 15);
  const newStation = i >= 0 && from !== i;
  const WorldSet = L.Set;

  GLOW.gain = cfg.glowGain ?? 0.6;
  if (!assets) return <AbsoluteFill style={{ background: "#05070d" }} />;
  return (
    <AbsoluteFill style={{ background: "#05070d" }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.05, far: 400 }} shadows={{ type: THREE.PCFSoftShadowMap }} gl={{ antialias: true }}>
        <CameraSync pos={cam.pos} look={cam.look} />
        <CameraGuard look={cam.look} />
        <ReleaseContext />
        <LabPostFX focus={focus} aperture={t.aperture ?? (view === "c" ? 0.0008 : i < 0 ? 0.00015 : 0.0005)} hdr={assets.hdr} envIntensity={cfg.env ?? L.env ?? 0.45} bloom={cfg.bloom ?? 0.42} threshold={1.75} />
        <WorldSet a={assets} cfg={cfg} n={n} f={gf} lf={frame} active={i} phase={phase} phaseP={phaseP} accent={accent} seg={seg} />
        {stations.map((s, k) => {
          const pl = L.place(k, n, cfg);
          const Prop = PROPS[s.kind];
          const on = k === i;
          return (
            <group key={k} position={pl.p} rotation={[0, pl.yaw, 0]} scale={pl.s}>
              <group position={[0, L.propLift ?? 0.33, 0]}>
                {Prop && <Prop f={frame + k * 37} color={s.color} p={on ? phaseP : 0} />}
                {on && phase === "risk" && (cfg.core === "hacker" ? <HackerCore f={gf} s={phaseP} /> : <RiskBeacon f={gf} s={phaseP} />)}
                {on && phase === "info" && <FocusRing f={gf} color={s.color} s={phaseP} />}
                {on && phase === "survive" && <ShieldFX f={gf} s={phaseP} />}
              </group>
              {on && <pointLight position={[0, L.lightY ?? 3.2, 1.6]} color={s.color} intensity={2.5 * pl.s * pl.s} distance={7} decay={1.7} />}
              {on && <StationSpot intensity={32 * pl.s * pl.s} y={L.spotY ?? 6} />}
            </group>
          );
        })}
      </ThreeCanvas>

      {/* top scrim keeps the HUD legible */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 460, background: "linear-gradient(180deg, rgba(3,5,10,0.78) 0%, rgba(3,5,10,0.45) 55%, rgba(3,5,10,0) 100%)" }} />

      {t.title && (
        <div style={{ position: "absolute", top: 190, width: "100%", textAlign: "center", fontWeight: 800, lineHeight: 1.02, opacity: interpolate(frame, [0, 6], [0, 1], clamp) }}>
          <div style={{ fontSize: t.titleSize ?? 120, transform: `translateY(${(1 - pop(frame, 2, fps)) * 40}px)`, textShadow: "0 8px 40px rgba(0,0,0,0.9)" }}>{t.title[0]}</div>
          {t.title.slice(1).map((ln: string, k: number) => (
            <div key={k} style={{ fontSize: (t.titleSize ?? 120) * 1.04, color: accent, transform: `translateY(${(1 - pop(frame, 9 + k * 5, fps)) * 40}px)`, textShadow: `0 0 50px ${accent}aa, 0 8px 30px rgba(0,0,0,0.8)` }}>{ln}</div>
          ))}
          {t.subtitle && <div style={{ marginTop: 22, fontSize: 40, fontWeight: 700, color: "#e2e8f0", opacity: pop(frame, 18, fps), letterSpacing: 1 }}>{t.subtitle}</div>}
        </div>
      )}

      {st && (
        <div style={{ position: "absolute", top: 150, left: 64, right: 64, display: "flex", alignItems: "flex-end", gap: 22, opacity: newStation ? head : 1, transform: `translateX(${newStation ? (1 - head) * -60 : 0}px)` }}>
          {cfg.numbered !== false && <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 0.8, color: "transparent", WebkitTextStroke: `4px ${st.color}`, textShadow: `0 0 30px ${st.color}66` }}>{String(i + 1).padStart(2, "0")}</div>}
          <div style={{ paddingBottom: 6 }}>
            <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: 5, color: badge ? badgeColor : st.color }}>{badge || (cfg.numbered !== false ? `BƯỚC ${i + 1}/${n}` : "")}</div>
            <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.05, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>{st.name}</div>
          </div>
        </div>
      )}

      {n > 0 && !t.title && !t.quote && (
        <div style={{ position: "absolute", left: 30, top: 420, display: "flex", flexDirection: "column", gap: 26, alignItems: "center" }}>
          {stations.map((s, k) => {
            const cur = k === i;
            return <div key={k} style={{ width: cur ? 16 : 10, height: cur ? 46 : 10, borderRadius: 8, background: k <= i ? s.color : "rgba(255,255,255,0.25)", boxShadow: cur ? `0 0 18px ${s.color}` : "none" }} />;
          })}
        </div>
      )}

      {t.stat && (
        <div style={{ position: "absolute", top: 1440, left: 64, right: 64, padding: "22px 34px", borderRadius: 28, display: "flex", alignItems: "center", gap: 26, transform: `translateY(${(1 - statP) * 60}px)`, opacity: Math.min(1, statP * 2), ...glass(`${st?.color ?? accent}99`) }}>
          <div style={{ fontSize: 96, fontWeight: 900, lineHeight: 1, color: st?.color ?? accent, textShadow: `0 0 30px ${st?.color ?? accent}88`, whiteSpace: "nowrap" }}>
            {t.stat.prefix}
            {t.stat.decimals ? (t.stat.value * statK).toFixed(t.stat.decimals).replace(".", ",") : Math.round(t.stat.value * statK).toLocaleString("de-DE")}
            <span style={{ fontSize: 46 }}>{t.stat.suffix}</span>
          </div>
          <div style={{ fontSize: 34, fontWeight: 600, color: "#cbd5e1", lineHeight: 1.25 }}>{t.stat.label}</div>
        </div>
      )}

      {t.card && (
        <div style={{ position: "absolute", top: 1440, left: 64, right: 64, padding: "24px 34px", borderRadius: 28, borderLeft: `10px solid ${st?.color ?? accent}`, transform: `translateY(${(1 - cardP) * 60}px)`, opacity: Math.min(1, cardP * 2), ...glass("rgba(255,255,255,0.15)") }}>
          <div style={{ fontSize: 52, fontWeight: 800, color: "#fff", lineHeight: 1.15 }}>{t.card.title}</div>
          {(t.card.lines ?? []).map((ln: string, k: number) => (
            <div key={k} style={{ fontSize: 36, fontWeight: 600, color: "#cbd5e1", marginTop: 6 }}>{ln}</div>
          ))}
        </div>
      )}

      {t.tip && (
        <div style={{ position: "absolute", top: t.card || t.stat ? 1290 : 1450, left: 0, right: 0, textAlign: "center" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 16, padding: "18px 34px", borderRadius: 999, background: "#f8fafc", color: "#0f172a", fontSize: 44, fontWeight: 800, transform: `scale(${tipP})`, boxShadow: `0 0 0 6px ${(st?.color ?? accent)}55, 0 14px 40px rgba(0,0,0,0.5)` }}>
            <span style={{ fontSize: 50 }}>{t.tipIcon ?? "💡"}</span>
            {t.tip}
          </span>
        </div>
      )}

      {t.quote && (
        <div style={{ position: "absolute", top: 300, left: 70, right: 70, textAlign: "center", transform: `scale(${quoteP})` }}>
          {String(t.quote)
            .split("\n")
            .map((line: string, k: number) => (
              <div key={k} style={{ fontSize: k === 0 ? 70 : 60, fontWeight: 900, lineHeight: 1.2, color: k === 0 ? "#ffffff" : accent, textShadow: k ? `0 0 40px ${accent}88, 0 8px 30px rgba(0,0,0,0.9)` : "0 8px 30px rgba(0,0,0,0.9)" }}>
                {line}
              </div>
            ))}
        </div>
      )}

      {!same && from !== i && <Sfx at={0} name="whoosh" volume={0.4} />}
      {t.stat && <Sfx at={statAt} name="pop" volume={0.5} />}
      {t.card && <Sfx at={cardAt} name="pop" volume={0.45} />}
      {t.tip && <Sfx at={30} name="pop" volume={0.5} />}
      {phase === "risk" && <Sfx at={26} name="riser" volume={0.25} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------ camera guard ----
/**
 * Runs every frame before the composer renders (priority 0 < 1) and restores after
 * (priority 2). Hides:
 *  - geometry the camera is inside of or nearly touching (black walls / near-clip),
 *  - mid-size objects that sit between the camera and its subject (heroes, pillars,
 *    tank glass) when they are much closer than the subject,
 *  - floating 3D text that drifts into the HUD header or right up to the lens,
 * and fades additive glow sprites that come close to the lens (bokeh blow-outs).
 */
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _sph = new THREE.Sphere();
const _ray = new THREE.Raycaster();
const CameraGuard: React.FC<{ look: V3 }> = ({ look }) => {
  const { scene, camera } = useThree();
  const hidden = React.useRef<{ o: THREE.Object3D; op?: number }[]>([]);
  useFrame(() => {
    const C = camera.position;
    const T = _w.set(...look);
    const D = C.distanceTo(T);
    const meshes: THREE.Mesh[] = [];
    scene.traverseVisible((o) => {
      const m = o as THREE.Mesh;
      if ((m as any).isSprite) {
        const d = m.getWorldPosition(_v).distanceTo(C);
        const mt = m.material as THREE.SpriteMaterial;
        if (d < 2.2) {
          hidden.current.push({ o: m, op: mt.opacity });
          mt.opacity *= Math.max(0, (d - 0.6) / 1.6);
        }
        return;
      }
      if (!m.isMesh || m.userData.noGuard) return;
      const g = m.geometry;
      if (!g) return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      _sph.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld);
      const r = _sph.radius;
      const dc = _sph.center.distanceTo(C) - r;
      const mt = m.material as any;
      // floating 3D labels (canvas text textures)
      if (mt?.map?.userData?.label) {
        const dl = _sph.center.distanceTo(C);
        _v.copy(_sph.center).project(camera);
        if (dl < 1.6 || (_v.z < 1 && _v.y > 0.6 && dl < D * 1.6)) {
          m.visible = false;
          hidden.current.push({ o: m });
        }
        return;
      }
      if (r > 9) return; // floors, skies, long walls
      if (_sph.containsPoint(T)) return; // the subject itself
      if ((dc < 0.25 && r < 4.5) || (dc < 1.2 && r < 1.0)) {
        m.visible = false;
        hidden.current.push({ o: m });
        return;
      }
      if (dc < D * 0.6) meshes.push(m);
    });
    // objects blocking the view to the subject (centre + four rays around it)
    if (meshes.length) {
      const offs: [number, number][] = [[0, 0], [0.35, 0.15], [-0.35, 0.15], [0.3, -0.35], [-0.3, -0.35]];
      const tn = _v.copy(T).project(camera);
      const block = new Set<THREE.Object3D>();
      for (const [ox, oy] of offs) {
        _ray.setFromCamera(new THREE.Vector2(tn.x + ox, tn.y + oy), camera);
        _ray.far = D * 0.62;
        for (const h of _ray.intersectObjects(meshes, false)) {
          if (h.distance < Math.min(D * 0.62, 3.2)) block.add(h.object);
        }
      }
      block.forEach((o) => {
        o.visible = false;
        hidden.current.push({ o });
      });
    }
  }, 0);
  useFrame(() => {
    for (const h of hidden.current) {
      if (h.op !== undefined) ((h.o as THREE.Sprite).material as THREE.SpriteMaterial).opacity = h.op;
      else h.o.visible = true;
    }
    hidden.current = [];
  }, 2);
  return null;
};

// -------------------------------------------------------------- phase FX ------
/** Free this segment's WebGL context when it unmounts; Chrome caps live contexts,
 *  so long episodes (20+ segments) otherwise fail with "Error creating WebGL context". */
const ReleaseContext: React.FC = () => {
  const gl = useThree((s) => s.gl);
  React.useEffect(
    () => () => {
      gl.dispose();
      gl.forceContextLoss();
    },
    [gl],
  );
  return null;
};

/** Spotlight above the active station, aimed at the station itself (a spotLight's
 *  default target is the world origin, which lit the wrong place). */
const StationSpot: React.FC<{ intensity: number; y?: number }> = ({ intensity, y = 6 }) => {
  const [spot, target] = React.useMemo(() => {
    const sp = new THREE.SpotLight("#fff3e0", intensity, 14, y < 5 ? 0.8 : 0.5, 0.75, 2);
    sp.position.set(1.5, y, 3);
    sp.castShadow = true;
    sp.shadow.mapSize.set(1024, 1024);
    const t = new THREE.Object3D();
    t.position.set(0, 0.8, 0);
    sp.target = t;
    return [sp, t];
  }, []);
  spot.intensity = y < 5 ? intensity * 0.45 : intensity;
  return (
    <>
      <primitive object={spot} />
      <primitive object={target} />
    </>
  );
};

const FocusRing: React.FC<{ f: number; color: string; s: number }> = ({ f, color, s }) => (
  <group scale={s}>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, f * 0.01]}>
      <ringGeometry args={[1.7, 1.75, 64, 1, 0, Math.PI * 1.6]} />
      <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.85} />
    </mesh>
    {Array.from({ length: 12 }, (_, k) => {
      const tt = (f * 0.008 + k / 12) % 1;
      const a = k * 2.4;
      return (
        <mesh key={k} position={[Math.cos(a) * 1.6, tt * 2.4, Math.sin(a) * 1.6]}>
          <octahedronGeometry args={[0.03 * (1 - tt) + 0.01, 0]} />
          {neon(color, 3)}
        </mesh>
      );
    })}
  </group>
);

const RiskBeacon: React.FC<{ f: number; s: number }> = ({ f, s }) => (
  <group position={[0, 2.9, 0]} scale={s}>
    <mesh rotation={[0, f * 0.15, 0]}>
      <coneGeometry args={[0.18, 0.3, 4]} />
      {neon("#ef4444", 2.5 + 1.5 * Math.sin(f * 0.3))}
    </mesh>
    <Glow c="#ef4444" s={1.6} o={0.35 + 0.2 * Math.sin(f * 0.3)} />
    <pointLight color="#ef4444" intensity={3 + 2 * Math.sin(f * 0.3)} distance={6} decay={1.6} />
  </group>
);

const ShieldFX: React.FC<{ f: number; s: number }> = ({ f, s }) => (
  <group position={[0, 1.4, 0]} scale={s}>
    <mesh rotation={[0, f * 0.01, 0]}>
      <sphereGeometry args={[1.9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshBasicMaterial color="#facc15" transparent opacity={0.07} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} wireframe />
    </mesh>
    <pointLight color="#facc15" intensity={2.5} distance={5} decay={1.6} />
  </group>
);

export { Model };

/**
 * Scene `doc` — 16:9 documentary engine (robot episode).
 * seg.doc = { shot, chapter?: [n, title], title?: [main, sub], stat?, card?, labels?, source?, tag?, status?, prompt?, outro? }
 */
import React, { useContext, useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { TimelineCtx, clamp, pop, wordFrame, type SceneProps } from "../helpers";
import { CameraSync } from "../tech";
import { LabPostFX } from "../techLabDetail";
import { Label3D, neon, type V3 } from "../techKit";
import { useAssets } from "../techAssets";
import { Sfx } from "../Sfx";
import { R01 } from "./R01";
import { DepthView, FovSync } from "./docKit";
import { HALL_MODELS, HallZone } from "./zoneHall";
import { CITY_MODELS, CityZone, CoreZone, ExpoZone, GhostBot, GlobeZone, HOUSE_MODELS, HouseZone, SimZone, WAREHOUSE_MODELS, WarehouseZone, EXPO_ROW, expoSlot } from "./zones";
import { SHOTS, type ShotOut } from "./shots";

const ZONE_MODELS: Record<string, string[]> = { hall: HALL_MODELS, house: HOUSE_MODELS, warehouse: WAREHOUSE_MODELS, city: CITY_MODELS };
const ZONE_HDR: Record<string, string> = { house: "lebombo_1k.hdr", city: "industrial_sunset_02_puresky_1k.hdr" };
const ZONE_ENV: Record<string, number> = { hall: 0.45, house: 0.55, warehouse: 0.4, city: 0.6, sim: 0.15, expo: 0.25, core: 0.15, globe: 0.1 };

/** City uses the sunset HDRI as a visible sky. */
const SkyBg: React.FC<{ hdr?: THREE.Texture }> = ({ hdr }) => {
  const { scene } = useThree();
  React.useEffect(() => {
    if (!hdr) return;
    scene.background = hdr;
    (scene as any).backgroundIntensity = 0.9;
    return () => { scene.background = null; };
  }, [hdr, scene]);
  return null;
};

const ReleaseCtx: React.FC = () => {
  const gl = useThree((s) => s.gl);
  React.useEffect(() => () => { gl.dispose(); gl.forceContextLoss(); }, [gl]);
  return null;
};

/** 3D bounding boxes + tags for the "detect" overlay (house table). */
const DetectBoxes: React.FC<{ f: number; k: number }> = ({ f, k }) => {
  const items: { p: V3; s: V3; c: string; t: string }[] = [
    { p: [0.55, 0.83, -1.2], s: [0.12, 0.14, 0.12], c: "#38bdf8", t: "cốc xanh 0.97" },
    { p: [0.25, 0.83, -1.45], s: [0.12, 0.14, 0.12], c: "#f472b6", t: "cốc đỏ 0.95" },
    { p: [0.95, 0.73, -1.15], s: [0.38, 0.06, 0.28], c: "#facc15", t: "khay 0.91" },
    { p: [0.2, 0.38, -1.3], s: [1.75, 0.76, 1.05], c: "#a3e635", t: "bàn 0.99" },
  ];
  return (
    <group>
      {items.map((it, i) => {
        const on = Math.max(0, Math.min(1, k * 5 - i));
        if (on <= 0) return null;
        return (
          <group key={i} position={it.p} scale={[1, 1, 1]}>
            <lineSegments>
              <edgesGeometry args={[new THREE.BoxGeometry(...it.s)]} />
              <lineBasicMaterial color={it.c} toneMapped={false} transparent opacity={on} />
            </lineSegments>
            <Label3D p={[0, it.s[1] / 2 + 0.05, 0]} text={it.t} color={it.c} w={0.32} h={0.07} size={90} bg="rgba(2,6,23,0.85)" />
          </group>
        );
      })}
    </group>
  );
};

/** LiDAR scan: points appear on the room surfaces as a sweep passes. */
const LidarPoints: React.FC<{ k: number }> = ({ k }) => {
  const geo = useMemo(() => {
    const arr: number[] = [];
    const cols: number[] = [];
    const add = (x: number, y: number, z: number) => {
      arr.push(x, y, z);
      const t = Math.min(1, Math.hypot(x - 0.3, z + 0.55) / 6);
      cols.push(1 - t * 0.6, 0.4 + t * 0.4, 0.6 + t * 0.4);
    };
    for (let i = 0; i < 9000; i++) {
      const r = random(`ld${i}`), a = random(`la${i}`), b = random(`lb${i}`);
      if (r < 0.4) add(-4.4 + a * 8.8, 0.01, -3.4 + b * 6.8); // floor
      else if (r < 0.6) add(-4.4 + a * 8.8, b * 2.9, -3.42); // back wall
      else if (r < 0.72) add(-4.42, b * 2.9, -3.4 + a * 6.8); // left wall
      else if (r < 0.85) add(-0.6 + a * 1.6, 0.75, -1.8 + b * 1.0); // table top
      else add(1.6 + a * 1.6, 0.35 + b * 0.4, -0.4); // sofa
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    return g;
  }, []);
  geo.setDrawRange(0, Math.floor(9000 * Math.min(1, k)));
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.035} vertexColors transparent opacity={0.95} toneMapped={false} />
    </points>
  );
};

// ------------------------------------------------------------ camera rig ------
const easeIO = (x: number) => x * x * (3 - 2 * x);
/**
 * Cinematic layer on top of every shot's authored camera:
 *  - slow push-in toward the subject (5 % of the distance over the shot)
 *  - gentle parallax arc around the subject (wide shots only)
 *  - subtle handheld drift on position and aim
 *  - collision guard: the camera is pushed out of every character's body
 *    (vertical capsule around each robot / person) so it never passes through them.
 * First-person shots (pov) keep the authored camera.
 */
export const cineRig = (shot: ShotOut, t: number, gf: number): { pos: V3; look: V3; fov?: number } => {
  const c = shot.cam;
  if (shot.pov) return c;
  let [px, py, pz] = c.pos;
  const [lx, ly, lz] = c.look;
  let dx = lx - px, dy = ly - py, dz = lz - pz;
  const D = Math.hypot(dx, dy, dz) || 1;
  // push-in
  const k = 0.05 * easeIO(t);
  px += dx * k; py += dy * k; pz += dz * k;
  // parallax arc around the look point (only when we are far enough away)
  if (D > 2.2) {
    const a = (t - 0.5) * 0.12;
    const rx = px - lx, rz = pz - lz;
    px = lx + rx * Math.cos(a) - rz * Math.sin(a);
    pz = lz + rx * Math.sin(a) + rz * Math.cos(a);
  }
  // handheld drift (scaled with distance, tiny on close-ups)
  const hh = Math.min(1, D / 4) * 0.018;
  px += Math.sin(gf * 0.031) * hh;
  py += Math.cos(gf * 0.027) * hh * 0.7;
  pz += Math.sin(gf * 0.019 + 1.3) * hh;
  const look: V3 = [lx + Math.sin(gf * 0.023) * hh * 0.6, ly + Math.cos(gf * 0.029) * hh * 0.5, lz];
  // collision guard against characters
  const bodies: { p: V3; s: number }[] = [...(shot.robots ?? []).map((r) => ({ p: r.p, s: r.s ?? 1 })), ...(shot.avoid ?? []).map((p) => ({ p, s: 1 }))];
  for (const b of bodies) {
    const R = 0.34 * b.s + 0.3, top = 1.85 * b.s + b.p[1];
    if (py > top + 0.1 || py < b.p[1] - 0.2) continue;
    const hx = px - b.p[0], hz = pz - b.p[2];
    const h = Math.hypot(hx, hz);
    if (h < R) {
      // push straight out (or toward the camera's side of the subject if dead centre)
      const ux = h > 1e-3 ? hx / h : -dx / D, uz = h > 1e-3 ? hz / h : -dz / D;
      px = b.p[0] + ux * R;
      pz = b.p[2] + uz * R;
    }
  }
  return { pos: [px, py, pz], look, fov: c.fov };
};

// ------------------------------------------------------------------- HUD -------
const glass: React.CSSProperties = { background: "linear-gradient(150deg, rgba(10,16,28,0.84), rgba(4,7,14,0.88))", border: "1px solid rgba(148,197,255,0.28)", boxShadow: "0 18px 50px rgba(0,0,0,0.45)", backdropFilter: "blur(10px)" };

const findChapter = (tl: any, start: number): [number, string] => {
  let ch: [number, string] = [1, "Khi AI bước ra thế giới thật"];
  for (const s of tl?.segments ?? []) {
    if (s.start > start + 0.01) break;
    if (s.doc?.chapter) ch = s.doc.chapter;
  }
  return ch;
};

export const DocScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const tl = useContext(TimelineCtx) as any;
  const d = (seg as any).doc ?? {};
  const gf = Math.round((seg.start ?? 0) * fps) + frame;
  const t = frame / Math.max(1, dur - 1);
  const shot: ShotOut = (SHOTS[d.shot] ?? SHOTS.lab_lights)(t, frame, gf, dur);
  const zone = shot.zone;
  // a shot may cut between zones (montage, recap…): load every zone it visits
  const fn = SHOTS[d.shot] ?? SHOTS.lab_lights;
  const visited = [...new Set([0, 0.2, 0.4, 0.6, 0.8, 0.99].map((k) => fn(k, 0, gf, dur).zone))];
  const firstZone = visited[0];
  const assets = useAssets([...new Set(visited.flatMap((z) => ZONE_MODELS[z] ?? []))], ZONE_HDR[firstZone] ?? "aircraft_workshop_01_1k.hdr");
  const accent = tl?.theme?.accent ?? "#38bdf8";
  const chapter = findChapter(tl, seg.start ?? 0);
  if (!assets) return <AbsoluteFill style={{ background: "#05070d" }} />;
  const cam = cineRig(shot, t, gf);
  const focus = Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]);

  // --- HUD timings
  const statAt = d.stat ? wordFrame(seg.words, d.stat.at ?? "", fps, 30) : 0;
  const statK = d.stat ? interpolate(frame, [statAt, statAt + 36], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;
  const statP = d.stat ? pop(frame, statAt - 4, fps) : 0;
  const cardP = d.card ? pop(frame, 24, fps, 14) : 0;
  const chP = d.chapter ? interpolate(frame, [0, 10, 95, 115], [0, 1, 1, 0], clamp) : 0;
  const titleP = d.title ? interpolate(frame, [dur * 0.45, dur * 0.45 + 14, dur - 10, dur], [0, 1, 1, 0], clamp) : 0;
  const ov = shot.overlay;

  return (
    <AbsoluteFill style={{ background: "#05070d" }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: cam.fov ?? 35, near: 0.03, far: 400 }} shadows={{ type: THREE.PCFSoftShadowMap }} gl={{ antialias: true }}>
        <CameraSync pos={cam.pos} look={cam.look} />
        <FovSync fov={cam.fov ?? 35} />
        <ReleaseCtx />
        <LabPostFX focus={focus} aperture={shot.aperture ?? 0.0003} hdr={assets.hdr} envIntensity={ZONE_ENV[zone] ?? 0.4} bloom={shot.bloom ?? 0.45} threshold={1.6} />
        {zone === "city" && <SkyBg hdr={assets.hdr} />}
        <DepthView on={shot.depth ? 1 : 0} />
        {zone === "hall" && <HallZone a={assets} f={gf} st={shot.hall ?? {}} parts={shot.hall?.parts} />}
        {zone === "house" && <HouseZone a={assets} f={gf} st={shot.house ?? {}} />}
        {zone === "warehouse" && <WarehouseZone a={assets} f={gf} digits={shot.warehouse?.digits ?? true} />}
        {zone === "sim" && <SimZone f={gf} st={shot.sim ?? {}} />}
        {zone === "expo" && <ExpoZone f={gf} {...(shot.expo ?? {})} />}
        {zone === "core" && <CoreZone f={gf} {...(shot.core ?? {})} />}
        {zone === "city" && <CityZone a={assets} f={gf} {...(shot.city ?? {})} />}
        {zone === "globe" && <GlobeZone f={gf} {...(shot.globe ?? {})} />}
        {(shot.robots ?? []).map((r, k) => (
          <group key={k} position={r.p} rotation={[0, r.ry ?? 0, 0]} scale={r.s ?? 1}>
            {r.ghost ? <GhostBot pose={r.pose} fail={r.fail} /> : <R01 pose={r.pose} f={gf + k * 17} {...(r.props ?? {})} />}
          </group>
        ))}
        {shot.extra}
        {ov === "pov-detect" && <DetectBoxes f={gf} k={t * 1.4} />}
        {ov === "lidar" && <LidarPoints k={t * 1.25} />}
        {zone === "expo" &&
          (shot.expo?.bots ?? EXPO_ROW).map((b, i, arr) => {
            const { p, ry } = expoSlot(i, arr.length);
            const on = (shot.expo?.focus ?? -1) < 0 || shot.expo?.focus === i;
            return on && b.label ? (
              <group key={i} position={p} rotation={[0, ry, 0]}>
                <Label3D p={[0, 0.13, 1.0]} r={[-0.5, 0, 0]} text={b.label} color="#e2e8f0" w={1.5} h={0.22} size={90} bg="rgba(2,6,23,0.8)" />
              </group>
            ) : null;
          })}
      </ThreeCanvas>

      {/* robot-vision overlays */}
      {(ov?.startsWith("pov") || ov === "depth" || ov === "palm") && <PovHud frame={frame} kind={ov} t={t} accent={accent} />}
      {ov === "palm" && <PalmInset t={t} />}
      {ov === "command" && <Command text={d.prompt ?? ""} frame={frame} fps={fps} />}
      {ov === "timer" && <Timer t={t} />}
      {ov === "scores" && <Scores t={t} />}
      {ov === "teleop" && <Teleop frame={frame} />}
      {ov === "vn-timeline" && <VnTimeline frame={frame} fps={fps} />}
      {ov === "compute" && <Compute frame={frame} />}
      {ov === "moravec" && <Moravec t={t} />}
      {ov === "battery" && <BatteryBar t={t} />}
      {ov === "privacy" && <Privacy frame={frame} fps={fps} />}
      {ov === "outro" && <Outro frame={frame} fps={fps} accent={accent} />}

      {/* letterbox-ish gradient + persistent chapter tag */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 260, background: "linear-gradient(0deg, rgba(2,4,8,0.7), rgba(2,4,8,0))" }} />
      {!d.chapter && !d.title && ov !== "outro" && (
        <div style={{ position: "absolute", top: 46, left: 64, display: "flex", alignItems: "center", gap: 14, opacity: 0.9 }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: accent, letterSpacing: 4 }}>{String(chapter[0]).padStart(2, "0")}</div>
          <div style={{ width: 36, height: 2, background: accent }} />
          <div style={{ fontSize: 22, fontWeight: 700, color: "#e2e8f0", letterSpacing: 1 }}>{chapter[1]}</div>
        </div>
      )}
      {d.tag && (
        <div style={{ position: "absolute", top: 42, right: 64, padding: "8px 18px", borderRadius: 999, fontSize: 18, fontWeight: 800, letterSpacing: 3, color: "#e2e8f0", border: "1px solid rgba(226,232,240,0.4)", background: "rgba(2,6,23,0.5)" }}>{d.tag}</div>
      )}

      {/* chapter card */}
      {d.chapter && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, opacity: chP, background: `linear-gradient(90deg, rgba(2,4,10,0.82) 0%, rgba(2,4,10,0.45) 45%, rgba(2,4,10,0) 70%)` }}>
          <div style={{ position: "absolute", left: 120, top: 380, transform: `translateX(${(1 - chP) * -40}px)` }}>
            <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: 10, color: accent }}>CHƯƠNG {d.chapter[0]}</div>
            <div style={{ width: 120 * chP, height: 4, background: accent, margin: "18px 0 22px" }} />
            <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.05, maxWidth: 1100, textShadow: "0 10px 40px rgba(0,0,0,0.7)" }}>{d.chapter[1]}</div>
          </div>
        </div>
      )}
      {/* episode title */}
      {d.title && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", opacity: titleP, transform: `scale(${0.94 + 0.06 * titleP})` }}>
          <div style={{ fontSize: 150, fontWeight: 800, letterSpacing: 6, textShadow: `0 0 60px ${accent}66, 0 12px 50px rgba(0,0,0,0.8)` }}>{d.title[0]}</div>
          <div style={{ fontSize: 46, fontWeight: 700, color: accent, letterSpacing: 4, marginTop: 10 }}>{d.title[1]}</div>
        </div>
      )}
      {/* stat */}
      {d.stat && (
        <div style={{ position: "absolute", left: 64, bottom: 120, padding: "22px 34px", borderRadius: 22, display: "flex", alignItems: "center", gap: 26, opacity: Math.min(1, statP * 2), transform: `translateY(${(1 - statP) * 40}px)`, ...glass, borderLeft: `6px solid ${accent}` }}>
          <div style={{ fontSize: 92, fontWeight: 800, color: accent, lineHeight: 1, textShadow: `0 0 30px ${accent}66`, whiteSpace: "nowrap" }}>
            {d.stat.prefix}
            {Math.round(d.stat.value * statK).toLocaleString("de-DE")}
            <span style={{ fontSize: 44 }}>{d.stat.suffix}</span>
          </div>
          <div style={{ fontSize: 28, fontWeight: 600, color: "#cbd5e1", maxWidth: 420, lineHeight: 1.3 }}>{d.stat.label}</div>
        </div>
      )}
      {/* card */}
      {d.card && (
        <div style={{ position: "absolute", left: 64, bottom: 120, padding: "24px 34px", borderRadius: 22, opacity: Math.min(1, cardP * 2), transform: `translateY(${(1 - cardP) * 40}px)`, ...glass, borderLeft: `6px solid ${accent}` }}>
          <div style={{ fontSize: 48, fontWeight: 800, letterSpacing: 2 }}>{d.card.title}</div>
          {(d.card.lines ?? []).map((l: string, k: number) => (
            <div key={k} style={{ fontSize: 28, fontWeight: 600, color: "#cbd5e1", marginTop: 6 }}>{l}</div>
          ))}
        </div>
      )}
      {/* labels (lower-third tags) */}
      {d.labels && !["expo"].includes(zone) && (
        <div style={{ position: "absolute", left: 64, bottom: d.stat || d.card ? 290 : 120, display: "flex", gap: 16 }}>
          {d.labels.map((l: string, k: number) => {
            const p = pop(frame, 18 + k * 10, fps);
            return (
              <div key={k} style={{ padding: "12px 24px", borderRadius: 12, fontSize: 30, fontWeight: 800, letterSpacing: 2, opacity: p, transform: `translateY(${(1 - p) * 20}px)`, ...glass }}>
                <span style={{ color: accent }}>● </span>
                {l}
              </div>
            );
          })}
        </div>
      )}
      {/* status pill */}
      {d.status && ov === "status" && (
        <div style={{ position: "absolute", top: 120, left: 0, right: 0, textAlign: "center" }}>
          <span style={{ padding: "14px 30px", borderRadius: 12, fontSize: 30, fontWeight: 800, letterSpacing: 3, color: "#fff7ed", background: "rgba(185,28,28,0.75)", border: "1px solid #fca5a5", opacity: Math.floor(frame / 12) % 2 ? 1 : 0.75 }}>⚠ {d.status}</span>
        </div>
      )}
      {/* source line */}
      {d.source && <div style={{ position: "absolute", right: 64, bottom: 44, fontSize: 20, fontWeight: 600, color: "rgba(203,213,225,0.8)", opacity: interpolate(frame, [10, 25], [0, 1], clamp) }}>{d.source}</div>}

      {d.stat && <Sfx at={statAt} name="pop" volume={0.35} />}
      {d.chapter && <Sfx at={0} name="riser" volume={0.18} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------- overlay bits ---
const PovHud: React.FC<{ frame: number; kind: string; t: number; accent: string }> = ({ frame, kind, t, accent }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {kind === "pov-pixels" && (
      <div style={{ position: "absolute", inset: 0, opacity: interpolate(t, [0.2, 0.55], [0, 0.9], clamp), backgroundImage: "linear-gradient(rgba(56,189,248,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.25) 1px, transparent 1px)", backgroundSize: `${48 - 30 * t}px ${48 - 30 * t}px` }} />
    )}
    {kind === "pov-pixels" && t > 0.45 && (
      <div style={{ position: "absolute", left: 980, top: 520, padding: "14px 18px", fontFamily: "monospace", fontSize: 24, color: "#a5f3fc", ...glass }}>
        {[0, 1, 2, 3].map((r) => (
          <div key={r}>{[0, 1, 2, 3].map((c) => `${(Math.floor(random(`px${r}${c}${Math.floor(frame / 8)}`) * 200) + 30).toString().padStart(3, " ")} `).join("")}</div>
        ))}
        <div style={{ color: "#64748b", fontSize: 18, marginTop: 6 }}>R G B · giá trị điểm ảnh</div>
      </div>
    )}
    {/* camera corners */}
    {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y], k) => (
      <div key={k} style={{ position: "absolute", [x ? "right" : "left"]: 40, [y ? "bottom" : "top"]: 40, width: 70, height: 70, borderColor: accent, borderStyle: "solid", borderWidth: `${y ? 0 : 4}px ${x ? 4 : 0}px ${y ? 4 : 0}px ${x ? 0 : 4}px` } as any} />
    ))}
    <div style={{ position: "absolute", top: 56, left: 130, fontFamily: "monospace", fontSize: 24, color: accent, letterSpacing: 2 }}>
      ● R-01 · {kind === "depth" ? "DEPTH CAM" : kind === "palm" ? "HEAD CAM" : "HEAD CAM"} · {String(Math.floor(frame / 30)).padStart(2, "0")}:{String(frame % 30).padStart(2, "0")}
    </div>
    {kind === "depth" && (
      <div style={{ position: "absolute", right: 80, top: 300, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 22, height: 360, borderRadius: 11, background: "linear-gradient(180deg, #fff0a0, #f2598c, #1f1a73)" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: 360, fontSize: 22, fontWeight: 700 }}>
          <span>GẦN</span>
          <span>XA</span>
        </div>
      </div>
    )}
    <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0 2px, transparent 2px 4px)" }} />
  </AbsoluteFill>
);

const PalmInset: React.FC<{ t: number }> = ({ t }) => {
  const p = interpolate(t, [0.35, 0.5], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", right: 80, top: 160, width: 520, height: 520, borderRadius: 26, overflow: "hidden", opacity: p, transform: `scale(${0.9 + 0.1 * p})`, ...glass }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 55%, #3b4a63 0%, #121826 70%)" }} />
      <div style={{ position: "absolute", left: 160, top: 150, width: 200, height: 240, borderRadius: "0 0 40px 40px", background: "linear-gradient(90deg,#1d4ed8,#3b82f6,#1e40af)", boxShadow: "inset -20px 0 40px rgba(0,0,0,0.35)" }} />
      <div style={{ position: "absolute", left: 345, top: 200, width: 70, height: 110, borderRadius: "0 50px 50px 0", border: "18px solid #2563eb", borderLeft: "none" }} />
      {[0, 1, 2, 3].map((k) => (
        <div key={k} style={{ position: "absolute", left: 120 + k * 80, top: 430, width: 44, height: 44, borderRadius: 22, background: `rgba(249,115,22,${0.3 + 0.6 * Math.max(0, t - 0.6) * 2})`, boxShadow: "0 0 30px #f97316" }} />
      ))}
      <div style={{ position: "absolute", left: 24, top: 20, fontSize: 24, fontWeight: 800, letterSpacing: 2 }}>CAMERA LÒNG BÀN TAY</div>
      <div style={{ position: "absolute", left: 24, bottom: 20, fontSize: 20, color: "#fdba74", fontWeight: 700 }}>● cảm biến xúc giác</div>
    </div>
  );
};

const Command: React.FC<{ text: string; frame: number; fps: number }> = ({ text, frame, fps }) => {
  const n = Math.floor(interpolate(frame, [12, 12 + text.length * 1.6], [0, text.length], clamp));
  const p = pop(frame, 6, fps);
  return (
    <div style={{ position: "absolute", left: 120, top: 150, padding: "26px 34px", borderRadius: 26, fontSize: 44, fontWeight: 700, maxWidth: 900, opacity: p, transform: `translateY(${(1 - p) * 20}px)`, ...glass }}>
      <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 3, color: "#7dd3fc", marginBottom: 10 }}>🎙 YÊU CẦU</div>
      “{text.slice(0, n)}
      {n < text.length && <span style={{ opacity: Math.floor(frame / 8) % 2 }}>|</span>}”
    </div>
  );
};

const Timer: React.FC<{ t: number }> = ({ t }) => {
  const s = Math.floor(t * 240);
  return (
    <div style={{ position: "absolute", right: 80, top: 130, padding: "18px 30px", borderRadius: 20, ...glass, textAlign: "center" }}>
      <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 3, color: "#94a3b8" }}>TỰ CHỦ TRONG BÀI THỬ</div>
      <div style={{ fontSize: 86, fontWeight: 800, fontVariantNumeric: "tabular-nums", color: "#38bdf8" }}>{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</div>
    </div>
  );
};

const Scores: React.FC<{ t: number }> = ({ t }) => (
  <>
    {[[520, -12, "#fb7185"], [960, 35, "#fde68a"], [1400, 100, "#4ade80"]].map(([x, s, c], k) => (
      <div key={k} style={{ position: "absolute", left: (x as number) - 110, top: 190, width: 220, textAlign: "center", padding: "12px 0", borderRadius: 14, ...glass }}>
        <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 3, color: "#94a3b8" }}>ĐIỂM THƯỞNG</div>
        <div style={{ fontSize: 56, fontWeight: 800, color: c as string }}>{Math.round((s as number) * Math.min(1, t * 1.6))}</div>
      </div>
    ))}
  </>
);

const Teleop: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ position: "absolute", right: 80, top: 150, width: 560, padding: 26, borderRadius: 22, ...glass }}>
    <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 3, color: "#fbbf24" }}>◉ CHẾ ĐỘ HỖ TRỢ TỪ XA</div>
    <div style={{ fontSize: 34, fontWeight: 700, marginTop: 10 }}>Chuyên gia điều khiển giúp robot hoàn thành việc mới</div>
    <div style={{ height: 8, borderRadius: 4, background: "#1e293b", marginTop: 18 }}>
      <div style={{ height: 8, borderRadius: 4, width: `${(frame * 1.3) % 100}%`, background: "#fbbf24" }} />
    </div>
  </div>
);

const VnTimeline: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => (
  <div style={{ position: "absolute", right: 90, top: 230, display: "flex", flexDirection: "column", gap: 22 }}>
    {[["MOTION 1", "Thế hệ đầu"], ["MOTION 2", "CES 2026 · Las Vegas"], ["MINIMOTION", "Robot nhỏ gọn · 2026"]].map(([a, b], k) => {
      const p = pop(frame, 20 + k * 40, fps);
      return (
        <div key={k} style={{ display: "flex", alignItems: "center", gap: 20, opacity: p, transform: `translateX(${(1 - p) * 40}px)` }}>
          <div style={{ width: 22, height: 22, borderRadius: 11, background: "#ef4444", boxShadow: "0 0 20px #ef4444" }} />
          <div style={{ padding: "16px 26px", borderRadius: 16, minWidth: 420, ...glass }}>
            <div style={{ fontSize: 38, fontWeight: 800 }}>{a}</div>
            <div style={{ fontSize: 24, color: "#cbd5e1", fontWeight: 600 }}>{b}</div>
          </div>
        </div>
      );
    })}
  </div>
);

const Compute: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ position: "absolute", left: 70, top: 150, width: 640, height: 640, borderRadius: 22, padding: 26, overflow: "hidden", fontFamily: "monospace", fontSize: 26, color: "#86efac", ...glass }}>
    <div style={{ fontFamily: "inherit", fontWeight: 800, color: "#e2e8f0", fontSize: 24, letterSpacing: 2, marginBottom: 12 }}>MÁY TÍNH · 0,001 GIÂY</div>
    {Array.from({ length: 15 }, (_, k) => {
      const a = Math.floor(random(`ca${k}${Math.floor(frame / 3)}`) * 9e6), b = Math.floor(random(`cb${k}${Math.floor(frame / 3)}`) * 9e3);
      return <div key={k}>{a.toLocaleString("de-DE")} × {b} = {(a * b).toLocaleString("de-DE")}</div>;
    })}
  </div>
);

const Moravec: React.FC<{ t: number }> = ({ t }) => {
  const flip = interpolate(t, [0.35, 0.65], [0, 1], clamp);
  const rows: [string, number, number][] = [["Nhân số lớn", 0.9, 0.08], ["Chơi cờ vua", 0.85, 0.15], ["Cầm quả trứng", 0.15, 0.85], ["Gấp áo", 0.1, 0.92], ["Đi trên sàn trơn", 0.12, 0.9]];
  return (
    <div style={{ position: "absolute", left: 220, right: 220, top: 230, padding: 36, borderRadius: 26, ...glass }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, fontWeight: 800, letterSpacing: 3, color: "#94a3b8", marginBottom: 18 }}>
        <span>KỸ NĂNG</span>
        <span>{flip < 0.5 ? "ĐỘ KHÓ VỚI CON NGƯỜI" : "ĐỘ KHÓ VỚI MÁY"}</span>
      </div>
      {rows.map(([n, hu, ma], k) => {
        const v = hu + (ma - hu) * flip;
        return (
          <div key={k} style={{ display: "flex", alignItems: "center", gap: 24, margin: "16px 0" }}>
            <div style={{ width: 360, fontSize: 36, fontWeight: 700 }}>{n}</div>
            <div style={{ flex: 1, height: 26, borderRadius: 13, background: "#1e293b" }}>
              <div style={{ width: `${v * 100}%`, height: 26, borderRadius: 13, background: v > 0.5 ? "linear-gradient(90deg,#f97316,#ef4444)" : "linear-gradient(90deg,#22c55e,#38bdf8)" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const BatteryBar: React.FC<{ t: number }> = ({ t }) => {
  const lv = Math.max(0.06, 1 - t * 1.1);
  return (
    <div style={{ position: "absolute", right: 90, top: 140, display: "flex", alignItems: "center", gap: 18, padding: "18px 26px", borderRadius: 18, ...glass }}>
      <div style={{ width: 200, height: 70, borderRadius: 12, border: "4px solid #e2e8f0", padding: 6, position: "relative" }}>
        <div style={{ width: `${lv * 100}%`, height: "100%", borderRadius: 6, background: lv > 0.3 ? "#22c55e" : "#ef4444" }} />
        <div style={{ position: "absolute", right: -16, top: 18, width: 10, height: 26, borderRadius: 3, background: "#e2e8f0" }} />
      </div>
      <div style={{ fontSize: 52, fontWeight: 800, color: lv > 0.3 ? "#22c55e" : "#ef4444", fontVariantNumeric: "tabular-nums" }}>{Math.round(lv * 100)}%</div>
    </div>
  );
};

const Privacy: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => (
  <div style={{ position: "absolute", right: 90, top: 200, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
    {[["🔒", "Dữ liệu camera lưu ở đâu?"], ["⚖️", "Ai chịu trách nhiệm?"], ["🛡️", "Tiêu chuẩn an toàn"], ["👁️", "Quyền riêng tư"]].map(([i, l], k) => {
      const p = pop(frame, 20 + k * 28, fps);
      return (
        <div key={k} style={{ width: 300, padding: "22px 24px", borderRadius: 18, opacity: p, transform: `scale(${0.9 + 0.1 * p})`, ...glass }}>
          <div style={{ fontSize: 54 }}>{i}</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{l}</div>
        </div>
      );
    })}
  </div>
);

const Outro: React.FC<{ frame: number; fps: number; accent: string }> = ({ frame, fps, accent }) => {
  const p = pop(frame, 30, fps, 16);
  const q = pop(frame, 90, fps);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
        <div style={{ fontSize: 40, fontWeight: 700, color: "#e2e8f0" }}>Bạn muốn robot giúp mình việc gì đầu tiên?</div>
        <div style={{ fontSize: 110, fontWeight: 800, letterSpacing: 4, marginTop: 20, textShadow: `0 0 50px ${accent}88, 0 10px 40px rgba(0,0,0,0.8)` }}>HIỂU BIẾT CÔNG NGHỆ</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center", opacity: q, transform: `scale(${q})` }}>
        <span style={{ display: "inline-block", padding: "22px 54px", borderRadius: 999, background: "#ef4444", fontSize: 44, fontWeight: 800, boxShadow: "0 10px 40px rgba(239,68,68,0.5)" }}>ĐĂNG KÝ KÊNH</span>
      </div>
    </AbsoluteFill>
  );
};

export { neon };

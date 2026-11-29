/**
 * "AI Dream Factory" world (scene `lab`) — a cinematic low-poly lab instead of the
 * hexagon-path layout. A diffusion chamber stands in the middle of a round hall;
 * work zones (data archive, prompt console, inspection bench) sit around it.
 * Each segment picks a camera *shot* (macro, fly-through, orbit, push-in, dolly-out,
 * crane) and a canvas state (noise → picture), so every beat looks different.
 */
import React, { useContext, useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Sfx } from "./Sfx";
import { C, TimelineCtx, clamp, pop, wordFrame, type SceneProps } from "./helpers";
import { Box, Glow, Label3D, RBox, Tube, canvasTex, mat, neon, roundedBoxGeo, type V3 } from "./techKit";
import { Cable, Catwalk, Drone, LabPostFX, MirrorFloor, RobotArm, Truss, WallPillars, floorBump, graphTex, metal } from "./techLabDetail";
import { CameraSync } from "./tech";
import { LAB_MODELS, Model, useAssets, type Assets } from "./techAssets";

// ----------------------------------------------------------------- pictures ---
type Pic = { kind: "sunset" | "ocean" | "forest" | "city" | "flower" | "cat" | "desert" | "snow"; sun?: number; hue?: number; cat?: number };

/** Paints a small stylised scene; used for the generated art and training photos. */
const paint = (g: CanvasRenderingContext2D, w: number, h: number, p: Pic) => {
  const sky: Record<string, [string, string]> = {
    sunset: ["#2b1055", "#ff8a5c"], ocean: ["#0ea5e9", "#bae6fd"], forest: ["#14532d", "#86efac"], city: ["#020617", "#312e81"],
    flower: ["#fdf2f8", "#fbcfe8"], cat: ["#fef3c7", "#fde68a"], desert: ["#f59e0b", "#fde68a"], snow: ["#1e3a8a", "#bfdbfe"],
  };
  const [a, b] = sky[p.kind];
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, a);
  gr.addColorStop(1, b);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  if (p.hue) g.filter = `hue-rotate(${p.hue}deg)`;
  const sx = (p.sun ?? 0.68) * w;
  if (["sunset", "ocean", "desert", "snow"].includes(p.kind)) {
    const sg = g.createRadialGradient(sx, h * 0.42, 0, sx, h * 0.42, w * 0.3);
    sg.addColorStop(0, "rgba(255,240,180,1)");
    sg.addColorStop(0.25, "rgba(255,210,120,0.9)");
    sg.addColorStop(1, "rgba(255,160,90,0)");
    g.fillStyle = sg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff4c2";
    g.beginPath();
    g.arc(sx, h * 0.42, w * 0.08, 0, Math.PI * 2);
    g.fill();
  }
  const ridge = (y0: number, amp: number, col: string, seed: number) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 24) g.lineTo(x, h * y0 - Math.abs(Math.sin(x / w * 5.3 + seed) + Math.sin(x / w * 11 + seed * 2) * 0.4) * h * amp);
    g.lineTo(w, h);
    g.fill();
  };
  if (p.kind === "sunset" || p.kind === "snow") {
    ridge(0.62, 0.16, p.kind === "snow" ? "#e0f2fe" : "#7c3aed", 1);
    ridge(0.72, 0.12, p.kind === "snow" ? "#93c5fd" : "#4c1d95", 2.5);
    // lake with reflection stripes
    g.fillStyle = p.kind === "snow" ? "#1e40af" : "#3b0764";
    g.fillRect(0, h * 0.8, w, h * 0.2);
    g.fillStyle = "rgba(255,220,150,0.7)";
    for (let k = 0; k < 5; k++) g.fillRect(sx - w * (0.08 - k * 0.012), h * (0.83 + k * 0.03), w * (0.16 - k * 0.024), h * 0.012);
  }
  if (p.kind === "ocean") {
    g.fillStyle = "#0369a1";
    g.fillRect(0, h * 0.6, w, h * 0.4);
    g.strokeStyle = "rgba(255,255,255,0.6)";
    g.lineWidth = h * 0.012;
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      for (let x = 0; x <= w; x += 4) g.lineTo(x, h * (0.66 + k * 0.07) + Math.sin(x / w * 18 + k) * h * 0.01);
      g.stroke();
    }
    g.fillStyle = "#fde68a";
    g.fillRect(0, h * 0.9, w, h * 0.1);
  }
  if (p.kind === "forest") {
    for (let k = 0; k < 9; k++) {
      const x = (k / 8) * w, s = h * (0.22 + random(`tr${k}`) * 0.18);
      g.fillStyle = k % 2 ? "#166534" : "#15803d";
      g.beginPath();
      g.moveTo(x, h * 0.85 - s);
      g.lineTo(x - s * 0.35, h * 0.85);
      g.lineTo(x + s * 0.35, h * 0.85);
      g.fill();
    }
    g.fillStyle = "#3f6212";
    g.fillRect(0, h * 0.85, w, h * 0.15);
  }
  if (p.kind === "city") {
    for (let k = 0; k < 10; k++) {
      const bw = w / 10, bh = h * (0.25 + random(`cb${k}`) * 0.45);
      g.fillStyle = k % 2 ? "#1e1b4b" : "#312e81";
      g.fillRect(k * bw, h - bh, bw - 2, bh);
      g.fillStyle = "#fde047";
      for (let y = h - bh + 6; y < h - 6; y += 10) for (let x = k * bw + 4; x < k * bw + bw - 6; x += 8) if (random(`cw${k}${x}${y}`) < 0.4) g.fillRect(x, y, 3, 4);
    }
    g.fillStyle = "#e0e7ff";
    g.beginPath();
    g.arc(w * 0.78, h * 0.18, w * 0.06, 0, Math.PI * 2);
    g.fill();
  }
  if (p.kind === "flower") {
    g.fillStyle = "#16a34a";
    g.fillRect(w * 0.48, h * 0.45, w * 0.04, h * 0.55);
    for (let k = 0; k < 8; k++) {
      const a2 = (k / 8) * Math.PI * 2;
      g.fillStyle = "#ec4899";
      g.beginPath();
      g.ellipse(w / 2 + Math.cos(a2) * w * 0.13, h * 0.38 + Math.sin(a2) * w * 0.13, w * 0.1, w * 0.06, a2, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#facc15";
    g.beginPath();
    g.arc(w / 2, h * 0.38, w * 0.08, 0, Math.PI * 2);
    g.fill();
  }
  if (p.kind === "desert") {
    ridge(0.75, 0.1, "#d97706", 3);
    ridge(0.88, 0.06, "#b45309", 5);
    g.fillStyle = "#166534";
    g.fillRect(w * 0.2, h * 0.55, w * 0.05, h * 0.3);
    g.fillRect(w * 0.14, h * 0.62, w * 0.17, h * 0.03);
  }
  if (p.kind === "cat" || p.kind === "sunset") {
    // cat silhouette sitting on a rock
    const cx = (p.cat ?? (p.kind === "cat" ? 0.5 : 0.3)) * w, base = p.kind === "cat" ? h * 0.92 : h * 0.8;
    const s = p.kind === "cat" ? w * 0.5 : w * 0.22;
    g.fillStyle = p.kind === "cat" ? "#78350f" : "#0b0718";
    if (p.kind === "sunset") {
      g.beginPath();
      g.ellipse(cx, base, s * 0.7, s * 0.22, 0, Math.PI, 0);
      g.fill();
    }
    const by = base - s * 0.15;
    g.beginPath();
    g.ellipse(cx, by - s * 0.3, s * 0.32, s * 0.4, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(cx, by - s * 0.82, s * 0.22, 0, Math.PI * 2);
    g.fill();
    [-1, 1].forEach((k) => {
      g.beginPath();
      g.moveTo(cx + k * s * 0.2, by - s * 0.92);
      g.lineTo(cx + k * s * 0.12, by - s * 1.18);
      g.lineTo(cx + k * s * 0.03, by - s * 0.98);
      g.fill();
    });
    g.lineWidth = s * 0.08;
    g.strokeStyle = g.fillStyle as string;
    g.beginPath();
    g.moveTo(cx + s * 0.28, by - s * 0.05);
    g.quadraticCurveTo(cx + s * 0.7, by - s * 0.1, cx + s * 0.55, by - s * 0.55);
    g.stroke();
    if (p.kind === "cat") {
      g.fillStyle = "#4ade80";
      [-1, 1].forEach((k) => {
        g.beginPath();
        g.arc(cx + k * s * 0.08, by - s * 0.85, s * 0.035, 0, Math.PI * 2);
        g.fill();
      });
    }
  }
  g.filter = "none";
};

const GRID = 56;
const pixCache = new Map<string, Float32Array>();
/** Downsampled RGB of a painted picture, linear colour, GRID×GRID (row 0 = top). */
const picPixels = (p: Pic) => {
  const key = JSON.stringify(p);
  if (!pixCache.has(key)) {
    const big = document.createElement("canvas");
    big.width = big.height = 400;
    paint(big.getContext("2d")!, 400, 400, p);
    const sm = document.createElement("canvas");
    sm.width = sm.height = GRID;
    const g = sm.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(big, 0, 0, GRID, GRID);
    const d = g.getImageData(0, 0, GRID, GRID).data;
    const out = new Float32Array(GRID * GRID * 3);
    const c = new THREE.Color();
    for (let k = 0; k < GRID * GRID; k++) {
      c.setRGB(d[k * 4] / 255, d[k * 4 + 1] / 255, d[k * 4 + 2] / 255, THREE.SRGBColorSpace);
      out[k * 3] = c.r;
      out[k * 3 + 1] = c.g;
      out[k * 3 + 2] = c.b;
    }
    pixCache.set(key, out);
  }
  return pixCache.get(key)!;
};

const photoTex = (p: Pic, caption: string) =>
  canvasTex(`labphoto-${JSON.stringify(p)}-${caption}`, (g, w, h) => {
    g.fillStyle = "#f8fafc";
    g.fillRect(0, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(12, 12, w - 24, h - 64);
    g.clip();
    g.translate(12, 12);
    paint(g, w - 24, h - 64, p);
    g.restore();
    g.fillStyle = "#0f172a";
    g.font = "700 30px 'Be Vietnam Pro', Arial";
    g.textAlign = "center";
    g.fillText(caption, w / 2, h - 18);
  }, 256, 300);

const MAIN: Pic = { kind: "sunset" };
const VARIANTS: Pic[] = [{ kind: "sunset", sun: 0.3, cat: 0.7 }, { kind: "sunset", sun: 0.52, hue: 140, cat: 0.25 }, { kind: "sunset", sun: 0.8, hue: -50, cat: 0.42 }];
const TRAIN: [Pic, string][] = [
  [{ kind: "cat" }, "con mèo"], [{ kind: "ocean" }, "biển xanh"], [{ kind: "forest" }, "rừng thông"], [{ kind: "city" }, "phố đêm"],
  [{ kind: "flower" }, "bông hoa"], [{ kind: "desert" }, "sa mạc"], [{ kind: "snow" }, "núi tuyết"], [{ kind: "sunset", cat: 0.6 }, "hoàng hôn"],
];

// ----------------------------------------------------------------- canvas -----
/**
 * The diffusion canvas: GRID×GRID rounded voxels. t=0 → coloured static that
 * boils every few frames and floats out of plane; t=1 → the clean picture.
 */
const VoxelCanvas: React.FC<{ t: number; f: number; pic?: Pic; size?: number; mark?: number }> = ({ t, f, pic = MAIN, size = 2.0, mark = 0 }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(roundedBoxGeo(1, 1, 1, 0.12), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05, emissive: "#ffffff", emissiveIntensity: 0.0 }), GRID * GRID);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(GRID * GRID * 3), 3);
    m.castShadow = true;
    return m;
  }, []);
  const glowMesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.85 }), GRID * GRID);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(GRID * GRID * 3), 3);
    return m;
  }, []);
  const px = picPixels(pic);
  const s = size / GRID;
  const dummy = new THREE.Object3D();
  const fk = Math.floor(f / 3);
  const c = new THREE.Color();
  const n = new THREE.Color();
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      const k = y * GRID + x;
      // each voxel "settles" at its own moment so the picture emerges unevenly
      const local = Math.min(1, Math.max(0, (t - random(`thr${k}`) * 0.35) / 0.65));
      const e = local * local * (3 - 2 * local);
      n.setHSL(random(`nh${k}-${fk}`), 0.75, 0.25 + random(`nl${k}-${fk}`) * 0.55);
      c.setRGB(px[k * 3], px[k * 3 + 1], px[k * 3 + 2]).lerp(n, 1 - e);
      const z = (1 - e) * (random(`nz${k}-${fk}`) - 0.3) * 0.45;
      dummy.position.set((x - GRID / 2 + 0.5) * s, (GRID / 2 - y - 0.5) * s, z);
      const sc = s * (0.9 - (1 - e) * 0.15 * random(`ns${k}`));
      dummy.scale.set(sc, sc, s * (0.6 + (1 - e) * 1.2));
      dummy.rotation.set((1 - e) * (random(`rx${k}-${fk}`) - 0.5) * 0.8, (1 - e) * (random(`ry${k}-${fk}`) - 0.5) * 0.8, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);
      mesh.setColorAt(k, c);
      // invisible watermark: a sparse pattern of voxels lights up when `mark` > 0
      const wm = (x * 7 + y * 13) % 11 === 0 && random(`wm${k}`) < 0.8;
      dummy.position.z += s * 0.35 + z * 0.0;
      dummy.rotation.set(0, 0, 0);
      const ms = wm ? mark * s * 0.9 : 0;
      dummy.scale.set(ms + 1e-5, ms + 1e-5, 1);
      dummy.position.set((x - GRID / 2 + 0.5) * s, (GRID / 2 - y - 0.5) * s, s * 0.32 + 0.002);
      dummy.updateMatrix();
      glowMesh.setMatrixAt(k, dummy.matrix);
      glowMesh.setColorAt(k, c.set("#5eead4").multiplyScalar(1.6 + Math.sin(f * 0.2 + k) * 0.6));
    }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor!.needsUpdate = true;
  glowMesh.instanceMatrix.needsUpdate = true;
  glowMesh.instanceColor!.needsUpdate = true;
  return (
    <group>
      <primitive object={mesh} />
      <primitive object={glowMesh} />
    </group>
  );
};

const hazardTex = () => {
  const t = canvasTex("hazard", (g, w, h) => {
    g.fillStyle = "#facc15";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#111827";
    for (let x = -h; x < w; x += 48) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 24, h);
      g.lineTo(x + 24 + h, 0);
      g.lineTo(x + h, 0);
      g.fill();
    }
  }, 512, 32);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(8, 1);
  return t;
};

const counterTex = (step: number, total: number) =>
  canvasTex(`labstep-${step}-${total}`, (g, w, h) => {
    g.fillStyle = "#020617";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#5eead4";
    g.font = "800 52px 'Be Vietnam Pro', Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(`BƯỚC ${String(step).padStart(2, "0")} / ${total}`, w / 2, h * 0.42);
    g.fillStyle = "rgba(94,234,212,0.2)";
    g.fillRect(24, h * 0.8, w - 48, 8);
    g.fillStyle = "#5eead4";
    g.fillRect(24, h * 0.8, (w - 48) * (step / total), 8);
  }, 512, 96);

/** Central diffusion chamber: octagonal pedestal, metal frame, glass, header display. */
const Chamber: React.FC<{ f: number; t: number; mark: number; accent: string; scan: number }> = ({ f, t, mark, accent, scan }) => {
  const step = Math.round(t * 30);
  return (
    <group>
      {/* pedestal: stacked octagons with chamfers, vents, bolts, LED ring */}
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[1.85, 2.0, 0.24, 8]} />
        {metal("#1a2030", { rep: 2 })}
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[1.6, 1.72, 0.14, 8]} />
        {metal("#262e42", { rep: 2 })}
      </mesh>
      <mesh position={[0, 0.375, 0]} rotation={[Math.PI / 2, 0, Math.PI / 8]}>
        <torusGeometry args={[1.62, 0.018, 6, 8]} />
        {neon(accent, 2.2)}
      </mesh>
      {Array.from({ length: 8 }, (_, k) => {
        const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <group key={k} rotation={[0, a, 0]}>
            {/* vents on each face */}
            {[0, 1, 2].map((v) => (
              <Box key={v} p={[0, 0.07 + v * 0.05, 1.83]} s={[0.55, 0.018, 0.03]} c="#0b0f19" m={0.4} />
            ))}
            {/* bolts */}
            <mesh position={[0.5, 0.385, 1.42]} rotation={[0, 0, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.03, 6]} />
              {mat("#94a3b8", { metalness: 0.9, roughness: 0.2 })}
            </mesh>
            <mesh position={[-0.5, 0.385, 1.42]}>
              <cylinderGeometry args={[0.03, 0.03, 0.03, 6]} />
              {mat("#94a3b8", { metalness: 0.9, roughness: 0.2 })}
            </mesh>
            {/* status LED */}
            <mesh position={[0, 0.2, 1.94]}>
              <boxGeometry args={[0.12, 0.03, 0.01]} />
              {neon(k === Math.floor(f / 8) % 8 ? "#ffffff" : accent, k === Math.floor(f / 8) % 8 ? 5 : 1.2)}
            </mesh>
          </group>
        );
      })}
      {/* frame */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => <RBox key={`${sx}${sz}`} p={[sx * 1.18, 1.9, sz * 0.32]} s={[0.1, 3.0, 0.1]} c="#2b3447" rad={0.03} m={0.85} ro={0.25} />),
      )}
      <mesh position={[0, 3.42, 0]} geometry={roundedBoxGeo(3.2, 0.32, 0.86, 0.06)}>
        {metal("#1e2638", { rep: 1.5 })}
      </mesh>
      {Array.from({ length: 10 }, (_, k) => (
        <mesh key={k} position={[-1.5 + (k % 5) * 0.06 + (k < 5 ? 0 : 2.76), 3.42 + (k % 2 ? 0.07 : -0.07), 0.435]}>
          <cylinderGeometry args={[0.018, 0.018, 0.02, 6]} />
          {mat("#9ca3af", { metalness: 0.9, roughness: 0.2 })}
        </mesh>
      ))}
      <mesh position={[0, 0.5, 0]} geometry={roundedBoxGeo(3.1, 0.14, 0.8, 0.04)}>
        {metal("#1e2638", { rep: 1.5 })}
      </mesh>
      {/* side service modules with live graphs, pipes and conduit */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 1.42, 1.95, 0]}>
          <mesh>
            <boxGeometry args={[0.32, 2.2, 0.62]} />
            {metal("#1e2638", { rep: 1 })}
          </mesh>
          <mesh position={[sx * 0.165, 0.45, 0]} rotation={[0, sx * Math.PI / 2, 0]}>
            <planeGeometry args={[0.46, 0.3]} />
            <meshBasicMaterial map={graphTex(sx + 2, Math.floor(f / 6) % 40, sx > 0 ? "#5eead4" : accent)} toneMapped={false} />
          </mesh>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} position={[sx * 0.165, -0.1 - k * 0.1, 0.12]} rotation={[0, sx * Math.PI / 2, 0]}>
              <planeGeometry args={[0.16, 0.035]} />
              {neon(Math.floor(f / 10 + k) % 4 === 0 ? "#22c55e" : "#334155", 1.4)}
            </mesh>
          ))}
          {[-0.2, 0.2].map((z) => (
            <mesh key={z} position={[sx * 0.2, 0, z]}>
              <cylinderGeometry args={[0.045, 0.045, 2.6, 12]} />
              {mat(z > 0 ? "#b45309" : "#94a3b8", { metalness: 0.9, roughness: 0.25 })}
            </mesh>
          ))}
          {[-0.9, 0, 0.9].map((y) => (
            <mesh key={y} position={[sx * 0.2, y, 0]}>
              <boxGeometry args={[0.1, 0.06, 0.52]} />
              {mat("#475569", { metalness: 0.9 })}
            </mesh>
          ))}
        </group>
      ))}
      {/* hazard ring around the pedestal */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.05, 2.3, 64]} />
        <meshStandardMaterial map={hazardTex()} roughness={0.6} />
      </mesh>
      <Cable a={[-0.15, 4.2, 0]} b={[-4.8, 8.4, -5.0]} sag={1.0} r={0.04} />
      <Cable a={[0.15, 4.2, 0]} b={[5.2, 8.4, -4.6]} sag={1.2} r={0.04} />
      {/* header display */}
      <mesh position={[0, 3.42, 0.415]}>
        <planeGeometry args={[1.5, 0.2]} />
        <meshBasicMaterial map={counterTex(step, 30)} toneMapped={false} />
      </mesh>
      <Label3D p={[-1.0, 3.42, 0.415]} text="DIFFUSION" color="#cbd5e1" w={0.5} h={0.12} size={90} />
      {/* top intake pipe */}
      <mesh position={[0, 3.9, 0]}>
        <cylinderGeometry args={[0.18, 0.24, 0.7, 12]} />
        {mat("#2b3447", { metalness: 0.85, roughness: 0.25 })}
      </mesh>
      <mesh position={[0, 3.75, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.26, 0.03, 8, 24]} />
        {neon(accent, 2)}
      </mesh>
      {/* canvas */}
      <group position={[0, 1.95, 0]}>
        <mesh position={[0, 0, -0.12]}>
          <boxGeometry args={[2.16, 2.16, 0.04]} />
          <meshStandardMaterial color="#05070d" metalness={0.5} roughness={0.5} />
        </mesh>
        <VoxelCanvas t={t} f={f} mark={mark} />
        {/* scan line sweeping the picture while denoising */}
        {scan > 0 && (
          <mesh position={[0, 1 - ((f * 0.025) % 1) * 2, 0.2]}>
            <boxGeometry args={[2.1, 0.012, 0.01]} />
            {neon("#ffffff", 3 * scan)}
          </mesh>
        )}
      </group>
      {/* glass front + back panes */}
      {[0.36, -0.36].map((z) => (
        <mesh key={z} position={[0, 1.95, z]}>
          <planeGeometry args={[2.26, 2.9]} />
          <meshPhysicalMaterial color="#cfe8ff" transparent opacity={0.08} roughness={0.05} metalness={0} clearcoat={1} envMapIntensity={2.5} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <pointLight position={[0, 1.9, 1.3]} color="#ffd9b0" intensity={1.1 * t + 0.4} distance={5} decay={1.6} />
    </group>
  );
};

// ----------------------------------------------------------------- zones ------
const ARCHIVE: V3 = [-5.2, 0, -3.6];
const CONSOLE: V3 = [5.0, 0, -3.0];
const BENCH: V3 = [-4.4, 0, 3.2];

/** Data archive: tall racks of photo cards + a vortex of cards streaming to the chamber. */
const Archive: React.FC<{ a: Assets; f: number; flow: number; links: number; accent: string }> = ({ a, f, flow, links, accent }) => (
  <group position={ARCHIVE}>
    {[-2.8, 2.7].map((x, k) => (
      <group key={x} position={[x, 0, -0.9]} rotation={[0, k ? -0.45 : 0.45, 0]}>
        <Model a={a} id="steel_frame_shelves_01" s={0.2} />
        {[0, 1, 2].map((j) => <Model key={j} a={a} id="plastic_crate_01" p={[-0.6 + j * 0.42, 0, 0.75]} r={[0, j * 0.3, 0]} s={1.2} />)}
        <Model a={a} id="plastic_crate_01" p={[-0.4, 0.31, 0.75]} r={[0, 0.5, 0]} s={1.2} />
      </group>
    ))}
    {[-1.4, 0, 1.4].map((x, r) => (
      <group key={r} position={[x, 0, -0.4 - Math.abs(x) * 0.25]} rotation={[0, -x * 0.25, 0]}>
        <mesh position={[0, 2.2, -0.12]}>
          <boxGeometry args={[1.2, 4.4, 0.08]} />
          {metal("#151b29", { rep: 2 })}
        </mesh>
        {[-0.62, 0.62].map((sx) => (
          <group key={sx}>
            <mesh position={[sx, 2.2, 0]}>
              <boxGeometry args={[0.07, 4.5, 0.34]} />
              {metal("#2b3447")}
            </mesh>
            {Array.from({ length: 14 }, (_, j) => (
              <mesh key={j} position={[sx * 1.06, 0.4 + j * 0.3, 0.12]}>
                <boxGeometry args={[0.02, 0.05, 0.02]} />
                {neon(Math.floor(f / 7 + j * 3 + r) % 5 === 0 ? "#22c55e" : "#38bdf8", 1.6)}
              </mesh>
            ))}
          </group>
        ))}
        <RBox p={[0, 4.5, 0.05]} s={[1.36, 0.14, 0.45]} c="#1e2638" rad={0.03} m={0.8} />
        <mesh position={[0, 4.42, 0.2]}>
          <boxGeometry args={[1.1, 0.03, 0.06]} />
          {neon("#fff7ed", 3)}
        </mesh>
        <Cable a={[0.5, 4.6, 0]} b={[0.3 + r, 9, -2]} sag={0.4} r={0.03} n={2} />
        {Array.from({ length: 7 }, (_, row) => (
          <group key={row} position={[0, 0.35 + row * 0.6, 0]}>
            <Box p={[0, -0.04, 0.02]} s={[1.18, 0.03, 0.3]} c="#2b3447" m={0.8} />
            <mesh position={[0, -0.02, 0.17]}>
              <boxGeometry args={[1.18, 0.012, 0.01]} />
              {neon(accent, 0.9)}
            </mesh>
            {Array.from({ length: 5 }, (_, k) => {
              const [pic, cap] = TRAIN[(r * 11 + row * 5 + k) % TRAIN.length];
              return (
                <mesh key={k} position={[-0.44 + k * 0.22, 0.2, 0.04]} rotation={[-0.08, 0, 0]}>
                  <planeGeometry args={[0.19, 0.23]} />
                  <meshStandardMaterial map={photoTex(pic, cap)} emissiveMap={photoTex(pic, cap)} emissive="#ffffff" emissiveIntensity={0.22} roughness={0.5} />
                </mesh>
              );
            })}
          </group>
        ))}
      </group>
    ))}
    {/* cards spiralling out of the archive toward the chamber intake */}
    {flow > 0 &&
      Array.from({ length: 22 }, (_, i) => {
        const tt = (f * 0.006 + i / 22) % 1;
        const from = new THREE.Vector3(0, 1.2 + (i % 5) * 0.6, 0.5);
        const to = new THREE.Vector3(-ARCHIVE[0], 4.1, -ARCHIVE[2]);
        const mid = new THREE.Vector3(1.5, 5.2, -0.2);
        const q = new THREE.QuadraticBezierCurve3(from, mid, to).getPoint(tt);
        const sw = Math.sin(tt * Math.PI * 4 + i) * 0.35 * (1 - tt);
        const [pic, cap] = TRAIN[i % TRAIN.length];
        return (
          <mesh key={i} position={[q.x + sw, q.y, q.z]} rotation={[Math.sin(i + f * 0.03) * 0.4, f * 0.02 + i, 0]} scale={(1 - tt * 0.75) * flow}>
            <planeGeometry args={[0.42, 0.5]} />
            <meshStandardMaterial map={photoTex(pic, cap)} emissiveMap={photoTex(pic, cap)} emissive="#ffffff" emissiveIntensity={0.3} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    {/* text ↔ image links: caption chips tethered to their photos */}
    {links > 0 && (
      <group position={[0.2, 2.4, 1.3]} scale={links}>
        {TRAIN.slice(0, 3).map(([pic, cap], k) => {
          const y = 0.9 - k * 0.85;
          return (
            <group key={k}>
              <mesh position={[-0.75, y, 0]} rotation={[0, 0.3, 0]}>
                <planeGeometry args={[0.62, 0.72]} />
                <meshStandardMaterial map={photoTex(pic, cap)} emissiveMap={photoTex(pic, cap)} emissive="#ffffff" emissiveIntensity={0.35} side={THREE.DoubleSide} />
              </mesh>
              <group position={[0.85, y, 0.1]} rotation={[0, -0.25, 0]}>
                <RBox s={[0.72, 0.22, 0.05]} c="#f8fafc" rad={0.05} />
                <Label3D p={[0, 0, 0.03]} text={`“${cap}”`} color="#0f172a" w={0.68} h={0.18} size={90} />
              </group>
              <Tube pts={[[-0.42, y, 0.05], [0.1, y + 0.08 * Math.sin(f * 0.1 + k), 0.12], [0.48, y, 0.12]]} c={accent} r={0.012} ei={2.4} seg={16} />
            </group>
          );
        })}
      </group>
    )}
    <pointLight position={[1.5, 6.5, 3]} intensity={6} distance={14} decay={1.6} color="#bae6fd" />
  </group>
);

const promptTex = (full: string, n: number) =>
  canvasTex(`labprompt-${full}-${n}`, (g, w, h) => {
    g.fillStyle = "#0b1222";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#1e293b";
    g.fillRect(0, 0, w, 54);
    ["#ef4444", "#f59e0b", "#22c55e"].forEach((c, k) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(30 + k * 30, 27, 9, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = "#94a3b8";
    g.font = "600 26px 'Be Vietnam Pro', Arial";
    g.fillText("Câu lệnh (prompt)", 130, 36);
    g.fillStyle = "#f8fafc";
    g.font = "700 46px 'Be Vietnam Pro', Arial";
    const shown = full.slice(0, n);
    const words = shown.split(" ");
    let line = "", y = 130;
    for (const wd of words) {
      if (g.measureText(line + wd).width > w - 70) {
        g.fillText(line, 34, y);
        line = "";
        y += 60;
      }
      line += wd + " ";
    }
    g.fillText(line + (n < full.length ? "▍" : ""), 34, y);
    g.fillStyle = "#5eead4";
    g.font = "600 24px monospace";
    if (n >= full.length) g.fillText("→ [0.12, -0.87, 0.44, 0.91, -0.06, …]", 34, h - 30);
  }, 512, 300);

/** Prompt console: desk + angled screen; words lift off as chips and become number columns. */
const PROMPT1 = "Con mèo ngắm hoàng hôn trên núi";
const PROMPT2 = "Một con mèo, lông cam, trên sân thượng, Tokyo về đêm";
const Console: React.FC<{ a: Assets; f: number; lf: number; on: number; accent: string; mode?: string; typeStart?: number }> = ({ a, f, lf, on, accent, mode, typeStart = 110 }) => {
  const detail = mode === "detail";
  const full = detail ? PROMPT2 : PROMPT1;
  const base = detail ? 11 : 0;
  const tStart = detail ? typeStart : 0;
  const typed = on > 0 ? Math.min(full.length, lf < tStart ? base : base + Math.floor((lf - tStart) / 2)) : full.length;
  const chipStart = detail ? tStart + (full.length - base) * 2 + 6 : 50;
  const words = detail ? ["lông cam", "sân thượng", "Tokyo đêm"] : ["con mèo", "hoàng hôn", "núi"];
  return (
    <group position={CONSOLE} rotation={[0, -0.55, 0]}>
      {/* desk (Poly Haven metal_office_desk, scaled to the 0.86 m work height) */}
      <Model a={a} id="metal_office_desk" s={[1.15, 1.09, 1.0]} />
      <Model a={a} id="classic_laptop" p={[-0.85, 0.86, 0.12]} r={[0, 0.35, 0]} s={0.75} />
      {/* keyboard */}
      <RBox p={[0, 0.885, 0.2]} s={[1.0, 0.04, 0.32]} c="#0f141f" rad={0.015} />
      {Array.from({ length: 30 }, (_, k) => (
        <Box key={k} p={[-0.43 + (k % 10) * 0.095, 0.912, 0.1 + Math.floor(k / 10) * 0.095]} s={[0.075, 0.018, 0.075]} c={on > 0 && Math.floor(lf / 2) % 30 === k && typed < full.length && lf >= tStart ? accent : "#334155"} e={on > 0 && Math.floor(lf / 2) % 30 === k && typed < full.length && lf >= tStart ? accent : undefined} ei={1.5} />
      ))}
      {/* angled screen */}
      <group position={[0, 1.55, -0.25]} rotation={[-0.18, 0, 0]}>
        <RBox s={[1.95, 1.18, 0.06]} c="#0f141f" rad={0.03} m={0.6} />
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[1.85, 1.08]} />
          <meshBasicMaterial map={promptTex(full, typed)} toneMapped={false} />
        </mesh>
      </group>
      <Box p={[0, 0.95, -0.3]} s={[0.08, 0.3, 0.08]} c="#2b3447" m={0.8} />
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 1.25, 1.45, -0.1]} rotation={[-0.12, -sx * 0.45, 0]}>
          <RBox s={[0.62, 0.42, 0.04]} c="#0f141f" rad={0.02} m={0.6} />
          <mesh position={[0, 0, 0.025]}>
            <planeGeometry args={[0.56, 0.36]} />
            <meshBasicMaterial map={graphTex(sx * 3 + 5, Math.floor(f / 6) % 40, sx > 0 ? "#facc15" : "#5eead4")} toneMapped={false} />
          </mesh>
          <Box p={[0, -0.4, -0.05]} s={[0.04, 0.4, 0.04]} c="#2b3447" m={0.8} />
        </group>
      ))}
      <group position={[0.75, 0.86, 0.25]}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.05, 0.045, 0.12, 16]} />
          {mat("#f8fafc", { roughness: 0.3 })}
        </mesh>
        <mesh position={[0.06, 0.06, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.03, 0.01, 6, 12, Math.PI]} />
          {mat("#f8fafc")}
        </mesh>
      </group>
      {/* chair */}
      <Model a={a} id="modern_arm_chair_01" p={[0.1, 0, 1.15]} r={[0, Math.PI + 0.25, 0]} />
      {/* word chips rising and turning into vectors */}
      {on > 0 &&
        words.map((w, k) => {
          const tt = Math.min(1, Math.max(0, (lf - chipStart - k * 14) / 60));
          const e = Easing.inOut(Easing.cubic)(tt);
          const y = 2.35 + e * 0.25;
          return (
            <group key={k} position={[-0.62 + k * 0.62, y, 0.15]} scale={on * 0.85}>
              <group scale={1 - e * 0.3}>
                <RBox s={[0.66, 0.22, 0.07]} c={["#facc15", "#fb923c", "#a78bfa"][k]} e={["#facc15", "#fb923c", "#a78bfa"][k]} ei={0.5} rad={0.06} />
                <Label3D p={[0, 0, 0.04]} text={w} color="#0b1020" w={0.6} h={0.17} size={100} />
              </group>
              {/* number column grows under the chip */}
              {Array.from({ length: 6 }, (_, j) => (
                <Label3D key={j} p={[0, 0.24 + j * 0.12, 0.05]} text={(Math.sin(k * 7 + j * 3.1) * 0.99).toFixed(2)} color={accent} w={0.36} h={0.1} size={110} o={Math.min(1, Math.max(0, e * 6 - j * 0.6))} />
              ))}
            </group>
          );
        })}
      <pointLight position={[0, 5.5, 2.5]} intensity={13} distance={12} decay={1.6} color="#fde68a" />
    </group>
  );
};

const signTex = () =>
  canvasTex("labsign", (g, w, h) => {
    g.fillStyle = "#fef3c7";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#7c2d12";
    g.font = "900 120px 'Be Vietnam Pro', Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    "CAFÉ".split("").forEach((ch, k) => {
      g.save();
      g.translate(w * (0.2 + k * 0.2), h / 2 + Math.sin(k * 2) * 18);
      g.rotate((k % 2 ? 1 : -1) * 0.35);
      g.scale(1, k === 2 ? -1 : 1 + k * 0.15);
      g.fillText(k === 1 ? "Ꭿ" : k === 3 ? "Ǝ" : ch, 0, 0);
      g.restore();
    });
  }, 512, 220);

/** Inspection bench: magnifier sweeps a 6-finger hand, a warped sign and a wrong shadow. */
const Bench: React.FC<{ a: Assets; f: number; lf: number; on: number; accent: string }> = ({ a, f, lf, on, accent }) => {
  const items: V3[] = [[-0.75, 1.05, 0], [0, 1.05, 0.05], [0.75, 1.05, 0]];
  const seg = Math.min(2, Math.floor(lf / 75));
  const k = Math.min(1, (lf % 75) / 25);
  const prev = items[Math.max(0, seg - 1)];
  const cur = items[seg];
  const lensP: V3 = on > 0 ? [prev[0] + (cur[0] - prev[0]) * (seg ? Easing.inOut(Easing.cubic)(k) : 1), 1.75, 0.45] : [0, 1.9, 0.45];
  return (
    <group position={BENCH} rotation={[0, 0.6, 0]}>
      <RBox p={[0, 0.78, 0]} s={[2.4, 0.08, 1.0]} c="#3b2a1e" rad={0.03} ro={0.55} />
      <RBox p={[0, 0.4, 0]} s={[2.2, 0.72, 0.85]} c="#151b29" rad={0.04} m={0.5} />
      <mesh position={[0, 0.78, 0.505]}>
        <boxGeometry args={[2.4, 0.012, 0.01]} />
        {neon("#fb923c", 1.2)}
      </mesh>
      {/* bench clutter (Poly Haven) */}
      <Model a={a} id="desk_lamp_arm_01" p={[1.0, 0.82, -0.3]} r={[0, -0.6, 0]} s={1.1} />
      <Model a={a} id="industrial_microscope" p={[-1.02, 0.82, -0.22]} r={[0, 0.5, 0]} s={1.15} />
      <Model a={a} id="retro_multimeter" p={[0.42, 0.82, -0.36]} r={[0, -0.3, 0]} />
      <Model a={a} id="circuit_board" p={[-0.42, 0.83, -0.32]} r={[0, 0.2, 0]} s={0.8} />
      <pointLight position={[1.05, 1.55, 0.0]} intensity={2.5} distance={3} decay={1.6} color="#fff1d6" />
      {/* 1. hand with six fingers */}
      <group position={items[0]} rotation={[0, 0.2, 0]} scale={0.6}>
        <RBox p={[0, 0, 0]} s={[0.6, 0.62, 0.2]} c="#f1c27d" rad={0.09} ro={0.65} />
        {Array.from({ length: 6 }, (_, j) => {
          const h = [0.32, 0.44, 0.48, 0.45, 0.38, 0.3][j];
          return (
            <mesh key={j} position={[-0.27 + j * 0.108, 0.31 + h / 2, 0]} rotation={[0, 0, (j - 2.5) * 0.06]}>
              <capsuleGeometry args={[0.045, h, 4, 12]} />
              {mat(j === 5 ? "#fca5a5" : "#f1c27d", { roughness: 0.65, ...(j === 5 ? { emissive: "#ef4444", emissiveIntensity: 0.5 * on } : {}) })}
            </mesh>
          );
        })}
        <mesh position={[-0.4, -0.05, 0]} rotation={[0, 0, 0.9]}>
          <capsuleGeometry args={[0.055, 0.26, 4, 12]} />
          {mat("#f1c27d", { roughness: 0.65 })}
        </mesh>
        <mesh position={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.2, 0.24, 0.4, 16]} />
          {mat("#f1c27d", { roughness: 0.65 })}
        </mesh>
      </group>
      {/* 2. warped sign */}
      <group position={items[1]}>
        <RBox p={[0, 0, -0.03]} s={[0.62, 0.3, 0.04]} c="#78350f" rad={0.02} />
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[0.56, 0.24]} />
          <meshStandardMaterial map={signTex()} roughness={0.7} />
        </mesh>
        <Box p={[0, -0.22, -0.03]} s={[0.04, 0.2, 0.04]} c="#78350f" />
      </group>
      {/* 3. object whose shadow points toward the lamp */}
      <group position={[items[2][0], 0.82, 0]}>
        <mesh position={[0, 0.2, 0]}>
          <sphereGeometry args={[0.14, 24, 18]} />
          {mat("#60a5fa", { roughness: 0.3 })}
        </mesh>
        <mesh position={[0.24, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.9, 0.7, 1]}>
          <circleGeometry args={[0.14, 24]} />
          <meshBasicMaterial color="#000" transparent opacity={0.6} depthWrite={false} />
        </mesh>
        <mesh position={[0.35, 0.55, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          {neon("#fde68a", 4)}
        </mesh>
        <Glow p={[0.35, 0.55, 0]} c="#fde68a" s={0.6} o={0.6} />
      </group>
      {/* magnifier (Poly Haven magnifying_glass_01, enlarged) */}
      <group position={lensP}>
        <group rotation={[0, 0, 0.55]}>
          <Model a={a} id="magnifying_glass_01" p={[0, -0.74, 0]} s={3.6} />
        </group>
        {on > 0 && (
          <mesh position={[0, 0.42, 0]}>
            <torusGeometry args={[0.08, 0.02, 8, 24]} />
            {neon("#ef4444", 3 * on)}
          </mesh>
        )}
      </group>
      {on > 0 && <Label3D p={[0, 2.35, 0.3]} text={["Tay 6 ngón?", "Chữ méo mó?", "Bóng đổ sai hướng?"][seg]} color="#fdba74" w={1.4} h={0.24} size={100} o={on} />}
      <pointLight position={[0, 5, 2.4]} intensity={14} distance={12} decay={1.6} color="#ffedd5" />
    </group>
  );
};

// ------------------------------------------------------------ latent space ----
const latentTex = (k: number) =>
  canvasTex(`latent-${k}`, (g, w, h) => {
    const hue = [190, 320, 50, 260][k];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        g.fillStyle = `hsla(${hue}, 80%, ${25 + random(`lt${k}-${x}-${y}`) * 50}%, 0.9)`;
        g.fillRect(x * (w / 16) + 1, y * (h / 16) + 1, w / 16 - 2, h / 16 - 2);
      }
  }, 256, 256);

/** The 512×512×3 picture squeezing into a 64×64×4 latent block above the chamber. */
const LatentStack: React.FC<{ lf: number; accent: string }> = ({ lf, accent }) => {
  const e = Easing.inOut(Easing.cubic)(Math.min(1, Math.max(0, (lf - 25) / 60)));
  const spread = Easing.out(Easing.cubic)(Math.min(1, Math.max(0, (lf - 90) / 30)));
  const from: V3 = [0, 1.95, 0.45], to: V3 = [0, 4.85, 1.0];
  const p: V3 = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, from[2] + (to[2] - from[2]) * e];
  const sc = 2.0 - 1.25 * e;
  return (
    <group>
      <group position={p} scale={sc}>
        {[0, 1, 2, 3].map((k) => (
          <group key={k} position={[0, 0, (k - 1.5) * (0.02 + spread * 0.14)]}>
            <mesh>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial map={latentTex(k)} transparent opacity={0.85} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            <mesh>
              <ringGeometry args={[0.7, 0.715, 4, 1, Math.PI / 4]} />
              <meshBasicMaterial color={accent} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
      {lf > 95 && <Label3D p={[0, 4.85 - 0.55, 1.1]} text="64 × 64 × 4" color="#5eead4" w={0.9} h={0.18} size={110} o={Math.min(1, (lf - 95) / 12)} />}
      <Label3D p={[0, 3.12, 0.5]} text="512 × 512 × 3" color="#f8fafc" w={0.9} h={0.16} size={110} o={1 - e * 0.6} />
    </group>
  );
};

// --------------------------------------------------------------- GPU rack ----
const GPU_POS: V3 = [0, 0, -3.6];
/** Server rack of glowing GPU cards with spinning fans behind the chamber. */
const GpuRack: React.FC<{ f: number; on: number; accent: string }> = ({ f, on, accent }) => (
  <group position={GPU_POS} rotation={[0, Math.PI, 0]}>
    <RBox p={[0, 1.6, -0.35]} s={[1.9, 3.2, 0.12]} c="#111827" rad={0.03} m={0.7} />
    {[-0.92, 0.92].map((x) => <RBox key={x} p={[x, 1.6, 0]} s={[0.08, 3.2, 0.8]} c="#2b3447" rad={0.02} m={0.85} />)}
    <RBox p={[0, 3.24, 0]} s={[1.92, 0.1, 0.82]} c="#2b3447" rad={0.02} m={0.85} />
    {Array.from({ length: 6 }, (_, k) => {
      const y = 0.5 + k * 0.45;
      return (
        <group key={k} position={[0, y, 0.02]}>
          <RBox s={[1.7, 0.32, 0.66]} c="#1f2533" rad={0.03} m={0.75} ro={0.3} />
          <mesh position={[0, -0.17, 0.33]}>
            <boxGeometry args={[1.6, 0.02, 0.01]} />
            {neon(k % 2 ? accent : "#5eead4", 1.2 + on * 2.2 * (0.6 + 0.4 * Math.sin(f * 0.3 + k)))}
          </mesh>
          {[-0.45, 0.05].map((fx) => (
            <group key={fx} position={[fx, 0, 0.335]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.13, 0.13, 0.02, 24]} />
                {mat("#0b0f19", { roughness: 0.6 })}
              </mesh>
              <group rotation={[0, 0, f * (0.25 + on * 0.6) + k]}>
                {Array.from({ length: 7 }, (_, b) => (
                  <mesh key={b} position={[0, 0, 0.015]} rotation={[0, 0, (b / 7) * Math.PI * 2]}>
                    <boxGeometry args={[0.025, 0.22, 0.01]} />
                    {mat("#475569", { metalness: 0.6 })}
                  </mesh>
                ))}
              </group>
            </group>
          ))}
          <Label3D p={[0.6, 0, 0.335]} text="GPU" color="#cbd5e1" w={0.3} h={0.1} size={110} />
        </group>
      );
    })}
    <pointLight position={[0, 1.8, 1.0]} color={accent} intensity={2 + on * 4} distance={4} decay={1.6} />
  </group>
);

// ------------------------------------------------------- scanned props -------
/** Lived-in lab dressing from Poly Haven: carts, plants, lamps, pipes, cameras. */
const LabProps: React.FC<{ a: Assets; f: number }> = ({ a, f }) => {
  const wallAt = (ang: number, r: number, y: number): { p: V3; r: V3 } => ({ p: [Math.cos(ang) * r, y, Math.sin(ang) * r], r: [0, -ang - Math.PI / 2, 0] });
  return (
    <group>
      {/* floor clutter beside the work zones (kept out of the camera paths) */}
      <Model a={a} id="tool_cart" p={[3.9, 0, 0.3]} r={[0, -1.2, 0]} />
      <Model a={a} id="metal_tool_chest" p={[-3.5, 0, -0.9]} r={[0, 0.9, 0]} s={1.2} />
      <Model a={a} id="potted_plant_01" p={[7.0, 0, -1.4]} r={[0, 0.4, 0]} s={1.15} />
      <Model a={a} id="potted_plant_01" p={[-6.6, 0, 1.2]} r={[0, 2.1, 0]} s={1.0} />
      <Model a={a} id="plastic_crate_01" p={[3.3, 0, -1.2]} r={[0, 0.4, 0]} s={1.3} />
      <Model a={a} id="plastic_crate_01" p={[3.3, 0.34, -1.2]} r={[0, 0.9, 0]} s={1.3} />
      {/* hanging industrial lamps over each zone */}
      {([[5.0, -3.0], [-4.4, 3.2], [-5.2, -3.4], [2.8, -3.2]] as [number, number][]).map(([x, z], k) => (
        <group key={k} position={[x, 6.3, z]}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 2.4, 4]} />
            {mat("#111827")}
          </mesh>
          <Model a={a} id="hanging_industrial_lamp" />
          <pointLight position={[0, -1.5, 0]} intensity={3} distance={7} decay={1.7} color="#ffd9a8" />
          <Glow p={[0, -1.35, 0]} c="#ffd9a8" s={0.7} o={0.3} />
        </group>
      ))}
      {/* wall services: pipes, cable runs, power boxes, security cameras */}
      {Array.from({ length: 10 }, (_, k) => {
        const w = wallAt((k / 10) * Math.PI * 2 + 0.15, 15.15, 2.6);
        return <Model key={`p${k}`} a={a} id="modular_industrial_pipes_01" p={w.p} r={w.r} s={1.3} />;
      })}
      {Array.from({ length: 12 }, (_, k) => {
        const w = wallAt((k / 12) * Math.PI * 2 + 0.4, 15.2, 3.4);
        return <Model key={`c${k}`} a={a} id="modular_electric_cables" p={w.p} r={w.r} s={1.4} />;
      })}
      {Array.from({ length: 6 }, (_, k) => {
        const w = wallAt((k / 6) * Math.PI * 2 + 0.7, 15.0, 1.5);
        return <Model key={`b${k}`} a={a} id="power_box_01" p={w.p} r={w.r} s={1.3} />;
      })}
      {[0.9, 2.6, 4.3].map((ang, k) => {
        const w = wallAt(ang, 12.0, 6.2);
        return (
          <group key={`s${k}`} position={w.p} rotation={[0, w.r[1] + Math.PI, 0]}>
            <Model a={a} id="security_camera_01" s={2} />
            <mesh position={[0.12, 0.25, 0.2]}>
              <sphereGeometry args={[0.025, 8, 8]} />
              {neon("#ef4444", Math.floor(f / 20 + k) % 2 ? 4 : 0.5)}
            </mesh>
          </group>
        );
      })}
      {/* flood light rig on the far catwalk, aimed at the chamber */}
      <Model a={a} id="flood_lights" p={[0, 4.62, -13.0]} r={[0, 0, 0]} s={1.0} />
    </group>
  );
};

// ----------------------------------------------------------------- room -------
const floorTex = () => {
  const t = canvasTex("labfloor", (g, w, h) => {
    g.fillStyle = "#0d111b";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#111726";
    g.fillRect(6, 6, w / 2 - 12, h / 2 - 12);
    g.fillRect(w / 2 + 6, h / 2 + 6, w / 2 - 12, h / 2 - 12);
    g.strokeStyle = "rgba(148,163,184,0.12)";
    g.lineWidth = 3;
    g.strokeRect(0, 0, w, h);
    g.beginPath();
    g.moveTo(w / 2, 0);
    g.lineTo(w / 2, h);
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();
  }, 256, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(24, 24);
  return t;
};

const wallTex = () => {
  const t = canvasTex("labwall", (g, w, h) => {
    g.fillStyle = "#0a0e18";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#101626";
    for (let x = 0; x < w; x += 64) g.fillRect(x + 4, 0, 56, h);
    for (let x = 0; x < w; x += 128) {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "rgba(94,234,212,0)");
      gr.addColorStop(0.5, "rgba(94,234,212,0.9)");
      gr.addColorStop(1, "rgba(94,234,212,0)");
      g.fillStyle = gr;
      g.fillRect(x + 30, h * 0.15, 4, h * 0.7);
    }
    g.fillStyle = "rgba(244,114,182,0.7)";
    g.fillRect(0, h * 0.9, w, 3);
  }, 1024, 256);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(6, 1);
  return t;
};

const Room: React.FC<{ f: number; accent: string }> = ({ f, accent }) => {
  const floor = useMemo(() => floorTex(), []);
  const wall = useMemo(() => wallTex(), []);
  const bump = useMemo(() => floorBump(), []);
  return (
    <group>
      <MirrorFloor />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} userData={{ receive: true }}>
        <circleGeometry args={[17, 64]} />
        <meshStandardMaterial map={floor} bumpMap={bump} bumpScale={1.5} color="#ffffff" metalness={0.5} roughness={0.42} transparent opacity={0.86} />
      </mesh>
      {/* concentric floor light rings around the chamber */}
      {[2.6, 3.2].map((r, k) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, f * 0.002 * (k ? -1 : 1)]} position={[0, 0.006, 0]}>
          <ringGeometry args={[r, r + 0.03, 96, 1, 0, Math.PI * (k ? 1.4 : 1.8)]} />
          <meshBasicMaterial color={k ? accent : "#5eead4"} toneMapped={false} transparent opacity={0.8} />
        </mesh>
      ))}
      {/* round hall wall */}
      <mesh position={[0, 6, 0]}>
        <cylinderGeometry args={[16, 16, 12, 64, 1, true]} />
        <meshStandardMaterial map={wall} emissiveMap={wall} emissive="#ffffff" emissiveIntensity={0.7} side={THREE.BackSide} roughness={0.7} metalness={0.3} />
      </mesh>
      <Truss />
      <Catwalk accent={accent} />
      <WallPillars accent={accent} f={f} />
      {/* fake volumetric beam over the chamber */}
      <mesh position={[0, 6.2, 0]}>
        <coneGeometry args={[2.6, 6, 48, 1, true]} />
        <meshBasicMaterial color="#ffe4c4" transparent opacity={0.045} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* floor cables from zones to the chamber */}
      {[ARCHIVE, CONSOLE, BENCH].map((z, k) => {
        const pts: V3[] = [[z[0] * 0.75, 0.05, z[2] * 0.75], [z[0] * 0.45, 0.05, z[2] * 0.45 + 0.3], [z[0] * 0.18, 0.05, z[2] * 0.18]];
        return (
          <group key={k}>
            <mesh geometry={useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 32, 0.07, 8), [])}>
              {mat("#111827", { roughness: 0.6 })}
            </mesh>
            {Array.from({ length: 3 }, (_, j) => {
              const tt = (f * 0.01 + j / 3) % 1;
              const q = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))).getPoint(tt);
              return (
                <mesh key={j} position={[q.x, 0.12, q.z]}>
                  <sphereGeometry args={[0.05, 10, 10]} />
                  {neon("#5eead4", 4)}
                </mesh>
              );
            })}
          </group>
        );
      })}
      {/* floating dust for depth */}
      {Array.from({ length: 90 }, (_, i) => {
        const y = ((f * 0.004 + random(`ldy${i}`) * 7) % 7) + 0.2;
        const a = random(`lda${i}`) * Math.PI * 2;
        const r = 1.5 + random(`ldr${i}`) * 10;
        return (
          <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]}>
            <sphereGeometry args={[0.015 + random(`lds${i}`) * 0.015, 6, 6]} />
            <meshBasicMaterial color={i % 4 ? "#fde7c7" : "#99f6e4"} transparent opacity={0.6} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ----------------------------------------------------------------- shots ------
type Cam = { pos: V3; look: V3 };
type Shot = { a: Cam; b: Cam; ease?: (t: number) => number };
const CH: V3 = [0, 1.95, 0];
const add = (p: V3, d: V3): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
const orbit = (r: number, ang: number, h: number, look: V3 = CH): Cam => ({ pos: [Math.sin(ang) * r, h, Math.cos(ang) * r], look });

const SHOTS: Record<string, Shot> = {
  // macro on the canvas, then a fast pull-back revealing the hall
  hook: { a: { pos: [0.15, 1.98, 1.25], look: [0, 1.95, 0] }, b: { pos: [0, 3.0, 9.6], look: [0, 2.1, 0] }, ease: (t) => Easing.inOut(Easing.cubic)(Math.min(1, Math.max(0, (t - 0.32) / 0.5))) },
  // fly through the stream of training cards toward the archive
  data: { a: { pos: [-3.6, 3.0, 3.4], look: add(ARCHIVE, [0, 2.0, 0]) }, b: { pos: [-3.4, 2.6, 0.2], look: add(ARCHIVE, [0, 2.2, 0]) } },
  links: { a: { pos: [-3.0, 2.6, 0.6], look: add(ARCHIVE, [0.2, 2.4, 1.3]) }, b: { pos: [-3.9, 2.3, 1.8], look: add(ARCHIVE, [0.2, 2.3, 1.3]) } },
  // macro orbit around the console
  prompt: { a: { pos: [3.9, 2.3, 2.0], look: add(CONSOLE, [-0.2, 1.95, 0.2]) }, b: { pos: [5.0, 2.6, 2.2], look: add(CONSOLE, [-0.2, 2.05, 0.2]) } },
  // push straight through the glass into the static
  noise: { a: { pos: [0, 2.4, 9.0], look: CH }, b: { pos: [0, 1.96, 1.5], look: CH }, ease: Easing.inOut(Easing.quad) },
  // slow orbit while the picture emerges
  denoise: { a: orbit(7.6, -0.6, 2.9), b: orbit(6.8, 0.4, 2.5) },
  // low hero angle, sculptor metaphor
  sculpt: { a: orbit(5.4, 0.75, 0.9, [0, 2.6, 0]), b: orbit(4.8, -0.45, 1.2, [0, 2.6, 0]) },
  // dolly-out as three different pictures spring from the same prompt
  variants: { a: { pos: [0, 2.4, 5.0], look: [0, 2.6, 0] }, b: { pos: [0, 3.5, 10.5], look: [0, 3.2, 0] }, ease: Easing.out(Easing.cubic) },
  // inspection macro at the bench
  flaws: { a: { pos: add(BENCH, [3.7, 2.4, 5.0]), look: add(BENCH, [0.1, 1.45, 0.2]) }, b: { pos: add(BENCH, [3.0, 2.1, 4.1]), look: add(BENCH, [0.1, 1.4, 0.2]) } },
  // dive into the pixels to reveal the hidden watermark
  synthid: { a: { pos: [-1.6, 2.5, 6.0], look: CH }, b: { pos: [0.15, 2.05, 1.75], look: [0.1, 1.95, 0] }, ease: Easing.out(Easing.cubic) },
  // crane up and away for the closing line
  // training: orbit the "wrong" way while noise is sprinkled onto a real photo
  train: { a: orbit(6.6, 0.55, 2.4), b: orbit(5.6, -0.35, 2.2) },
  // top-down onto the console while the detailed prompt is typed
  prompt2: { a: { pos: add(CONSOLE, [-0.95, 4.9, 2.0]), look: add(CONSOLE, [-0.15, 1.0, -0.1]) }, b: { pos: add(CONSOLE, [-1.4, 3.9, 2.9]), look: add(CONSOLE, [-0.15, 1.3, -0.1]) } },
  // follow the picture as it is squeezed into the latent block above the chamber
  latent: { a: { pos: [0, 3.4, 7.4], look: [0, 3.2, 0.5] }, b: { pos: [0.5, 4.9, 4.9], look: [0, 4.75, 1.0] }, ease: Easing.inOut(Easing.quad) },
  // behind the chamber: the GPU rack doing the maths
  gpu: { a: { pos: [2.6, 2.9, -7.6], look: add(GPU_POS, [0, 1.7, 0]) }, b: { pos: [0.9, 2.1, -6.0], look: add(GPU_POS, [0, 1.5, 0]) } },
  // close on the three variants, each labelled with its seed
  seed: { a: { pos: [0, 4.6, 8.0], look: [0, 4.75, 0.6] }, b: { pos: [0.35, 4.85, 6.8], look: [0, 4.85, 0.6] } },
  outro: { a: { pos: [0, 3.0, 7.5], look: [0, 1.8, 0] }, b: { pos: [2.5, 10.5, 9.5], look: [0, 0.5, -1] } },
};

/** Depth-of-field strength per shot: macro shots get a shallow focus. */
const APERTURE: Record<string, number> = { hook: 0.0009, links: 0.0005, prompt: 0.0007, flaws: 0.0008, synthid: 0.0006, train: 0.0004, prompt2: 0.0007, latent: 0.0006, gpu: 0.0007, seed: 0.0006, noise: 0.0005, denoise: 0.0003, variants: 0.0002, outro: 0.00015, data: 0.0005, sculpt: 0.0005 };

const camAt = (shot: string, t: number): Cam => {
  const s = SHOTS[shot] ?? SHOTS.denoise;
  const e = (s.ease ?? ((x: number) => x))(Math.min(1, Math.max(0, t)));
  const l = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
  return { pos: l(s.a.pos, s.b.pos), look: l(s.a.look, s.b.look) };
};

// ----------------------------------------------------------------- HUD --------
const glass = (border: string): React.CSSProperties => ({
  background: "linear-gradient(160deg, rgba(15,20,35,0.82), rgba(6,8,16,0.86))",
  border: `2px solid ${border}`,
  boxShadow: `0 0 40px ${border}33, inset 0 1px 0 rgba(255,255,255,0.12), 0 20px 60px rgba(0,0,0,0.5)`,
  backdropFilter: "blur(12px)",
});

export const LabScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const tl = useContext(TimelineCtx);
  const accent = tl?.theme?.accent ?? C.cyan;
  const steps: string[] = (tl?.world as any)?.steps ?? [];
  const L = seg.lab ?? {};
  const assets = useAssets(LAB_MODELS, "aircraft_workshop_01_1k.hdr");
  const gf = Math.round((seg.start ?? 0) * fps) + frame;
  const u = frame / Math.max(1, dur);

  // camera: blend from the previous shot's end pose into this shot's path
  const prev = (() => {
    const segs = tl?.segments ?? [];
    const idx = segs.findIndex((s) => s.start === seg.start);
    const p = idx > 0 ? segs[idx - 1] : null;
    return p && p.scene === "lab" ? camAt(p.lab?.shot, 1) : null;
  })();
  let cam = camAt(L.shot, u);
  if (prev) {
    // swing around the chamber (polar blend) so the camera never cuts through the arms or the glass
    const k = interpolate(frame, [0, 40], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    const pa = prev.pos, pb = cam.pos;
    const ra = Math.hypot(pa[0], pa[2]), rb = Math.hypot(pb[0], pb[2]);
    const ta = Math.atan2(pa[0], pa[2]);
    let tb = Math.atan2(pb[0], pb[2]);
    if (tb - ta > Math.PI) tb -= Math.PI * 2;
    if (ta - tb > Math.PI) tb += Math.PI * 2;
    const dth = Math.abs(tb - ta);
    const far = dth > 0.35 || Math.abs(rb - ra) > 2.5;
    // wide swings (crossing in front of the chamber) pull back to a comfortable 7 m
    const rMin = dth > 1.2 ? 7.0 : 4.6;
    const r = ra + (rb - ra) * k + (far ? Math.max(0, rMin - Math.min(ra, rb)) * Math.sin(k * Math.PI) : 0);
    const th = ta + (tb - ta) * k;
    const y = pa[1] + (pb[1] - pa[1]) * k + Math.sin(k * Math.PI) * (far ? 1.0 : 0.3);
    const la = prev.look, lb = cam.look;
    cam = { pos: [Math.sin(th) * r, y, Math.cos(th) * r], look: [la[0] + (lb[0] - la[0]) * k, la[1] + (lb[1] - la[1]) * k, la[2] + (lb[2] - la[2]) * k] };
  }
  const focus = Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]);
  const hand = Math.sin(gf * 0.013) * 0.06;
  cam.pos = [cam.pos[0] + hand, cam.pos[1] + Math.cos(gf * 0.011) * 0.04, cam.pos[2]];

  // canvas state
  const [c0, c1] = L.canvas ?? [1, 1];
  const ct = L.shot === "hook" ? interpolate(frame, [25, 120], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : c0 + (c1 - c0) * Easing.inOut(Easing.quad)(Math.min(1, u * 1.1));
  const markAt = L.markAt ? wordFrame(seg.words, L.markAt, fps, 40) : 40;
  const mark = L.shot === "synthid" ? interpolate(frame, [markAt, markAt + 20], [0, 1], clamp) : 0;
  const variantsP = L.shot === "variants" ? pop(frame, 40, fps, 14) : L.shot === "seed" ? 1 : 0;

  const step: number | undefined = L.step;
  const head = pop(frame, 6, fps, 14);
  const statAt = L.stat ? wordFrame(seg.words, L.stat.at ?? "", fps, 30) : 0;
  const statK = L.stat ? interpolate(frame, [statAt, statAt + 30], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;
  const statP = L.stat ? pop(frame, statAt - 4, fps) : 0;
  const cardAt = L.card ? wordFrame(seg.words, L.card.at ?? "", fps, 24) : 0;
  const cardP = L.card ? pop(frame, cardAt, fps, 14) : 0;
  const tipP = pop(frame, 30, fps);
  const quoteP = pop(frame, 12, fps, 15);
  const newStep = step !== undefined && tl?.segments.find((s) => s.start < seg.start && s.scene === "lab" && s.lab?.step === step) === undefined;

  if (!assets) return <AbsoluteFill style={{ background: "#05070d" }} />;
  return (
    <AbsoluteFill style={{ background: "#05070d" }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.05, far: 200 }} shadows={{ type: THREE.PCFSoftShadowMap }} gl={{ antialias: true }}>
        <CameraSync pos={cam.pos} look={cam.look} />
        <LabPostFX focus={focus} aperture={APERTURE[L.shot] ?? 0.0004} hdr={assets.hdr} envIntensity={0.42} />
        <fog attach="fog" args={["#05070d", 14, 40]} />
        <ambientLight intensity={0.18} />
        <hemisphereLight args={["#bfdbfe", "#1a1022", 0.35]} />
        {/* key (warm, shadows) / rim (cyan, behind) / fill (accent, low) */}
        <directionalLight position={[-5, 9, 6]} intensity={1.6} color="#ffe2c4" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-bias={-0.0004} shadow-radius={4} />
        <directionalLight position={[3, 5, -9]} intensity={1.3} color="#5eead4" />
        <directionalLight position={[6, 1.5, 4]} intensity={0.45} color={accent} />
        <Room f={gf} accent={accent} />
        <LabProps a={assets} f={gf} />
        {[-1, 1].map((sx) => {
          const paint = L.shot === "denoise" || L.shot === "sculpt";
          const w = gf * 0.035 + (sx > 0 ? 1.7 : 0);
          const tgt: V3 = paint ? [sx * (0.35 + 0.3 * Math.sin(w)), 1.95 + 0.65 * Math.sin(w * 1.3 + sx), 0.75] : [sx * 1.75, 2.35, 0.95];
          const aim: V3 = [tgt[0] * 0.8, tgt[1] - 0.1, 0.12];
          return <RobotArm key={sx} base={[sx * 2.25, 0, 1.45]} target={tgt} aim={aim} f={gf} color={accent} laser={paint ? 0.8 + 0.2 * Math.sin(gf * 0.6) : 0} />;
        })}
        {Array.from({ length: 3 }, (_, k) => {
          const tt = (gf * 0.0035 + k / 3) % 1;
          const a = new THREE.Vector3(ARCHIVE[0] + 0.5, 4.9, ARCHIVE[2] + 0.6);
          const b = new THREE.Vector3(0, 4.6, 0.2);
          const m = new THREE.Vector3(-2.4, 6.2, 1.6);
          const q = new THREE.QuadraticBezierCurve3(a, m, b).getPoint(tt);
          const [pic, cap] = TRAIN[(k * 3 + Math.floor(gf * 0.0035 + k / 3)) % TRAIN.length];
          return <Drone key={k} p={[q.x, q.y + Math.sin(gf * 0.1 + k) * 0.05, q.z]} f={gf} color={accent} card={tt < 0.92 ? photoTex(pic, cap) : undefined} yaw={-0.6} />;
        })}
        <Chamber f={gf} t={ct} mark={mark} accent={accent} scan={L.shot === "denoise" || L.shot === "sculpt" ? 1 : 0} />
        <Archive a={assets} f={gf} flow={L.shot === "data" || L.shot === "hook" || !L.shot ? 1 : 0.0001} links={L.shot === "links" ? pop(frame, 20, fps, 14) : 0} accent={accent} />
        <Console a={assets} f={gf} lf={frame} on={L.shot === "prompt" || L.shot === "prompt2" ? 1 : 0} mode={L.shot === "prompt2" ? "detail" : undefined} typeStart={L.typeAt ? wordFrame(seg.words, L.typeAt, fps, 110) : 110} accent={accent} />
        <GpuRack f={gf} on={L.shot === "gpu" ? 1 : 0} accent={accent} />
        {L.shot === "latent" && <LatentStack lf={frame} accent={accent} />}
        <Bench a={assets} f={gf} lf={frame} on={L.shot === "flaws" ? 1 : 0} accent={accent} />
        {/* three variants spring out of the chamber */}
        {variantsP > 0 &&
          VARIANTS.map((p, k) => {
            const to: V3 = [k === 1 ? 0 : (k - 1) * 0.95, k === 1 ? 5.55 : 4.5, 0.6];
            const pos: V3 = [to[0] * variantsP, 1.95 + (to[1] - 1.95) * variantsP, 0.3 + (to[2] - 0.3) * variantsP];
            return (
              <group key={k} position={pos} rotation={[0, (1 - k) * 0.25, (1 - k) * 0.05 * Math.sin(gf * 0.05)]} scale={(0.3 + variantsP * 0.7) * 0.85}>
                <RBox p={[0, 0, -0.06]} s={[1.12, 1.12, 0.06]} c="#e2e8f0" rad={0.03} m={0.3} />
                <group scale={0.5}>
                  <VoxelCanvas t={1} f={gf} pic={p} size={2.0} />
                </group>
                <Glow p={[0, 0, -0.2]} c={accent} s={2.2} o={0.25} />
              </group>
            );
          })}
        {L.shot === "seed" &&
          ["seed 1234", "seed 42", "seed 2026"].map((t, k) => (
            <Label3D key={t} p={[k === 1 ? 0 : (k - 1) * 0.95, (k === 1 ? 5.55 : 4.5) - 0.62, 0.65]} text={t} color="#5eead4" w={0.7} h={0.14} size={110} o={Math.min(1, frame / 20)} />
          ))}
        {L.shot === "synthid" && mark > 0 && <Label3D p={[0.62, 2.6, 0.5]} text="SynthID ✓" color="#5eead4" w={0.7} h={0.16} size={100} o={mark} />}
      </ThreeCanvas>

      {/* top scrim keeps the HUD legible over bright 3D */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 460, background: "linear-gradient(180deg, rgba(3,5,10,0.78) 0%, rgba(3,5,10,0.45) 55%, rgba(3,5,10,0) 100%)" }} />

      {/* hook title */}
      {L.title && (
        <div style={{ position: "absolute", top: 190, width: "100%", textAlign: "center", fontWeight: 800, lineHeight: 1.02, opacity: interpolate(frame, [0, 6], [0, 1], clamp) }}>
          <div style={{ fontSize: 126, transform: `translateY(${(1 - pop(frame, 2, fps)) * 40}px)`, textShadow: "0 8px 40px rgba(0,0,0,0.9)" }}>{L.title[0]}</div>
          <div style={{ fontSize: 132, color: accent, transform: `translateY(${(1 - pop(frame, 9, fps)) * 40}px)`, textShadow: `0 0 50px ${accent}aa, 0 8px 30px rgba(0,0,0,0.8)` }}>{L.title[1]}</div>
          {L.subtitle && <div style={{ marginTop: 22, fontSize: 40, fontWeight: 700, color: "#e2e8f0", opacity: pop(frame, 18, fps), letterSpacing: 1 }}>{L.subtitle}</div>}
        </div>
      )}

      {/* editorial step header, top-left */}
      {step !== undefined && (
        <div style={{ position: "absolute", top: 150, left: 64, right: 64, display: "flex", alignItems: "flex-end", gap: 22, opacity: newStep ? head : 1, transform: `translateX(${newStep ? (1 - head) * -60 : 0}px)` }}>
          <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 0.8, color: "transparent", WebkitTextStroke: `4px ${accent}`, textShadow: `0 0 30px ${accent}66` }}>{String(step).padStart(2, "0")}</div>
          <div style={{ paddingBottom: 6 }}>
            <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: 6, color: accent }}>BƯỚC {step}/{steps.length}</div>
            <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.05, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>{steps[step - 1]}</div>
          </div>
        </div>
      )}

      {/* progress rail, left edge */}
      {steps.length > 0 && !L.title && !L.quote && (
        <div style={{ position: "absolute", left: 30, top: 420, display: "flex", flexDirection: "column", gap: 26, alignItems: "center" }}>
          {steps.map((_, k) => {
            const on = step !== undefined && k + 1 <= step;
            const cur = step === k + 1;
            return <div key={k} style={{ width: cur ? 16 : 10, height: cur ? 46 : 10, borderRadius: 8, background: on ? accent : "rgba(255,255,255,0.25)", boxShadow: cur ? `0 0 18px ${accent}` : "none" }} />;
          })}
        </div>
      )}

      {/* stat card, below captions */}
      {L.stat && (
        <div style={{ position: "absolute", top: 1440, left: 64, right: 64, padding: "22px 34px", borderRadius: 28, display: "flex", alignItems: "center", gap: 26, transform: `translateY(${(1 - statP) * 60}px)`, opacity: Math.min(1, statP * 2), ...glass(`${accent}99`) }}>
          <div style={{ fontSize: 104, fontWeight: 900, lineHeight: 1, color: accent, textShadow: `0 0 30px ${accent}88`, whiteSpace: "nowrap" }}>
            {(L.stat.decimals ? (L.stat.value * statK).toFixed(L.stat.decimals).replace(".", ",") : Math.round(L.stat.value * statK).toLocaleString("de-DE"))}
            <span style={{ fontSize: 50 }}>{L.stat.suffix}</span>
          </div>
          <div style={{ fontSize: 34, fontWeight: 600, color: "#cbd5e1", lineHeight: 1.25 }}>{L.stat.label}</div>
        </div>
      )}

      {/* info card */}
      {L.card && (
        <div style={{ position: "absolute", top: 1440, left: 64, right: 64, padding: "24px 34px", borderRadius: 28, borderLeft: `10px solid ${accent}`, transform: `translateY(${(1 - cardP) * 60}px)`, opacity: Math.min(1, cardP * 2), ...glass("rgba(255,255,255,0.15)") }}>
          <div style={{ fontSize: 52, fontWeight: 800, color: "#fff", lineHeight: 1.15 }}>{L.card.title}</div>
          {(L.card.lines ?? []).map((ln: string, k: number) => (
            <div key={k} style={{ fontSize: 36, fontWeight: 600, color: "#cbd5e1", marginTop: 6 }}>{ln}</div>
          ))}
        </div>
      )}

      {/* key insight tip */}
      {L.tip && (
        <div style={{ position: "absolute", top: 1450, left: 0, right: 0, textAlign: "center" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 16, padding: "18px 34px", borderRadius: 999, background: "#f8fafc", color: "#0f172a", fontSize: 44, fontWeight: 800, transform: `scale(${tipP})`, boxShadow: `0 0 0 6px ${accent}55, 0 14px 40px rgba(0,0,0,0.5)` }}>
            <span style={{ fontSize: 50 }}>{L.tipIcon ?? "💡"}</span>
            {L.tip}
          </span>
        </div>
      )}

      {/* closing quote */}
      {L.quote && (
        <div style={{ position: "absolute", top: 300, left: 70, right: 70, textAlign: "center", transform: `scale(${quoteP})` }}>
          {String(L.quote)
            .split("\n")
            .map((line: string, k: number) => (
              <div key={k} style={{ fontSize: k === 0 ? 70 : 60, fontWeight: 900, lineHeight: 1.2, color: k === 0 ? "#ffffff" : accent, textShadow: k ? `0 0 40px ${accent}88, 0 8px 30px rgba(0,0,0,0.9)` : "0 8px 30px rgba(0,0,0,0.9)" }}>
                {line}
              </div>
            ))}
        </div>
      )}

      {prev && L.shot !== tl?.segments.find((s) => s.start < seg.start && s.start + s.duration >= seg.start - 0.01)?.lab?.shot && <Sfx at={0} name="whoosh" volume={0.4} />}
      {L.stat && <Sfx at={statAt} name="pop" volume={0.5} />}
      {L.card && <Sfx at={cardAt} name="pop" volume={0.45} />}
      {L.tip && <Sfx at={30} name="pop" volume={0.5} />}
      {L.shot === "variants" && <Sfx at={40} name="pop" volume={0.6} />}
      {L.shot === "hook" && <Sfx at={25} name="riser" volume={0.3} />}
      {L.shot === "synthid" && <Sfx at={markAt} name="pop" volume={0.5} />}
    </AbsoluteFill>
  );
};

/**
 * World layouts B: split (two contrasting halves), diorama (miniature on a museum
 * plinth: ocean / city / globe), network (floating islands round a neural core),
 * micro (flying through the inside of a battery cell).
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Box, Glow, Label3D, Person, RBox, Tube, canvasTex, mat, neon, roundedBoxGeo, windowsTex, type V3 } from "./techKit";
import { Cable, graphTex, metal } from "./techLabDetail";
import { Model } from "./techAssets";
import { Rig, tileTex } from "./worldSetsA";
import { Earth } from "./earth";
import type { Layout, SetProps } from "./worldTypes";

// ================================================================= SPLIT ======
const SPLIT_Z = 6.6;
const side = (i: number) => (i % 2 ? 1 : -1);

const codeTex = (seed: number, step: number, color: string) =>
  canvasTex(`code-${seed}-${step}-${color}`, (g, w, h) => {
    g.fillStyle = "#020617";
    g.fillRect(0, 0, w, h);
    g.font = "600 18px monospace";
    for (let k = 0; k < 14; k++) {
      g.fillStyle = k === (step % 14) ? "#ffffff" : color;
      const ln = Array.from({ length: 22 }, (_, j) => "01{}[]<>=;$#abcdef"[(seed * 7 + k * 13 + j * 5 + step) % 18]).join("");
      g.fillText(ln, 10, 22 + k * 20);
    }
  }, 256, 300);

const woodTex = () => {
  const t = canvasTex("wood", (g, w, h) => {
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = `hsl(28, 45%, ${30 + random(`wd${x}`) * 12}%)`;
      g.fillRect(x, 0, 32, h);
      g.strokeStyle = "rgba(0,0,0,0.35)";
      g.strokeRect(x, 0, 32, h);
      for (let y = 0; y < h; y += 6) {
        g.fillStyle = `rgba(0,0,0,${random(`wg${x}${y}`) * 0.08})`;
        g.fillRect(x + 2, y, 28, 3);
      }
    }
  }, 256, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(12, 30);
  return t;
};

/** Procedural wall surfaces for the split rooms. */
const wallTex = (kind: "server" | "home" | "tech" | "living") => {
  const t = canvasTex(`wall-${kind}`, (g, w, h) => {
    if (kind === "server") {
      g.fillStyle = "#0b0d12";
      g.fillRect(0, 0, w, h);
      for (let c = 0; c < 4; c++) {
        const x = c * 128 + 8;
        g.fillStyle = "#14171f";
        g.fillRect(x, 10, 112, h - 20);
        for (let r = 0; r < 26; r++) {
          const y = 22 + r * 18;
          g.fillStyle = "#1c2029";
          g.fillRect(x + 6, y, 100, 13);
          for (let k = 0; k < 5; k++) {
            const on = random(`led${c}-${r}-${k}`);
            g.fillStyle = on < 0.5 ? "#ef4444" : on < 0.8 ? "#22c55e" : "#1f2937";
            g.fillRect(x + 12 + k * 8, y + 4, 4, 4);
          }
          g.fillStyle = "#0b0d12";
          for (let k = 0; k < 6; k++) g.fillRect(x + 60 + k * 7, y + 3, 3, 8);
        }
      }
    } else if (kind === "tech") {
      g.fillStyle = "#04121b";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(34,211,238,0.35)";
      g.lineWidth = 2;
      const R = 32;
      for (let y = 0; y < h + R; y += R * 1.5) {
        for (let x = 0; x < w + R; x += R * 1.732) {
          const ox = (Math.round(y / (R * 1.5)) % 2) * R * 0.866;
          g.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
            g.lineTo(x + ox + Math.cos(a) * R * 0.95, y + Math.sin(a) * R * 0.95);
          }
          g.closePath();
          if (random(`hx${x}-${y}`) < 0.12) {
            g.fillStyle = "rgba(34,211,238,0.25)";
            g.fill();
          }
          g.stroke();
        }
      }
    } else {
      // home / living: wallpaper with subtle damask stripes + wainscot panel at the bottom
      const base = kind === "home" ? "#3a2c22" : "#4a3524";
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) {
        g.fillStyle = `rgba(255,220,170,${x % 64 ? 0.03 : 0.07})`;
        g.fillRect(x, 0, 16, h * 0.7);
      }
      for (let k = 0; k < 40; k++) {
        g.fillStyle = "rgba(255,230,190,0.05)";
        g.beginPath();
        g.arc(16 + (k % 8) * 64, 40 + Math.floor(k / 8) * 70, 9, 0, 7);
        g.fill();
      }
      g.fillStyle = "#2a1d14";
      g.fillRect(0, h * 0.7, w, h * 0.3);
      g.strokeStyle = "rgba(255,210,160,0.12)";
      g.lineWidth = 3;
      for (let x = 12; x < w; x += 128) g.strokeRect(x, h * 0.74, 104, h * 0.2);
      g.fillStyle = "#c08a4a";
      g.fillRect(0, h * 0.7 - 6, w, 6);
    }
  }, 512, 512);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** Front of a server rack: 1U units with status LEDs and vents. */
const rackTex = () =>
  canvasTex("rackface", (g, w, h) => {
    g.fillStyle = "#11141b";
    g.fillRect(0, 0, w, h);
    for (let r = 0; r < 24; r++) {
      const y = 8 + r * 21;
      g.fillStyle = r % 5 === 0 ? "#2a303c" : "#1b2029";
      g.fillRect(8, y, w - 16, 17);
      for (let k = 0; k < 4; k++) {
        const on = random(`rk${r}-${k}`);
        g.fillStyle = on < 0.45 ? "#ef4444" : on < 0.8 ? "#22c55e" : "#38bdf8";
        g.fillRect(16 + k * 10, y + 6, 5, 5);
      }
      g.fillStyle = "#0b0d12";
      for (let k = 0; k < 14; k++) g.fillRect(80 + k * 9, y + 4, 4, 10);
      g.fillStyle = "#64748b";
      g.fillRect(w - 40, y + 5, 22, 7);
    }
  }, 256, 512);

/** City skyline at night for the room windows. */
const skylineTex = () =>
  canvasTex("skyline", (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#0b1033");
    sky.addColorStop(0.7, "#3b1d5a");
    sky.addColorStop(1, "#f97316");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 60; k++) {
      g.fillStyle = "rgba(255,255,255,0.7)";
      g.fillRect(random(`st${k}`) * w, random(`sty${k}`) * h * 0.4, 2, 2);
    }
    for (let layer = 0; layer < 2; layer++) {
      let x = 0;
      while (x < w) {
        const bw = 30 + random(`bw${layer}${x}`) * 50;
        const bh = h * (0.25 + random(`bh${layer}${x}`) * (layer ? 0.45 : 0.3));
        g.fillStyle = layer ? "#0a0a16" : "#1e1b3a";
        g.fillRect(x, h - bh, bw, bh);
        for (let y = h - bh + 8; y < h - 6; y += 12)
          for (let wx = x + 5; wx < x + bw - 6; wx += 9)
            if (random(`lw${layer}${wx}${y}`) < (layer ? 0.35 : 0.2)) {
              g.fillStyle = random(`lc${wx}${y}`) < 0.7 ? "#fde68a" : "#93c5fd";
              g.fillRect(wx, y, 4, 6);
            }
        x += bw + 4;
      }
    }
  }, 512, 256);

const SplitSet: React.FC<SetProps> = ({ a, cfg, n, f, active, accent }) => {
  const Z = (n - 1) * SPLIT_Z;
  const deep = cfg.style === "deepfake";
  const [leftName, rightName] = cfg.sides ?? (deep ? ["THẬT", "GIẢ"] : ["KẺ TẤN CÔNG", "BẠN"]);
  const leftC = deep ? "#fbbf24" : "#ef4444";
  const rightC = deep ? "#22d3ee" : "#fbbf24";
  const wood = useMemo(() => woodTex(), []);
  const grid = useMemo(() => tileTex(deep ? "dfgrid" : "concrete", deep ? "#06121c" : "#1a1c22", deep ? "#0e7490" : "#23262e", 40), [deep]);
  return (
    <group>
      <Rig key3={[0, 12, 6]} keyI={1.2} fog={["#05060b", 18, 55]} rimC={rightC} fillC={leftC} target={[0, 0, -Z / 2]} shadowExt={Z / 2 + 10} />
      {/* left floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-12.5, 0, -Z / 2]}>
        <planeGeometry args={[25, Z + 40]} />
        {deep ? <meshStandardMaterial map={wood} roughness={0.55} /> : <meshStandardMaterial map={grid} roughness={0.85} metalness={0.2} />}
      </mesh>
      {/* right floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12.5, 0, -Z / 2]}>
        <planeGeometry args={[25, Z + 40]} />
        {deep ? <meshStandardMaterial map={grid} emissiveMap={grid} emissive="#22d3ee" emissiveIntensity={0.1} roughness={0.5} metalness={0.4} envMapIntensity={0.3} /> : <meshStandardMaterial map={wood} roughness={0.55} />}
      </mesh>
      {/* the divider: a glowing seam of light */}
      <mesh position={[0, 2.6, -Z / 2]}>
        <boxGeometry args={[0.04, 5.2, Z + 40]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.025} depthWrite={false} toneMapped={false} />
      </mesh>
      {[0.02].map((y) => (
        <mesh key={y} position={[0, y, -Z / 2]}>
          <boxGeometry args={[0.03, 0.02, Z + 40]} />
          {neon("#ffffff", 1.4)}
        </mesh>
      ))}
      {Array.from({ length: 24 }, (_, k) => {
        const z = 8 - (((f * 0.05 + k * ((Z + 30) / 24)) % (Z + 30)));
        return (
          <mesh key={k} position={[0, 0.3 + (k % 5) * 1.0, z]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            {neon(k % 2 ? leftC : rightC, 3)}
          </mesh>
        );
      })}
      <Label3D p={[-3.2, 0.03, 5.2]} r={[-Math.PI / 2, 0, 0]} text={leftName} color={leftC} w={4.2} h={1.0} size={160} />
      <Label3D p={[3.2, 0.03, 5.2]} r={[-Math.PI / 2, 0, 0]} text={rightName} color={rightC} w={4.2} h={1.0} size={160} />
      {/* side walls: textured, tall, with pillars + skirting + a neon cove line */}
      {[-1, 1].map((sd) => {
        const kind = deep ? (sd < 0 ? "living" : "tech") : sd < 0 ? "server" : "home";
        const tx = wallTex(kind as any).clone();
        tx.needsUpdate = true;
        tx.repeat.set((Z + 40) / (kind === "server" ? 4 : 5), kind === "server" ? 2 : 1.6);
        const glowC = sd < 0 ? leftC : rightC;
        return (
          <group key={sd} position={[sd * 11, 0, -Z / 2]}>
            <mesh position={[0, 4.25, 0]} rotation={[0, -sd * Math.PI / 2, 0]} userData={{ noGuard: true }}>
              <planeGeometry args={[Z + 40, 8.5]} />
              <meshStandardMaterial map={tx} roughness={0.8} metalness={kind === "server" ? 0.4 : 0.05} emissiveMap={kind === "server" || kind === "tech" ? tx : undefined} emissive={kind === "server" || kind === "tech" ? "#ffffff" : "#000000"} emissiveIntensity={kind === "server" ? 0.35 : 0.25} />
            </mesh>
            <mesh position={[-sd * 0.05, 0.12, 0]}>
              <boxGeometry args={[0.1, 0.24, Z + 40]} />
              {mat(kind === "living" || kind === "home" ? "#1c130d" : "#0b0d12", { roughness: 0.6 })}
            </mesh>
            <mesh position={[-sd * 0.08, 5.6, 0]}>
              <boxGeometry args={[0.04, 0.04, Z + 40]} />
              {neon(glowC, 1.2)}
            </mesh>
            {Array.from({ length: Math.ceil((Z + 40) / 6.6) }, (_, k) => (
              <mesh key={k} position={[-sd * 0.2, 4.25, -(Z + 40) / 2 + 3.3 + k * 6.6]}>
                <boxGeometry args={[0.4, 8.5, 0.5]} />
                {metal(kind === "living" || kind === "home" ? "#2a1d14" : "#151922", { m: 0.5 })}
              </mesh>
            ))}
          </group>
        );
      })}
      {/* overhead truss + hanging lamps (open, so top-down views still see through) */}
      {Array.from({ length: Math.ceil((Z + 24) / 6.6) }, (_, k) => {
        const z = 10 - k * 6.6;
        return (
          <group key={k} position={[0, 6.4, z]}>
            {[-6, 6].map((x) => (
              <group key={x} position={[x, -0.05, 0]}>
                <mesh position={[0, -0.6, 0]}>
                  <cylinderGeometry args={[0.008, 0.008, 1.2, 6]} />
                  {mat("#111")}
                </mesh>
                <mesh position={[0, -1.25, 0]}>
                  <coneGeometry args={[0.35, 0.3, 24, 1, true]} />
                  {metal("#2b2f38", { m: 0.8 })}
                </mesh>
                <mesh position={[0, -1.33, 0]}>
                  <sphereGeometry args={[0.09, 12, 10]} />
                  {neon(x < 0 ? (deep ? "#fde68a" : "#fca5a5") : deep ? "#a5f3fc" : "#fde68a", 2)}
                </mesh>
              </group>
            ))}
          </group>
        );
      })}
      {/* far end wall with the episode sign */}
      <mesh position={[0, 4.25, -Z - 14]} userData={{ noGuard: true }}>
        <planeGeometry args={[22, 8.5]} />
        <meshStandardMaterial color="#0c0f16" roughness={0.9} />
      </mesh>
      <Label3D p={[-5.5, 4.2, -Z - 13.9]} text={leftName} color={leftC} w={7} h={1.6} size={170} />
      <Label3D p={[5.5, 4.2, -Z - 13.9]} text={rightName} color={rightC} w={7} h={1.6} size={170} />
      {/* dressing per station */}
      {Array.from({ length: n }, (_, i) => {
        const sd = side(i);
        const z = -i * SPLIT_Z;
        const attacker = !deep && sd < 0;
        const victim = !deep && sd > 0;
        const real = deep && sd < 0;
        return (
          <group key={i} position={[sd * 7.2, 0, z]}>
            {attacker && (
              <group>
                {[-1.2, 0, 1.2].map((dz, k) => (
                  <group key={k} position={[sd * 1.6, 0, dz - 1]}>
                    <mesh position={[0, 1.4, 0]} geometry={roundedBoxGeo(0.9, 2.8, 1.0, 0.04)}>
                      {metal("#2a2f3a", { m: 0.7 })}
                    </mesh>
                    {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ry, q) => (
                      <mesh key={q} position={[Math.sin(ry) * 0.455, 1.42, Math.cos(ry) * 0.505]} rotation={[0, ry, 0]}>
                        <planeGeometry args={[q % 2 ? 0.92 : 0.82, 2.6]} />
                        <meshStandardMaterial map={rackTex()} emissiveMap={rackTex()} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.5} metalness={0.4} />
                      </mesh>
                    ))}
                    {Array.from({ length: 10 }, (_, j) => (
                      <mesh key={j} position={[-sd * 0.46, 0.4 + j * 0.24, 0]} rotation={[0, sd > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
                        <planeGeometry args={[0.7, 0.04]} />
                        {neon(Math.floor(f / 6 + j * 3 + k) % 4 ? "#ef4444" : "#22c55e", 2)}
                      </mesh>
                    ))}
                  </group>
                ))}
                <group position={[-sd * 0.6, 0, 1.6]} rotation={[0, sd * 0.6, 0]}>
                  <RBox p={[0, 0.78, 0]} s={[1.8, 0.06, 0.8]} c="#18181b" rad={0.02} />
                  {[-0.6, 0, 0.6].map((x, k) => (
                    <group key={k} position={[x, 1.25, -0.2]} rotation={[0, -x * 0.5, 0]}>
                      <RBox s={[0.56, 0.36, 0.03]} c="#09090b" rad={0.01} />
                      <mesh position={[0, 0, 0.02]}>
                        <planeGeometry args={[0.52, 0.32]} />
                        <meshBasicMaterial map={codeTex((i * 3 + k) % 4, Math.floor(f / 4) % 24, "#22c55e")} toneMapped={false} />
                      </mesh>
                    </group>
                  ))}
                  <Person p={[0, 0, 0.8]} r={Math.PI} color="#111827" seed={7} sit f={f} />
                </group>
                <pointLight position={[0, 3, 1]} color="#ef4444" intensity={5} distance={8} decay={1.6} />
              </group>
            )}
            {victim && (
              <group>
                <RBox p={[sd * 1.8, 0.45, 0]} s={[0.9, 0.9, 2.4]} c="#475569" rad={0.12} ro={0.9} />
                <RBox p={[sd * 2.2, 0.95, 0]} s={[0.3, 0.9, 2.4]} c="#475569" rad={0.12} ro={0.9} />
                <Model a={a} id="potted_plant_01" p={[sd * 1.4, 0, -2.0]} s={1.0} />
                <Model a={a} id="desk_lamp_arm_01" p={[-sd * 0.2, 0.75, 1.9]} s={1.1} />
                <RBox p={[-sd * 0.2, 0.37, 1.9]} s={[0.8, 0.74, 0.6]} c="#8b5a2b" rad={0.03} ro={0.6} />
                {/* window with the night city */}
                <group position={[sd * 3.72, 2.9, 0]} rotation={[0, -sd * Math.PI / 2, 0]}>
                  <mesh>
                    <planeGeometry args={[3.2, 2.2]} />
                    <meshBasicMaterial map={skylineTex()} color="#9a9a9a" toneMapped={false} />
                  </mesh>
                  {[[0, 1.14, 3.4, 0.1], [0, -1.14, 3.4, 0.1], [-1.65, 0, 0.1, 2.4], [1.65, 0, 0.1, 2.4], [0, 0, 0.06, 2.2], [0, 0.2, 3.2, 0.05]].map(([x, y, w, h], k) => (
                    <mesh key={k} position={[x, y, 0.03]}>
                      <boxGeometry args={[w, h, 0.08]} />
                      {mat("#e7e5e4", { roughness: 0.5 })}
                    </mesh>
                  ))}
                </group>
                <pointLight position={[0, 2.6, 1]} color="#fbbf24" intensity={4} distance={8} decay={1.6} />
              </group>
            )}
            {real && (
              <group>
                <Model a={a} id="potted_plant_01" p={[sd * 1.8, 0, -1.6]} s={1.1} />
                <Model a={a} id="modern_arm_chair_01" p={[sd * 1.2, 0, 1.6]} r={[0, sd * -2.2, 0]} />
                <Model a={a} id="standing_picture_frame_01" p={[sd * 1.6, 0.74, 0.2]} r={[0, sd * -1.9, 0]} s={1.6} />
                <RBox p={[sd * 1.6, 0.37, 0.2]} s={[0.7, 0.74, 0.5]} c="#6b4226" rad={0.03} ro={0.6} />
                <group position={[sd * 3.72, 2.9, 0]} rotation={[0, -sd * Math.PI / 2, 0]}>
                  <mesh>
                    <planeGeometry args={[3.2, 2.2]} />
                    <meshBasicMaterial map={skylineTex()} color="#9a9a9a" toneMapped={false} />
                  </mesh>
                  {[[0, 1.14, 3.4, 0.1], [0, -1.14, 3.4, 0.1], [-1.65, 0, 0.1, 2.4], [1.65, 0, 0.1, 2.4], [0, 0, 0.06, 2.2]].map(([x, y, w, h], k) => (
                    <mesh key={k} position={[x, y, 0.03]}>
                      <boxGeometry args={[w, h, 0.08]} />
                      {mat("#d6c7b0", { roughness: 0.5 })}
                    </mesh>
                  ))}
                </group>
                <pointLight position={[0, 3, 1]} color="#fde68a" intensity={5} distance={8} decay={1.6} />
              </group>
            )}
            {deep && sd > 0 && (
              <group>
                {/* floating wireframe faces */}
                {[0, 1].map((k) => (
                  <group key={k} position={[sd * 1.8, 2.1 + k * 0.5, -1 + k * 1.6]} rotation={[0, f * 0.01 * (k ? 1 : -1), 0]}>
                    <mesh scale={[0.7, 0.9, 0.7]}>
                      <icosahedronGeometry args={[1, 2]} />
                      <meshBasicMaterial color="#22d3ee" wireframe toneMapped={false} transparent opacity={0.6} />
                    </mesh>
                  </group>
                ))}
                {Array.from({ length: 3 }, (_, k) => (
                  <mesh key={k} position={[sd * 0.4, ((f * 0.02 + k * 1.2) % 3.6), 0]}>
                    <boxGeometry args={[3.6, 0.01, 4]} />
                    <meshBasicMaterial color="#22d3ee" transparent opacity={0.02} toneMapped={false} depthWrite={false} />
                  </mesh>
                ))}
                <pointLight position={[0, 3, 1]} color="#22d3ee" intensity={1.8} distance={8} decay={1.6} />
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};

export const split: Layout = {
  place: (i) => ({ p: [side(i) * 3.5, 0, -i * SPLIT_Z], yaw: side(i) * -0.42, s: 1 }),
  overview: (n, view) => {
    const Z = (n - 1) * SPLIT_Z;
    return view === "b" ? { pos: [2.2, 11, 7], look: [0, 0, -Z / 2] } : { pos: [2.6, 3.8, 10], look: [-0.6, 1.4, -Z * 0.4] };
  },
  Set: SplitSet,
  models: ["potted_plant_01", "desk_lamp_arm_01", "modern_arm_chair_01", "standing_picture_frame_01"],
  env: 0.4,
};

// =============================================================== DIORAMA ======
const PLINTH_Y = 1.2;
const DIO_R = 4.7;
const dioAngle = (i: number, n: number) => (i / n) * Math.PI * 2 + 0.35;

const continentsTex = () =>
  canvasTex("continents", (g, w, h) => {
    g.fillStyle = "#0b3b6f";
    g.fillRect(0, 0, w, h);
    const blob = (cx: number, cy: number, r: number, seed: number) => {
      g.beginPath();
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * Math.PI * 2;
        const rr = r * (0.7 + 0.5 * random(`cb${seed}-${k % 40}`));
        g.lineTo(cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr);
      }
      g.fill();
    };
    g.fillStyle = "#3f7d45";
    [[180, 160, 70, 1], [250, 330, 60, 2], [520, 150, 80, 3], [560, 300, 55, 4], [800, 200, 70, 5], [850, 380, 50, 6], [700, 420, 30, 7], [420, 260, 40, 8]].forEach(([x, y, r, s]) => blob(x, y, r, s));
    g.fillStyle = "#e2e8f0";
    g.fillRect(0, 0, w, 26);
    g.fillRect(0, h - 26, w, 26);
  }, 1024, 512);

const OceanTop: React.FC<{ f: number; accent: string }> = ({ f, accent }) => (
  <group position={[0, PLINTH_Y, 0]}>
    {/* glass tank showing the water column */}
    <mesh position={[0, -0.75, 0]}>
      <cylinderGeometry args={[7.2, 7.2, 1.5, 96, 1, true]} />
      <meshPhysicalMaterial color="#38bdf8" transparent opacity={0.16} roughness={0.2} envMapIntensity={0.25} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
    <mesh position={[0, -1.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[7.15, 96]} />
      {mat("#c2a878", { roughness: 0.95 })}
    </mesh>
    {/* water surface */}
    <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, f * 0.001]}>
      <circleGeometry args={[7.15, 96]} />
      <meshPhysicalMaterial color="#0e7490" transparent opacity={0.6} roughness={0.3} metalness={0.1} envMapIntensity={0.3} depthWrite={false} />
    </mesh>
    {/* seabed cable glowing across the tank */}
    <Tube pts={[[-7, -1.25, 1.5], [-3, -1.2, -0.5], [0, -1.22, 1], [3.5, -1.2, -1.2], [7, -1.25, 0.5]]} c={accent} r={0.05} ei={2.5} seg={80} />
    {Array.from({ length: 8 }, (_, k) => {
      const tt = (f * 0.004 + k / 8) % 1;
      const x = -7 + tt * 14;
      return (
        <mesh key={k} position={[x, -1.15 + 0.03 * Math.sin(x), Math.sin(x * 0.6) * 1.2]}>
          <sphereGeometry args={[0.07, 10, 10]} />
          {neon("#ffffff", 4)}
        </mesh>
      );
    })}
    {/* two coasts with towns */}
    {[-1, 1].map((sx) => (
      <group key={sx} position={[sx * 6.2, 0, 0]}>
        <mesh position={[0, -0.6, 0]}>
          <cylinderGeometry args={[1.4, 1.8, 1.4, 7]} />
          {mat("#4d7c3a", { roughness: 0.9, flatShading: true })}
        </mesh>
        {Array.from({ length: 6 }, (_, k) => (
          <mesh key={k} position={[-0.6 + (k % 3) * 0.6, 0.25 + (k % 2) * 0.15, -0.4 + Math.floor(k / 3) * 0.7]}>
            <boxGeometry args={[0.35, 0.5 + (k % 2) * 0.3, 0.35]} />
            <meshStandardMaterial color="#1e293b" emissive="#fde68a" emissiveMap={windowsTex()} emissiveIntensity={0.8} />
          </mesh>
        ))}
      </group>
    ))}
    {/* a ship crossing */}
    <group position={[-4 + ((f * 0.01) % 8), 0.08, 2.6]} rotation={[0, Math.PI / 2, 0]}>
      <RBox s={[0.35, 0.18, 1.2]} c="#f8fafc" rad={0.05} />
      <RBox p={[0, 0.18, -0.2]} s={[0.25, 0.2, 0.35]} c="#ef4444" rad={0.03} />
    </group>
  </group>
);

const CityTop: React.FC<{ f: number; accent: string; n: number }> = ({ f, accent, n }) => {
  const blocks = useMemo(() => {
    const out: { p: V3; h: number; w: number }[] = [];
    for (let x = -6; x <= 6; x += 0.9)
      for (let z = -6; z <= 6; z += 0.9) {
        const r = Math.hypot(x, z);
        if (r > 6.6 || (r > DIO_R - 1.4 && r < DIO_R + 1.4) || r < 1.2) continue;
        out.push({ p: [x, 0, z], h: 0.25 + Math.pow(random(`cty${x}${z}`), 2) * (r < 3 ? 2.2 : 0.9), w: 0.55 + random(`ctw${x}${z}`) * 0.2 });
      }
    return out;
  }, []);
  const tex = useMemo(() => windowsTex(), []);
  return (
    <group position={[0, PLINTH_Y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[7.2, 96]} />
        <meshStandardMaterial map={tileTex("road", "#1f2937", "#475569", 14)} roughness={0.8} />
      </mesh>
      {blocks.map((b, k) => (
        <mesh key={k} position={[b.p[0], b.h / 2, b.p[2]]}>
          <boxGeometry args={[b.w, b.h, b.w]} />
          <meshStandardMaterial color="#334155" emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.7} roughness={0.6} metalness={0.3} />
        </mesh>
      ))}
      {/* traffic dots on the ring road */}
      {Array.from({ length: 30 }, (_, k) => {
        const an = (k / 30) * Math.PI * 2 + f * 0.004 * (k % 2 ? 1 : -1);
        const r = DIO_R + (k % 2 ? 1.0 : -1.0);
        return (
          <mesh key={k} position={[Math.sin(an) * r, 0.05, Math.cos(an) * r]}>
            <boxGeometry args={[0.1, 0.06, 0.18]} />
            {neon(k % 2 ? "#f8fafc" : "#ef4444", 3)}
          </mesh>
        );
      })}
      {/* data arcs between the station plazas */}
      {Array.from({ length: n }, (_, i) => {
        const a1 = dioAngle(i, n), a2 = dioAngle((i + 1) % n, n);
        const p1: V3 = [Math.sin(a1) * DIO_R, 0.3, Math.cos(a1) * DIO_R], p2: V3 = [Math.sin(a2) * DIO_R, 0.3, Math.cos(a2) * DIO_R];
        const m: V3 = [(p1[0] + p2[0]) * 0.5, 3.0, (p1[2] + p2[2]) * 0.5];
        const tt = (f * 0.012 + i * 0.2) % 1;
        const q = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...p1), new THREE.Vector3(...m), new THREE.Vector3(...p2)).getPoint(tt);
        return (
          <group key={i}>
            <Tube pts={[p1, m, p2]} c={accent} r={0.007} ei={0.9} seg={40} />
            <mesh position={[q.x, q.y, q.z]}>
              <sphereGeometry args={[0.08, 10, 10]} />
              {neon("#ffffff", 4)}
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

const GlobeTop: React.FC<{ f: number; accent: string }> = ({ f, accent }) => (
  <group position={[0, PLINTH_Y + 2.9, 0]}>
    <Earth r={2.3} f={f} />
    {/* orbital shells with satellites */}
    {[0, 1, 2, 3].map((k) => (
      <group key={k} rotation={[0.9 + k * 0.35, k * 0.8, 0.2 * k]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.85 + k * 0.08, 0.006, 6, 160]} />
          <meshBasicMaterial color="#93c5fd" transparent opacity={0.4} toneMapped={false} />
        </mesh>
        {Array.from({ length: 10 }, (_, j) => {
          const an = (j / 10) * Math.PI * 2 + f * 0.008 * (1 + k * 0.1);
          return (
            <group key={j} position={[Math.cos(an) * (2.85 + k * 0.08), 0, Math.sin(an) * (2.85 + k * 0.08)]} rotation={[0, -an, 0]}>
              <mesh>
                <boxGeometry args={[0.05, 0.03, 0.05]} />
                {mat("#e2e8f0", { metalness: 0.8 })}
              </mesh>
              <mesh position={[0.07, 0, 0]}>
                <boxGeometry args={[0.1, 0.005, 0.04]} />
                {mat("#1e3a8a", { metalness: 0.6, roughness: 0.2 })}
              </mesh>
            </group>
          );
        })}
      </group>
    ))}
    {/* laser links */}
    {Array.from({ length: 4 }, (_, k) => {
      const a1 = k * 1.6 + f * 0.008, a2 = a1 + 0.63;
      return <Tube key={k} pts={[[Math.cos(a1) * 2.9, 0.3, Math.sin(a1) * 2.9], [Math.cos(a2) * 2.9, 0.3, Math.sin(a2) * 2.9]]} c="#ef4444" r={0.008} ei={3} seg={4} />;
    })}
    <pointLight position={[4, 2, 4]} color="#fef3c7" intensity={3} distance={9} decay={1.6} />
  </group>
);

const DioramaSet: React.FC<SetProps> = ({ a, cfg, n, f, active, accent }) => {
  const style = cfg.style ?? "city";
  return (
    <group>
      <Rig key3={[-6, 14, 7]} keyI={1.4} fog={["#06070d", 24, 70]} rimC="#93c5fd" fillC={accent} target={[0, PLINTH_Y, 0]} shadowExt={11} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial map={tileTex("gal", "#151821", "#1f2430", 40)} metalness={0.3} roughness={0.55} />
      </mesh>
      {/* museum plinth */}
      <mesh position={[0, PLINTH_Y / 2 - (style === "ocean" ? 0.75 : 0), 0]}>
        <cylinderGeometry args={[7.6, 7.8, style === "ocean" ? PLINTH_Y - 1.5 : PLINTH_Y, 96]} />
        <meshStandardMaterial color="#1a1f2b" metalness={0.35} roughness={0.7} envMapIntensity={0.4} />
      </mesh>
      <mesh position={[0, style === "ocean" ? PLINTH_Y - 1.5 : PLINTH_Y - 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[7.5, 7.62, 128]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      {/* stanchions with rope around the exhibit */}
      {Array.from({ length: 14 }, (_, k) => {
        const an = (k / 14) * Math.PI * 2;
        return (
          <group key={k} position={[Math.sin(an) * 9.3, 0, Math.cos(an) * 9.3]}>
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 1.0, 12]} />
              <meshStandardMaterial color="#d4a54a" metalness={1} roughness={0.2} />
            </mesh>
            <mesh position={[0, 1.02, 0]}>
              <sphereGeometry args={[0.07, 12, 12]} />
              <meshStandardMaterial color="#d4a54a" metalness={1} roughness={0.2} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[9.3, 0.025, 6, 96]} />
        {mat("#7f1d1d", { roughness: 0.7 })}
      </mesh>
      {/* gallery spotlights from above */}
      {Array.from({ length: 6 }, (_, k) => {
        const an = (k / 6) * Math.PI * 2;
        return (
          <group key={k} position={[Math.sin(an) * 9, 9, Math.cos(an) * 9]}>
            <mesh>
              <cylinderGeometry args={[0.18, 0.26, 0.5, 16]} />
              {mat("#111827", { metalness: 0.8 })}
            </mesh>
            <Glow p={[0, -0.3, 0]} c="#fff7ed" s={0.8} o={0.6} />
          </group>
        );
      })}
      {style === "ocean" && <OceanTop f={f} accent={accent} />}
      {style === "city" && <CityTop f={f} accent={accent} n={n} />}
      {style === "globe" && <GlobeTop f={f} accent={accent} />}
      {/* plazas/islands under each station */}
      {Array.from({ length: n }, (_, i) => {
        const an = dioAngle(i, n);
        const on = i === active;
        return (
          <group key={i} position={[Math.sin(an) * DIO_R, PLINTH_Y, Math.cos(an) * DIO_R]}>
            <mesh position={[0, style === "ocean" ? 0.0 : 0.05, 0]}>
              <cylinderGeometry args={[1.25, style === "ocean" ? 1.5 : 1.3, style === "ocean" ? 0.5 : 0.1, 40]} />
              {style === "ocean" ? mat("#d6c08f", { roughness: 0.95, flatShading: true }) : <meshStandardMaterial color="#2b3447" metalness={0.4} roughness={0.6} envMapIntensity={0.4} />}
            </mesh>
            <mesh position={[0, style === "ocean" ? 0.26 : 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.18, 1.24, 64]} />
              <meshBasicMaterial color={cfg.stations[i]?.color ?? accent} toneMapped={false} transparent opacity={on ? 1 : 0.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

export const diorama: Layout = {
  place: (i, n, cfg) => {
    const an = dioAngle(i, n);
    return { p: [Math.sin(an) * DIO_R, PLINTH_Y + (cfg.style === "ocean" ? 0.25 : 0.1), Math.cos(an) * DIO_R], yaw: an, s: 0.62 };
  },
  overview: (n, view, cfg) =>
    view === "b" ? { pos: [0.4, 17, 4], look: [0, PLINTH_Y, 0] } : { pos: [0, 8.5, 14.5], look: [0, PLINTH_Y + (cfg.style === "globe" ? 2.4 : 0.6), 0] },
  center: () => [0, 0, 0],
  Set: DioramaSet,
  env: 0.45,
};

// =============================================================== NETWORK ======
const netPlace = (i: number) => {
  const an = i * 1.12;
  return { p: [Math.sin(an) * 6.0, i * 1.25, Math.cos(an) * 6.0] as V3, an };
};

const NetworkSet: React.FC<SetProps> = ({ cfg, n, f, active, accent }) => {
  const H = (n - 1) * 1.25;
  const sky = useMemo(() => {
    const g = new THREE.SphereGeometry(150, 32, 16);
    const cols: number[] = [];
    const top = new THREE.Color("#04030c"), mid = new THREE.Color("#120c2e"), low = new THREE.Color("#0b1a3a");
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k) / 150;
      const c = y > 0 ? mid.clone().lerp(top, Math.min(1, y * 1.5)) : mid.clone().lerp(low, Math.min(1, -y * 2));
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    return g;
  }, []);
  const neurons = useMemo(() => {
    const pts: V3[] = Array.from({ length: 60 }, (_, k) => {
      const u = random(`nu${k}`) * Math.PI * 2, v = Math.acos(2 * random(`nv${k}`) - 1), r = 1.6 + random(`nr${k}`) * 0.6;
      return [Math.sin(v) * Math.cos(u) * r, Math.cos(v) * r, Math.sin(v) * Math.sin(u) * r];
    });
    const pos: number[] = [];
    pts.forEach((p, k) => {
      for (let j = 0; j < 3; j++) {
        const q = pts[Math.floor(random(`nl${k}-${j}`) * pts.length)];
        pos.push(...p, ...q);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return { g, pts };
  }, []);
  return (
    <group>
      <Rig key3={[-6, 14, 8]} keyI={1.3} fog={["#070514", 26, 80]} rimC="#a78bfa" fillC={accent} target={[0, H / 2, 0]} shadowExt={14} />
      <mesh geometry={sky}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} />
      </mesh>
      {Array.from({ length: 160 }, (_, k) => (
        <mesh key={k} position={[(random(`sx${k}`) - 0.5) * 80, (random(`sy${k}`) - 0.3) * 50, (random(`sz${k}`) - 0.5) * 80]}>
          <sphereGeometry args={[0.04 + random(`ss${k}`) * 0.06, 6, 6]} />
          <meshBasicMaterial color="#c7d2fe" toneMapped={false} fog={false} />
        </mesh>
      ))}
      {/* neural core */}
      <group position={[0, H / 2 + 0.5, 0]} rotation={[0, f * 0.004, 0]}>
        <lineSegments geometry={neurons.g}>
          <lineBasicMaterial color={accent} transparent opacity={0.35} toneMapped={false} />
        </lineSegments>
        {neurons.pts.map((p, k) => (
          <mesh key={k} position={p}>
            <sphereGeometry args={[0.05, 8, 8]} />
            {neon(k % 3 ? accent : "#ffffff", 1.5 + 2 * Math.max(0, Math.sin(f * 0.08 + k)))}
          </mesh>
        ))}
        <mesh>
          <icosahedronGeometry args={[1.0, 1]} />
          <meshStandardMaterial color="#0b1020" metalness={0.9} roughness={0.15} />
        </mesh>
        <Glow c={accent} s={4} o={0.35} />
      </group>
      {/* floating islands */}
      {Array.from({ length: n }, (_, i) => {
        const { p } = netPlace(i);
        const on = i === active;
        const c = cfg.stations[i]?.color ?? accent;
        const bob = Math.sin(f * 0.02 + i) * 0.05;
        return (
          <group key={i}>
            <group position={[p[0], p[1] + bob, p[2]]}>
              <mesh position={[0, -1.2, 0]} scale={[1, 1.4, 1]}>
                <coneGeometry args={[2.2, 2.0, 9, 3]} />
                <meshStandardMaterial color="#3b3f52" roughness={0.95} flatShading />
              </mesh>
              <mesh position={[0, -0.05, 0]}>
                <cylinderGeometry args={[2.3, 2.25, 0.25, 9]} />
                <meshStandardMaterial color="#4b5563" roughness={0.9} flatShading />
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[2.0, 2.0, 0.1, 48]} />
                {metal("#1e2638", { rep: 2 })}
              </mesh>
              <mesh position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.92, 1.98, 64]} />
                <meshBasicMaterial color={c} toneMapped={false} transparent opacity={on ? 1 : 0.4} />
              </mesh>
              {/* hanging roots/crystals */}
              {[0, 1, 2].map((k) => (
                <mesh key={k} position={[Math.cos(k * 2.1) * 0.9, -2.6, Math.sin(k * 2.1) * 0.9]} rotation={[Math.PI, 0, 0]}>
                  <coneGeometry args={[0.18, 0.8, 5]} />
                  {neon(c, 0.8)}
                </mesh>
              ))}
            </group>
            {/* cable to the core */}
            <Tube pts={[[p[0] * 0.92, p[1] - 0.2, p[2] * 0.92], [p[0] * 0.5, (p[1] + H / 2) / 2 - 1, p[2] * 0.5], [p[0] * 0.2, H / 2 + 0.5, p[2] * 0.2]]} c={c} r={on ? 0.03 : 0.012} ei={on ? 2.5 : 0.7} seg={30} />
            {i < n - 1 &&
              (() => {
                const q = netPlace(i + 1).p;
                const tt = (f * 0.012) % 1;
                const mid: V3 = [(p[0] + q[0]) / 2 * 1.15, (p[1] + q[1]) / 2 + 0.6, (p[2] + q[2]) / 2 * 1.15];
                const pt = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...p), new THREE.Vector3(...mid), new THREE.Vector3(...q)).getPoint(tt);
                return (
                  <group>
                    <Tube pts={[[p[0], p[1] + 0.2, p[2]], mid, [q[0], q[1] + 0.2, q[2]]]} c="#e0e7ff" r={0.01} ei={1.2} seg={30} />
                    <mesh position={[pt.x, pt.y + 0.2, pt.z]}>
                      <sphereGeometry args={[0.08, 10, 10]} />
                      {neon("#ffffff", 4)}
                    </mesh>
                  </group>
                );
              })()}
          </group>
        );
      })}
    </group>
  );
};

export const network: Layout = {
  place: (i) => {
    const { p, an } = netPlace(i);
    return { p: [p[0], p[1] + 0.12, p[2]], yaw: an, s: 1 };
  },
  overview: (n, view) => {
    const H = (n - 1) * 1.25;
    return view === "b" ? { pos: [11, H + 9, 11], look: [0, H / 2, 0] } : { pos: [0.5, H / 2 + 2.5, 17], look: [0, H / 2, 0] };
  },
  center: () => [0, 0, 0],
  Set: NetworkSet,
  propLift: 0.17,
  env: 0.4,
};

// ================================================================= MICRO ======
const MICRO_Z = 6.4;
const microSide = (i: number) => (i % 2 ? 1 : -1);

const MicroSet: React.FC<SetProps> = ({ cfg, n, f, active, accent }) => {
  const Z = (n - 1) * MICRO_Z;
  const graphite = useMemo(() => {
    const t = canvasTex("graphite", (g, w, h) => {
      g.fillStyle = "#111318";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 10) {
        g.fillStyle = `rgba(148,163,184,${0.08 + random(`gr${y}`) * 0.18})`;
        g.fillRect(0, y, w, 4);
      }
    }, 256, 256);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(30, 3);
    return t;
  }, []);
  const crystals = useMemo(() => Array.from({ length: 140 }, (_, k) => ({ z: 6 - random(`mcz${k}`) * (Z + 16), y: 0.3 + random(`mcy${k}`) * 5, s: 0.2 + random(`mcs${k}`) * 0.45, r: random(`mcr${k}`) * 3 })), [Z]);
  return (
    <group>
      <Rig key3={[0, 10, 6]} keyI={1.0} hemi={["#99f6e4", "#0b1020", 0.5]} fog={["#06131a", 10, 42]} rimC="#22d3ee" fillC={accent} target={[0, 0, -Z / 2]} shadowExt={Z / 2 + 8} />
      {/* separator floor: translucent porous membrane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -Z / 2]}>
        <planeGeometry args={[14, Z + 40]} />
        <meshStandardMaterial map={tileTex("sep", "#c7d2fe", "#94a3b8", 80, true)} color="#4b5878" roughness={0.45} metalness={0.3} />
      </mesh>
      {/* anode (graphite layers) on the left */}
      <mesh position={[-6.5, 3.2, -Z / 2]}>
        <boxGeometry args={[1, 6.4, Z + 40]} />
        <meshStandardMaterial map={graphite} roughness={0.7} metalness={0.4} />
      </mesh>
      {Array.from({ length: 8 }, (_, k) => (
        <mesh key={k} position={[-5.9, 0.6 + k * 0.75, -Z / 2]}>
          <boxGeometry args={[0.25, 0.08, Z + 40]} />
          {mat("#1f2937", { metalness: 0.5, roughness: 0.4 })}
        </mesh>
      ))}
      <Label3D p={[-5.9, 6.0, 4]} r={[0, Math.PI / 2, 0]} text="CỰC ÂM (GRAPHITE)" color="#94a3b8" w={3.6} h={0.5} size={110} />
      {/* cathode crystals on the right */}
      {crystals.map((c, k) => (
        <mesh key={k} position={[6.0 + (k % 3) * 0.3, c.y, c.z]} rotation={[c.r, c.r * 2, 0]}>
          <octahedronGeometry args={[c.s, 0]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.2} flatShading />
        </mesh>
      ))}
      <mesh position={[6.8, 3.2, -Z / 2]}>
        <boxGeometry args={[0.6, 6.4, Z + 40]} />
        {metal("#94a3b8", { m: 0.95, r: 0.25 })}
      </mesh>
      <Label3D p={[5.7, 6.0, 4]} r={[0, -Math.PI / 2, 0]} text="CỰC DƯƠNG" color="#cbd5e1" w={3.0} h={0.5} size={110} />
      {/* copper foil ceiling */}
      <mesh position={[0, 6.5, -Z / 2]}>
        <boxGeometry args={[14, 0.2, Z + 40]} />
        <meshStandardMaterial color="#b87333" metalness={1} roughness={0.3} />
      </mesh>
      {/* drifting lithium ions */}
      {Array.from({ length: 90 }, (_, k) => {
        const tt = (f * 0.004 + random(`li${k}`)) % 1;
        const dirn = cfg.ionDir ?? 1;
        const x = (dirn > 0 ? 5.5 - tt * 11 : -5.5 + tt * 11);
        return (
          <group key={k} position={[x, 0.5 + random(`liy${k}`) * 5.2, 5 - random(`liz${k}`) * (Z + 12)]}>
            <mesh>
              <sphereGeometry args={[0.06, 10, 10]} />
              {neon("#facc15", 1.7)}
            </mesh>
          </group>
        );
      })}
      {/* electrolyte bubbles */}
      {Array.from({ length: 40 }, (_, k) => (
        <mesh key={k} position={[(random(`eb${k}`) - 0.5) * 9, ((f * 0.01 + random(`eby${k}`) * 6) % 6), 4 - random(`ebz${k}`) * (Z + 10)]}>
          <sphereGeometry args={[0.03 + random(`ebs${k}`) * 0.05, 8, 8]} />
          <meshPhysicalMaterial color="#a5f3fc" transparent opacity={0.4} roughness={0} />
        </mesh>
      ))}
      {/* station platforms */}
      {Array.from({ length: n }, (_, i) => (
        <group key={i} position={[microSide(i) * 2.2, 0, -i * MICRO_Z]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[2.0, 2.2, 0.24, 7]} />
            <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} flatShading />
          </mesh>
          <mesh position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.9, 1.96, 7]} />
            <meshBasicMaterial color={cfg.stations[i]?.color ?? accent} toneMapped={false} transparent opacity={i === active ? 1 : 0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const micro: Layout = {
  place: (i) => ({ p: [microSide(i) * 2.2, 0, -i * MICRO_Z], yaw: microSide(i) * -0.45, s: 1 }),
  overview: (n, view) => {
    const Z = (n - 1) * MICRO_Z;
    return view === "b" ? { pos: [0, 5.6, 6], look: [0, 1, -Z / 2] } : { pos: [0, 2.6, 8.5], look: [0, 1.6, -Z * 0.35] };
  },
  Set: MicroSet,
  env: 0.35,
};

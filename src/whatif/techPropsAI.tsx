/** Station props for "ChatGPT hoạt động thế nào?" */
import React from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Box, Glow, Label3D, Monitor, Person, RBox, Tube, canvasTex, mat, neon, type PropArgs, type V3 } from "./techKit";

const webTex = (k: number) =>
  canvasTex(`web${k}`, (g, w, h) => {
    g.fillStyle = "#f8fafc";
    g.fillRect(0, 0, w, h);
    const hue = ["#3b82f6", "#ef4444", "#22c55e", "#a855f7", "#f59e0b"][k % 5];
    g.fillStyle = hue;
    g.fillRect(0, 0, w, 50);
    g.fillStyle = "#cbd5e1";
    g.fillRect(24, 74, w * 0.45, 120);
    g.fillStyle = "#64748b";
    for (let r = 0; r < 9; r++) g.fillRect(w * 0.52, 80 + r * 22, w * 0.4 - (r % 3) * 30, 9);
    for (let r = 0; r < 8; r++) g.fillRect(24, 220 + r * 24, w - 48 - (r % 4) * 50, 10);
  }, 256, 420);

/** 1. Reading the whole internet: books + web pages stream into a glowing brain cube. */
const Data: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {/* book towers */}
    {[-1.1, -0.65].map((x, k) => (
      <group key={x} position={[x, 0, -0.3 + k * 0.5]}>
        {Array.from({ length: 9 - k * 2 }, (_, j) => (
          <RBox key={j} p={[Math.sin(j * 3) * 0.03, 0.06 + j * 0.12, 0]} s={[0.5, 0.11, 0.36]} c={["#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#a855f7", "#14b8a6"][(j + k) % 6]} r={[0, Math.sin(j * 2.3) * 0.25, 0]} rad={0.015} />
        ))}
      </group>
    ))}
    {/* the model: glass cube with a pulsing core */}
    <group position={[0.65, 1.0, 0]}>
      <mesh rotation={[0, f * 0.01, 0]}>
        <boxGeometry args={[0.9, 0.9, 0.9]} />
        <meshPhysicalMaterial color={color} transmission={0.6} roughness={0.1} thickness={0.5} transparent opacity={0.35} metalness={0.1} />
      </mesh>
      <mesh rotation={[f * 0.02, f * 0.015, 0]}>
        <icosahedronGeometry args={[0.28 + Math.sin(f * 0.15) * 0.02, 1]} />
        {neon(color, 2.6, { wireframe: true })}
      </mesh>
      <mesh>
        <sphereGeometry args={[0.12, 16, 16]} />
        {neon("#ffffff", 4)}
      </mesh>
      <Glow c={color} s={1.8} o={0.45} />
      <mesh position={[0, -0.75, 0]}>
        <cylinderGeometry args={[0.35, 0.45, 0.6, 6]} />
        {mat("#1e293b", { metalness: 0.8, roughness: 0.25 })}
      </mesh>
    </group>
    {/* web pages flying into the cube */}
    {Array.from({ length: 9 }, (_, i) => {
      const t = (f * 0.012 + i / 9) % 1;
      const sx = -1.6 + random(`wx${i}`) * 0.6;
      const sy = 1.6 + random(`wy${i}`) * 1.2;
      const sz = -0.8 + random(`wz${i}`) * 1.6;
      const e = t * t;
      return (
        <mesh key={i} position={[sx + (0.65 - sx) * e, sy + (1.0 - sy) * e, sz * (1 - e)]} rotation={[0.2, 0.6 - t, 0.1]} scale={1 - e * 0.85}>
          <planeGeometry args={[0.32, 0.52]} />
          <meshBasicMaterial map={webTex(i)} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      );
    })}
  </group>
);

const TOKENS = ["Xin", " chào", " các", " bạn", "!"];
const TOK_COLS = ["#f472b6", "#38e8ff", "#facc15", "#4ade80", "#a78bfa"];

/** 2. A sentence splits into colored token blocks. */
const Tokens: React.FC<PropArgs> = ({ f, color }) => {
  const split = Math.min(1, Math.max(0, (Math.sin(f * 0.035) + 0.3) * 1.2));
  return (
    <group position={[0, 0, 0.1]}>
      {TOKENS.map((tk, k) => {
        const x0 = -1.0 + k * 0.5;
        const x = x0 * (1 + split * 0.25);
        const y = 1.0 + split * Math.sin(k * 1.7) * 0.25;
        return (
          <group key={k} position={[x, y, 0]} rotation={[0, 0, split * Math.sin(k * 2.1) * 0.15]}>
            <RBox s={[0.46, 0.34, 0.3]} c={TOK_COLS[k]} e={TOK_COLS[k]} ei={0.35 + split * 0.6} rad={0.05} />
            <Label3D p={[0, 0, 0.16]} text={tk.trim()} color="#0b1020" w={0.44} h={0.22} size={130} />
            <Label3D p={[0, -0.32, 0.05]} text={String(1000 + ((k * 7919) % 9000))} color={TOK_COLS[k]} w={0.44} h={0.14} size={110} o={split} />
          </group>
        );
      })}
      {/* scanner blade */}
      <mesh position={[-1.4 + ((f * 0.02) % 1) * 2.8, 1.0, 0]}>
        <boxGeometry args={[0.02, 0.7, 0.6]} />
        {neon(color, 3, { transparent: true, opacity: 0.8 })}
      </mesh>
      <Person p={[1.35, 0, 0.3]} color="#64748b" seed={2} r={-0.6} f={f} />
    </group>
  );
};

/** 3. Words become points in a vector space; similar words cluster. */
const WORDS: [string, V3, string][] = [
  ["vua", [-0.7, 1.6, 0.1], "#facc15"],
  ["nữ hoàng", [-0.3, 1.85, -0.2], "#facc15"],
  ["mèo", [0.7, 0.9, 0.3], "#4ade80"],
  ["chó", [0.95, 1.15, 0.0], "#4ade80"],
  ["Hà Nội", [-0.6, 0.75, 0.5], "#f472b6"],
  ["Huế", [-0.95, 0.95, 0.2], "#f472b6"],
];
const Vectors: React.FC<PropArgs> = ({ f, color }) => (
  <group rotation={[0, Math.sin(f * 0.01) * 0.4, 0]}>
    {/* axes */}
    {([[1.6, 0, 0], [0, 1.9, 0], [0, 0, 1.4]] as V3[]).map((d, k) => (
      <Tube key={k} pts={[[0, 0.35, 0], [d[0] * 0.5, 0.35 + d[1] * 0.5, d[2] * 0.5], [d[0], 0.35 + d[1], d[2]]]} c={["#ef4444", "#22c55e", "#3b82f6"][k]} r={0.015} ei={1.8} seg={6} />
    ))}
    {/* dust of other words */}
    {Array.from({ length: 60 }, (_, i) => (
      <mesh key={i} position={[(random(`vx${i}`) - 0.5) * 2.6, 0.5 + random(`vy${i}`) * 1.8, (random(`vz${i}`) - 0.5) * 1.6]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        {neon(color, 1.5)}
      </mesh>
    ))}
    {WORDS.map(([w, p, c], k) => (
      <group key={k} position={[p[0], p[1] + Math.sin(f * 0.05 + k) * 0.03, p[2]]}>
        <mesh>
          <sphereGeometry args={[0.07, 16, 16]} />
          {neon(c, 3)}
        </mesh>
        <Glow c={c} s={0.4} o={0.6} />
        <Label3D p={[0, 0.17, 0]} text={w} color={c} w={0.7} h={0.18} size={120} />
        <Tube pts={[[0, 0, 0], [-p[0] / 2, (0.35 - p[1]) / 2, -p[2] / 2], [-p[0], 0.35 - p[1], -p[2]]]} c={c} r={0.006} ei={1.2} seg={4} />
      </group>
    ))}
  </group>
);

/** 4. Attention: arcs light up between words that matter to each other. */
const ATT = ["Con", "mèo", "ngủ", "vì", "nó", "mệt"];
const Attention: React.FC<PropArgs> = ({ f, color }) => {
  const focus = 4; // "nó" looks back at "mèo"
  return (
    <group position={[0, 0, 0.2]}>
      {ATT.map((w, k) => {
        const x = -1.25 + k * 0.5;
        const hot = k === focus || k === 1;
        return (
          <group key={k} position={[x, 0.55, 0]}>
            <RBox s={[0.44, 0.3, 0.3]} c={hot ? color : "#334155"} e={hot ? color : undefined} ei={0.6 + Math.sin(f * 0.2) * 0.2} rad={0.05} />
            <Label3D p={[0, 0, 0.16]} text={w} color={hot ? "#0b1020" : "#e2e8f0"} w={0.42} h={0.2} size={120} />
          </group>
        );
      })}
      {ATT.map((_, k) => {
        if (k === focus) return null;
        const x0 = -1.25 + focus * 0.5;
        const x1 = -1.25 + k * 0.5;
        const strong = k === 1;
        const h = 0.75 + Math.abs(x1 - x0) * 0.45;
        return <Tube key={k} pts={[[x0, 0.72, 0], [(x0 + x1) / 2, 0.72 + h, 0], [x1, 0.72, 0]]} c={strong ? "#facc15" : color} r={strong ? 0.025 : 0.008} ei={strong ? 1.8 : 0.6} seg={32} />;
      })}
      {/* travelling spark on the strong arc */}
      {(() => {
        const t = (f * 0.02) % 1;
        const x0 = -1.25 + focus * 0.5;
        const x1 = -1.25 + 0.5;
        const h = 0.75 + Math.abs(x1 - x0) * 0.45;
        const x = x0 + (x1 - x0) * t;
        const y = 0.72 + Math.sin(t * Math.PI) * h;
        return (
          <group position={[x, y, 0]}>
            <mesh>
              <sphereGeometry args={[0.06, 12, 12]} />
              {neon("#ffffff", 5)}
            </mesh>
            <Glow c="#facc15" s={0.6} o={0.8} />
          </group>
        );
      })()}
    </group>
  );
};

/** 5. Predicting the next word: probability bars grow, the winner flies up. */
const CANDS: [string, number][] = [["ngon", 0.62], ["dở", 0.18], ["xanh", 0.09], ["chạy", 0.04]];
const Predict: React.FC<PropArgs> = ({ f, color }) => {
  const cyc = (f % 150) / 150;
  const grow = Math.min(1, cyc * 2.2);
  const fly = Math.max(0, (cyc - 0.55) / 0.45);
  return (
    <group position={[0, 0, 0]}>
      <group position={[0, 1.95, -0.3]}>
        <RBox s={[1.9, 0.36, 0.08]} c="#0f172a" rad={0.04} />
        <Label3D p={[-0.25, 0, 0.05]} text="Phở này rất ..." color="#e2e8f0" w={1.3} h={0.26} size={110} />
      </group>
      {CANDS.map(([w, pr], k) => {
        const x = -0.9 + k * 0.6;
        const h = 0.05 + pr * 1.6 * grow;
        const win = k === 0;
        return (
          <group key={k} position={[x, 0, 0.2]}>
            <RBox p={[0, h / 2, 0]} s={[0.38, h, 0.38]} c={win ? color : "#475569"} e={win ? color : undefined} ei={0.9} rad={0.04} />
            <Label3D p={[0, h + 0.14, 0]} text={`${Math.round(pr * 100 * grow)}%`} color={win ? color : "#cbd5e1"} w={0.5} h={0.2} size={120} />
            <Label3D p={[0, 0.15, 0.2]} text={w} color="#ffffff" w={0.5} h={0.18} size={110} />
          </group>
        );
      })}
      {fly > 0 && (
        <group position={[-0.9 + fly * 1.5, 0.05 + 0.62 * 1.6 + fly * 0.85, 0.2 - fly * 0.45]} scale={1 - fly * 0.3}>
          <RBox s={[0.5, 0.26, 0.2]} c="#facc15" e="#facc15" ei={1} rad={0.05} />
          <Label3D p={[0, 0, 0.11]} text="ngon" color="#0b1020" w={0.46} h={0.2} size={120} />
        </group>
      )}
    </group>
  );
};

/** 6. Training on thousands of GPUs: rows of racks with blinking lights and fans. */
const Gpu: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {[-1, 0, 1].map((col) =>
      [0, 1].map((row) => (
        <group key={`${col}${row}`} position={[col * 0.75, 0, -0.55 + row * 0.85]}>
          <RBox p={[0, 0.8, 0]} s={[0.55, 1.6, 0.5]} c="#0b1020" m={0.7} ro={0.3} rad={0.03} />
          {Array.from({ length: 7 }, (_, j) => {
            const on = (Math.floor(f / 4) + j * 5 + col * 3 + row * 7) % 4 !== 0;
            return (
              <group key={j} position={[0, 0.22 + j * 0.2, 0.26]}>
                <Box s={[0.46, 0.13, 0.01]} c="#1e293b" m={0.6} />
                <mesh position={[-0.15, 0, 0.01]}>
                  <boxGeometry args={[0.1, 0.025, 0.01]} />
                  {neon(on ? color : "#1e3a5f", on ? 3 : 0.3)}
                </mesh>
                <mesh position={[0.15, 0, 0.012]} rotation={[0, 0, f * 0.4 + j]}>
                  <torusGeometry args={[0.04, 0.012, 4, 3]} />
                  {mat("#64748b")}
                </mesh>
              </group>
            );
          })}
        </group>
      )),
    )}
    {/* heat / data streams rising */}
    {Array.from({ length: 12 }, (_, i) => {
      const t = (f * 0.015 + i / 12) % 1;
      return (
        <mesh key={i} position={[-0.9 + (i % 6) * 0.36, 1.7 + t * 1.2, -0.3 + Math.floor(i / 6) * 0.6]}>
          <boxGeometry args={[0.03, 0.18, 0.03]} />
          {neon(color, 2.5, { transparent: true, opacity: 1 - t })}
        </mesh>
      );
    })}
  </group>
);

/** 7. Humans rate answers (RLHF): thumbs up/down and sorted answer cards. */
const Thumb: React.FC<{ p: V3; up: boolean; s?: number }> = ({ p, up, s = 1 }) => (
  <group position={p} scale={s} rotation={[0, 0, up ? 0 : Math.PI]}>
    <RBox p={[0, 0, 0]} s={[0.3, 0.26, 0.14]} c={up ? "#22c55e" : "#ef4444"} e={up ? "#22c55e" : "#ef4444"} ei={0.6} rad={0.06} />
    <RBox p={[-0.06, 0.2, 0]} s={[0.1, 0.22, 0.12]} c={up ? "#22c55e" : "#ef4444"} e={up ? "#22c55e" : "#ef4444"} ei={0.6} rad={0.045} />
  </group>
);
const Rlhf: React.FC<PropArgs> = ({ f, color }) => {
  const sw = Math.floor(f / 50) % 2 === 0;
  return (
    <group>
      <Monitor p={[0, 0, -0.4]} w={1.3} h={0.8} c={color} />
      <group position={[0, 0.58, -0.36]}>
        {[0, 1].map((k) => (
          <group key={k} position={[-0.32 + k * 0.64, 0, 0]}>
            <RBox s={[0.52, 0.62, 0.02]} c="#f8fafc" rad={0.03} />
            {Array.from({ length: 5 }, (_, j) => <Box key={j} p={[0, 0.2 - j * 0.1, 0.015]} s={[0.4 - (j % 2) * 0.1, 0.03, 0.005]} c="#94a3b8" />)}
            <mesh position={[0, -0.36, 0.02]}>
              <ringGeometry args={[0.07, 0.09, 24]} />
              <meshBasicMaterial color={(k === 0) === sw ? "#22c55e" : "#ef4444"} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
      <Person p={[-0.9, 0, 0.5]} color="#f59e0b" seed={1} r={0.5} wave={1} f={f} />
      <Person p={[0.9, 0, 0.5]} color="#0ea5e9" seed={3} r={-0.5} f={f} />
      <Thumb p={[-0.9, 1.55 + Math.sin(f * 0.1) * 0.06, 0.5]} up={sw} />
      <Thumb p={[0.9, 1.55 + Math.cos(f * 0.1) * 0.06, 0.5]} up={!sw} />
    </group>
  );
};

export const AI_PROPS: Record<string, React.FC<PropArgs>> = {
  "ai-data": Data,
  "ai-token": Tokens,
  "ai-vector": Vectors,
  "ai-attention": Attention,
  "ai-predict": Predict,
  "ai-gpu": Gpu,
  "ai-rlhf": Rlhf,
};

/** Station props for the "AI thay thế nghề" episode (jobs). */
import React from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Box, Bubble, Desk, Monitor, Person, canvasTex, mat, type PropArgs } from "./techKit";

export const codeTex = () =>
  canvasTex(
    "code",
    (g, w, h) => {
      g.fillStyle = "#0b1020";
      g.fillRect(0, 0, w, h);
      const cols = ["#60a5fa", "#f472b6", "#4ade80", "#facc15", "#e5e7eb", "#a78bfa"];
      for (let row = 0; row < 64; row++) {
        let x = 20 + (random(`ci${row}`) * 4 | 0) * 22;
        const y = 14 + row * 16;
        const n = 2 + (random(`cn${row}`) * 5 | 0);
        for (let k = 0; k < n; k++) {
          const len = 30 + random(`cl${row}-${k}`) * 90;
          g.fillStyle = cols[(random(`cc${row}-${k}`) * cols.length) | 0];
          g.fillRect(x, y, len, 8);
          x += len + 12;
        }
      }
    },
    512,
    1024,
  );

const linesTex = () =>
  canvasTex("lines", (g, w, h) => {
    g.fillStyle = "#f8fafc";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#334155";
    g.fillRect(40, 40, 300, 22);
    g.fillStyle = "#94a3b8";
    for (let r = 0; r < 14; r++) g.fillRect(40, 100 + r * 28, 380 - (r % 4) * 40, 10);
  });

const glyphTex = (glyph: string, bg: string, fg: string) =>
  canvasTex(`glyph-${glyph}-${bg}`, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.font = "900 300px Arial, 'PingFang SC', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = fg;
    g.fillText(glyph, w / 2, h / 2 + 10);
  });

const paintingTex = () =>
  canvasTex("painting", (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#f97316");
    sky.addColorStop(0.55, "#fbbf24");
    sky.addColorStop(1, "#7c3aed");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff7ed";
    g.beginPath();
    g.arc(w * 0.68, h * 0.38, 70, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#4c1d95";
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(w * 0.3, h * 0.55);
    g.lineTo(w * 0.55, h * 0.8);
    g.lineTo(w * 0.8, h * 0.5);
    g.lineTo(w, h * 0.75);
    g.lineTo(w, h);
    g.fill();
  });

const boardTex = () =>
  canvasTex(
    "board",
    (g, w, h) => {
      g.fillStyle = "#14532d";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#e2e8f0";
      g.fillStyle = "#e2e8f0";
      g.lineWidth = 6;
      g.font = "700 64px Arial, sans-serif";
      g.fillText("x² + y² = r²", 40, 110);
      g.fillText("E = mc²", 60, 210);
      g.beginPath();
      g.arc(380, 300, 70, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(40, 330);
      g.lineTo(250, 330);
      g.lineTo(250, 220);
      g.stroke();
    },
    512,
    384,
  );


const JobProps: React.FC<{ kind: string; f: number; color: string }> = ({ kind, f, color }) => {
  switch (kind) {
    case "paperwork":
      return (
        <group>
          <Desk />
          {[0, 1, 2].map((k) => (
            <group key={k} position={[-0.5 + k * 0.45, 0.82, 0.05]}>
              {Array.from({ length: 6 + k * 3 }, (_, j) => (
                <Box key={j} p={[Math.sin(j) * 0.02, j * 0.035, 0]} s={[0.34, 0.025, 0.46]} c="#f8fafc" r={[0, Math.sin(j * 2) * 0.1, 0]} />
              ))}
            </group>
          ))}
          <Box p={[1.15, 0.55, -0.1]} s={[0.5, 1.1, 0.55]} c="#64748b" />
          {[0.25, 0.6, 0.95].map((y) => <Box key={y} p={[1.15, y, 0.18]} s={[0.36, 0.06, 0.02]} c="#cbd5e1" />)}
          {/* papers flying up toward the AI */}
          {Array.from({ length: 8 }, (_, i) => {
            const t = ((f * 0.012 + i / 8) % 1);
            return <Box key={`fly${i}`} p={[-0.3 + Math.sin(i * 2 + t * 4) * 0.6, 1.1 + t * 1.6, Math.cos(i + t * 3) * 0.4]} s={[0.26, 0.01, 0.34]} c="#ffffff" r={[t * 5 + i, t * 3, i]} />;
          })}
        </group>
      );
    case "support":
      return (
        <group>
          <Desk />
          <Monitor p={[0, 0.82, -0.15]} />
          {/* headset */}
          <group position={[0.55, 1.0, 0.15]} rotation={[0, -0.4, 0]}>
            <mesh rotation={[0, 0, 0]}>
              <torusGeometry args={[0.16, 0.025, 8, 24, Math.PI]} />
              {mat("#111827")}
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.16, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.07, 0.07, 0.06, 20]} />
                {mat(color, { emissive: color, emissiveIntensity: 0.4 })}
              </mesh>
            ))}
          </group>
          {Array.from({ length: 6 }, (_, i) => {
            const t = (f * 0.01 + i / 6) % 1;
            return <Bubble key={i} p={[Math.sin(i * 1.7) * 1.1, 1.5 + t * 1.6, Math.cos(i * 1.3) * 0.5]} c={i % 2 ? color : "#38e8ff"} s={0.7 * Math.min(1, t * 5) * (1 - Math.max(0, t - 0.85) * 6)} />;
          })}
        </group>
      );
    case "writer": {
      const tex = linesTex();
      return (
        <group>
          <Desk />
          {/* laptop */}
          <group position={[0, 0.83, 0.05]}>
            <Box p={[0, 0, 0.1]} s={[0.8, 0.03, 0.5]} c="#9ca3af" />
            <group position={[0, 0, -0.15]} rotation={[-0.25, 0, 0]}>
              <Box p={[0, 0.25, 0]} s={[0.8, 0.5, 0.03]} c="#6b7280" />
              <mesh position={[0, 0.25, 0.02]}>
                <planeGeometry args={[0.72, 0.42]} />
                <meshBasicMaterial map={tex} toneMapped={false} />
              </mesh>
            </group>
          </group>
          {Array.from({ length: 7 }, (_, i) => {
            const t = (f * 0.008 + i / 7) % 1;
            const a = i * 0.9 + t * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 1.2, 1.2 + t * 1.8, Math.sin(a) * 0.8]} rotation={[0.3, a, 0.2]}>
                <planeGeometry args={[0.3, 0.4]} />
                <meshBasicMaterial map={tex} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
            );
          })}
        </group>
      );
    }
    case "translate": {
      const swap = Math.floor(f / 45) % 2 === 0;
      const a = glyphTex(swap ? "A" : "文", "#facc15", "#1f2937");
      const b = glyphTex(swap ? "文" : "A", "#38e8ff", "#0f172a");
      return (
        <group>
          <Person p={[-0.75, 0.3, 0.1]} color="#f59e0b" />
          <Person p={[0.75, 0.3, 0.1]} color="#0ea5e9" />
          <Bubble p={[-0.75, 1.75 + Math.sin(f * 0.08) * 0.05, 0.1]} c="#facc15" s={1.1} dots={false} tex={a} />
          <Bubble p={[0.75, 1.75 + Math.cos(f * 0.08) * 0.05, 0.1]} c="#38e8ff" s={1.1} dots={false} tex={b} />
          {/* arrows passing between them */}
          {Array.from({ length: 5 }, (_, i) => {
            const t = (f * 0.02 + i / 5) % 1;
            return (
              <mesh key={i} position={[-0.4 + t * 0.8, 1.2, 0.1]} rotation={[0, 0, -Math.PI / 2]}>
                <coneGeometry args={[0.05, 0.12, 8]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={Math.sin(t * Math.PI)} />
              </mesh>
            );
          })}
        </group>
      );
    }
    case "design": {
      const tex = paintingTex();
      const bx = Math.sin(f * 0.06) * 0.3;
      return (
        <group>
          {/* easel */}
          <group position={[-0.2, 0, 0]}>
            {[-0.35, 0.35].map((x) => <Box key={x} p={[x, 0.85, 0.05]} s={[0.05, 1.7, 0.05]} c="#92400e" r={[0.12, 0, x * -0.2]} />)}
            <Box p={[0, 0.8, -0.3]} s={[0.05, 1.6, 0.05]} c="#92400e" r={[-0.35, 0, 0]} />
            <Box p={[0, 0.7, 0.12]} s={[0.9, 0.05, 0.12]} c="#92400e" />
            <mesh position={[0, 1.25, 0.14]} rotation={[-0.12, 0, 0]}>
              <planeGeometry args={[0.95, 0.75]} />
              <meshBasicMaterial map={tex} toneMapped={false} />
            </mesh>
          </group>
          {/* palette */}
          <group position={[0.9, 0.62, 0.3]} rotation={[-1.2, 0, 0.3]}>
            <mesh>
              <cylinderGeometry args={[0.3, 0.3, 0.03, 24]} />
              {mat("#e7c9a0")}
            </mesh>
            {["#ef4444", "#3b82f6", "#22c55e", "#facc15", "#a855f7"].map((c, i) => (
              <mesh key={c} position={[Math.cos(i * 1.2) * 0.18, 0.03, Math.sin(i * 1.2) * 0.18]}>
                <sphereGeometry args={[0.045, 10, 10]} />
                {mat(c)}
              </mesh>
            ))}
          </group>
          {/* brush painting by itself */}
          <group position={[-0.2 + bx, 1.25 + Math.cos(f * 0.09) * 0.15, 0.32]} rotation={[0.4, 0, 0.6]}>
            <Box p={[0, 0, 0]} s={[0.035, 0.5, 0.035]} c="#78350f" />
            <Box p={[0, -0.28, 0]} s={[0.05, 0.08, 0.05]} c={color} e={color} />
          </group>
        </group>
      );
    }
    case "tutor": {
      const tex = boardTex();
      return (
        <group>
          <group position={[0, 0, -0.5]}>
            <Box p={[0, 1.35, 0]} s={[1.7, 1.1, 0.06]} c="#78350f" />
            <mesh position={[0, 1.35, 0.035]}>
              <planeGeometry args={[1.58, 0.98]} />
              <meshBasicMaterial map={tex} toneMapped={false} />
            </mesh>
            {[-0.7, 0.7].map((x) => <Box key={x} p={[x, 0.4, 0]} s={[0.06, 0.8, 0.06]} c="#1f2937" />)}
          </group>
          {["#ef4444", "#3b82f6", "#22c55e", "#facc15", "#a855f7"].map((c, i) => (
            <Box key={c} p={[0.75, 0.38 + i * 0.12, 0.45]} s={[0.55, 0.11, 0.4]} c={c} r={[0, i * 0.15, 0]} />
          ))}
          {/* floating graduation cap */}
          <group position={[-0.7, 1.0 + Math.sin(f * 0.07) * 0.1, 0.5]} rotation={[0.2, f * 0.02, 0]}>
            <Box p={[0, 0, 0]} s={[0.5, 0.03, 0.5]} c="#111827" />
            <mesh position={[0, -0.09, 0]}>
              <cylinderGeometry args={[0.15, 0.17, 0.16, 16]} />
              {mat("#111827")}
            </mesh>
            <mesh position={[0.2, -0.08, 0.2]}>
              <sphereGeometry args={[0.03, 8, 8]} />
              {mat("#facc15")}
            </mesh>
          </group>
        </group>
      );
    }
    case "coder": {
      const tex = codeTex();
      return (
        <group>
          <Desk w={1.8} />
          <Monitor p={[-0.25, 0.82, -0.15]} tex={tex} scroll={f * 0.004} w={1.0} h={0.62} />
          <Box p={[-0.25, 0.84, 0.22]} s={[0.7, 0.03, 0.22]} c="#1f2937" />
          {/* server rack */}
          <group position={[1.2, 0, -0.1]}>
            <Box p={[0, 0.8, 0]} s={[0.55, 1.6, 0.55]} c="#111827" />
            {Array.from({ length: 8 }, (_, i) => {
              const on = Math.floor(f / 6 + i * 3) % 3 !== 0;
              return <Box key={i} p={[0.12, 0.2 + i * 0.18, 0.28]} s={[0.06, 0.04, 0.02]} c={on ? "#4ade80" : "#14532d"} e={on ? "#4ade80" : undefined} ei={1.5} />;
            })}
          </group>
        </group>
      );
    }
    default:
      return null;
  }
};

const mk = (kind: string): React.FC<PropArgs> => ({ f, color }) => <JobProps kind={kind} f={f} color={color} />;
export const JOB_PROPS: Record<string, React.FC<PropArgs>> = Object.fromEntries(
  ["paperwork", "support", "writer", "translate", "design", "tutor", "coder"].map((k) => [k, mk(k)]),
);

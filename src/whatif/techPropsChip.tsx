/** Station props for "Chip được làm thế nào?" */
import React from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Box, Glow, Label3D, Person, RBox, canvasTex, mat, neon, type PropArgs, type V3 } from "./techKit";

/** Iridescent wafer surface with a grid of dies. */
const waferTex = (dies = true) =>
  canvasTex(`wafer-${dies}`, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    ["#7c3aed", "#2563eb", "#06b6d4", "#22c55e", "#eab308", "#f97316", "#db2777", "#7c3aed"].forEach((c, i, a) => grd.addColorStop(i / (a.length - 1), c));
    g.fillStyle = grd;
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 0.55;
    g.fillStyle = "#c0c8d8";
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    if (dies) {
      g.strokeStyle = "rgba(15,23,42,0.55)";
      g.lineWidth = 2;
      const n = 16;
      for (let k = 1; k < n; k++) {
        g.beginPath();
        g.moveTo((k * w) / n, 0);
        g.lineTo((k * w) / n, h);
        g.moveTo(0, (k * h) / n);
        g.lineTo(w, (k * h) / n);
        g.stroke();
      }
      g.globalCompositeOperation = "destination-in";
      g.beginPath();
      g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
      g.fill();
    }
  });

const Wafer: React.FC<{ p?: V3; r?: V3; s?: number; dies?: boolean; matte?: boolean }> = ({ p, r, s = 1, dies = true, matte = false }) => (
  <group position={p} rotation={r} scale={s}>
    <mesh>
      <cylinderGeometry args={[0.5, 0.5, 0.012, 64]} />
      <meshStandardMaterial color="#9aa4b8" metalness={matte ? 0 : 0.45} roughness={matte ? 0.85 : 0.5} envMapIntensity={matte ? 0.1 : 0.25} />
    </mesh>
    <mesh position={[0, 0.0065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.5, 64]} />
      <meshStandardMaterial map={waferTex(dies)} metalness={matte ? 0 : 0.35} roughness={matte ? 0.8 : 0.5} envMapIntensity={matte ? 0.1 : 0.3} color={matte ? "#9a9a9a" : "#ffffff"} transparent />
    </mesh>
  </group>
);

/** 1. Sand → silicon: a dune of quartz sand feeding a glowing furnace. */
const Sand: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <mesh position={[-0.85, 0.35, 0]} castShadow>
      <coneGeometry args={[0.85, 0.7, 7, 2]} />
      {mat("#e8c37a", { roughness: 0.95, flatShading: true })}
    </mesh>
    {Array.from({ length: 30 }, (_, i) => (
      <mesh key={i} position={[-0.85 + (random(`sx${i}`) - 0.5) * 1.5, 0.03, (random(`sz${i}`) - 0.5) * 1.3]}>
        <dodecahedronGeometry args={[0.03 + random(`ss${i}`) * 0.03, 0]} />
        {mat("#f2d79b", { roughness: 0.9, flatShading: true })}
      </mesh>
    ))}
    {/* furnace */}
    <group position={[0.75, 0, -0.1]}>
      <RBox p={[0, 0.6, 0]} s={[0.9, 1.2, 0.8]} c="#374151" m={0.6} ro={0.4} rad={0.05} />
      <mesh position={[0, 0.55, 0.405]}>
        <planeGeometry args={[0.5, 0.42]} />
        {neon("#ff7a18", 2.6 + Math.sin(f * 0.3) * 0.5)}
      </mesh>
      <Glow p={[0, 0.55, 0.5]} c="#ff7a18" s={1.2} o={0.6} />
      <mesh position={[0.25, 1.45, 0]}>
        <cylinderGeometry args={[0.1, 0.12, 0.5, 10]} />
        {mat("#1f2937", { metalness: 0.7 })}
      </mesh>
      <pointLight position={[0, 0.6, 0.7]} color="#ff7a18" intensity={2.5} distance={3} />
      <Label3D p={[0, 0.98, 0.41]} text="1.414°C" color="#fdba74" w={0.6} h={0.16} size={100} />
    </group>
    {/* sand grains falling from dune into furnace */}
    {Array.from({ length: 10 }, (_, i) => {
      const t = (f * 0.02 + i / 10) % 1;
      return (
        <mesh key={i} position={[-0.6 + t * 1.15, 0.75 + Math.sin(t * Math.PI) * 0.5, 0.0]}>
          <sphereGeometry args={[0.03, 6, 6]} />
          {mat("#f2d79b")}
        </mesh>
      );
    })}
    {/* purified silicon nuggets */}
    {[0, 1, 2].map((k) => (
      <mesh key={k} position={[0.35 + k * 0.28, 0.08, 0.6]} rotation={[k, k * 2, 0]}>
        <dodecahedronGeometry args={[0.09, 0]} />
        <meshStandardMaterial color="#8b95a8" metalness={0.95} roughness={0.2} flatShading />
      </mesh>
    ))}
    <Glow p={[0.63, 0.12, 0.6]} c={color} s={0.7} o={0.35} />
  </group>
);

/** 2. Czochralski: a single-crystal ingot slowly pulled out of molten silicon. */
const Ingot: React.FC<PropArgs> = ({ f, color }) => {
  const pull = 0.35 + ((f * 0.003) % 0.6);
  return (
    <group>
      {/* crucible with molten silicon */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.55, 0.45, 0.5, 32, 1, true]} />
        {mat("#cbd5e1", { metalness: 0.4, roughness: 0.3, side: THREE.DoubleSide })}
      </mesh>
      <mesh position={[0, 0.44, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.53, 32]} />
        {neon("#ff8a1f", 1.8)}
      </mesh>
      <Glow p={[0, 0.5, 0]} c="#ff8a1f" s={1.4} o={0.4} />
      <pointLight position={[0, 0.8, 0]} color="#ff8a1f" intensity={3} distance={3} />
      {/* heater coils */}
      {[0.12, 0.25, 0.38].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.6, 0.02, 6, 40]} />
          {neon("#ef4444", 1.6)}
        </mesh>
      ))}
      {/* ingot */}
      <group position={[0, 0.44 + pull, 0]} rotation={[0, f * 0.03, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, pull * 2 - 0.1, 32]} />
          <meshStandardMaterial color="#aab3c5" metalness={0.8} roughness={0.22} />
        </mesh>
        <mesh position={[0, -(pull - 0.05), 0]}>
          <sphereGeometry args={[0.24, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#aab3c5" metalness={0.8} roughness={0.22} />
        </mesh>
        <mesh position={[0, pull - 0.05 + 0.08, 0]}>
          <coneGeometry args={[0.24, 0.16, 32]} />
          <meshStandardMaterial color="#aab3c5" metalness={0.8} roughness={0.22} />
        </mesh>
      </group>
      {/* pull rod */}
      <mesh position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.2, 8]} />
        {mat("#94a3b8", { metalness: 0.9 })}
      </mesh>
      <RBox p={[0, 2.85, 0]} s={[0.7, 0.14, 0.4]} c="#1f2937" rad={0.04} m={0.6} />
      <mesh position={[0, 2.77, 0.21]}>
        <boxGeometry args={[0.4, 0.03, 0.01]} />
        {neon(color, 2)}
      </mesh>
      <Person p={[1.1, 0, 0.4]} color="#f8fafc" seed={1} r={-0.7} f={f} />
    </group>
  );
};

/** 3. Slicing the ingot into mirror-polished wafers. */
const Slice: React.FC<PropArgs> = ({ f, color }) => {
  const cut = (f * 0.01) % 1;
  return (
    <group>
      <group position={[-0.35, 0.85, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.32, 0.32, 1.3, 40]} />
          <meshStandardMaterial color="#aab3c5" metalness={0.8} roughness={0.22} />
        </mesh>
      </group>
      {/* wire saw */}
      <group position={[0.32 - cut * 0.05, 0.85, 0]}>
        {[-0.5, 0.5].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.07, 0.25, 16]} />
            {mat("#334155", { metalness: 0.8 })}
          </mesh>
        ))}
        <mesh>
          <boxGeometry args={[0.012, 1.0, 0.012]} />
          {neon(color, 1.6)}
        </mesh>
        <Glow c={color} s={0.4} o={0.35} />
      </group>
      {/* sparks */}
      {Array.from({ length: 8 }, (_, i) => {
        const t = (f * 0.05 + i / 8) % 1;
        return (
          <mesh key={i} position={[0.32 + t * 0.4 * Math.cos(i), 0.6 - t * 0.3, t * 0.4 * Math.sin(i * 2)]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            {neon("#fde68a", 4)}
          </mesh>
        );
      })}
      {/* stack of finished wafers */}
      {Array.from({ length: 6 }, (_, k) => (
        <Wafer key={k} p={[0.95, 0.05 + k * 0.03, 0.35]} s={0.8} dies={false} />
      ))}
      <Wafer p={[0.95, 1.2 + Math.sin(f * 0.05) * 0.06, 0.3]} r={[0.55, f * 0.02, 0.25]} s={0.9} dies={false} matte />
      <Label3D p={[0.95, 1.85, 0.3]} text="300 mm" color={color} w={0.7} h={0.2} size={110} />
    </group>
  );
};

/** 4. EUV lithography: tin droplets hit by a laser create 13.5 nm light. */
const Euv: React.FC<PropArgs> = ({ f, color }) => {
  const flash = f % 6 < 2;
  return (
    <group>
      {/* machine body */}
      <RBox p={[0, 0.75, -0.45]} s={[2.4, 1.5, 0.7]} c="#e5e7eb" m={0.3} ro={0.35} rad={0.06} />
      <RBox p={[-0.75, 0.65, 0.15]} s={[0.8, 1.3, 0.55]} c="#d1d5db" m={0.3} ro={0.35} rad={0.06} />
      <mesh position={[-0.75, 1.0, 0.43]}>
        <planeGeometry args={[0.6, 0.06]} />
        {neon(color, 2.5)}
      </mesh>
      <Label3D p={[0.4, 1.3, -0.09]} text="EUV · 13,5 nm" color="#1e293b" w={1.1} h={0.2} size={100} />
      {/* open chamber window */}
      <group position={[0.45, 0.65, -0.08]}>
        <mesh>
          <planeGeometry args={[1.1, 0.7]} />
          <meshStandardMaterial color="#020617" metalness={0.2} roughness={0.2} />
        </mesh>
        {/* droplets */}
        {Array.from({ length: 6 }, (_, i) => {
          const y = 0.3 - (((f * 0.06) + i / 6) % 1) * 0.6;
          return (
            <mesh key={i} position={[-0.3, y, 0.03]}>
              <sphereGeometry args={[0.018, 8, 8]} />
              {neon("#cbd5e1", 2)}
            </mesh>
          );
        })}
        {/* laser beam */}
        <mesh position={[-0.42, 0, 0.03]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.008, 0.008, 0.25, 6]} />
          {neon("#ef4444", flash ? 5 : 1)}
        </mesh>
        {/* plasma flash */}
        <mesh position={[-0.3, 0, 0.04]}>
          <sphereGeometry args={[flash ? 0.07 : 0.035, 16, 16]} />
          {neon("#c084fc", flash ? 6 : 2)}
        </mesh>
        <Glow p={[-0.3, 0, 0.06]} c="#c084fc" s={flash ? 0.7 : 0.35} o={0.8} />
        {/* light bouncing between mirrors toward wafer */}
        {([[-0.3, 0], [0.05, 0.22], [0.3, -0.05], [0.4, -0.25]] as [number, number][]).slice(0, -1).map((a, k, arr) => {
          const nxt = [[0.05, 0.22], [0.3, -0.05], [0.4, -0.25]][k];
          const len = Math.hypot(nxt[0] - a[0], nxt[1] - a[1]);
          const ang = Math.atan2(nxt[1] - a[1], nxt[0] - a[0]);
          return (
            <mesh key={k} position={[(a[0] + nxt[0]) / 2, (a[1] + nxt[1]) / 2, 0.03]} rotation={[0, 0, ang - Math.PI / 2]}>
              <cylinderGeometry args={[0.01, 0.01, len, 6]} />
              {neon("#a78bfa", 2.5)}
            </mesh>
          );
        })}
        {[[0.05, 0.25], [0.3, -0.08]].map(([x, y], k) => (
          <mesh key={k} position={[x, y, 0.03]} rotation={[0, 0, k ? 0.4 : -0.4]}>
            <boxGeometry args={[0.14, 0.02, 0.04]} />
            <meshStandardMaterial color="#e2e8f0" metalness={1} roughness={0.02} />
          </mesh>
        ))}
      </group>
      {/* wafer stage */}
      <Wafer p={[0.95, 0.35, 0.4]} r={[0, f * 0.01, 0]} s={0.75} />
      <RBox p={[0.95, 0.15, 0.4]} s={[0.7, 0.3, 0.7]} c="#9ca3af" rad={0.04} />
      <Person p={[-1.35, 0, 0.6]} color="#f8fafc" seed={2} r={0.6} f={f} />
    </group>
  );
};

/** 5. Deposition/etching: transparent layers stack up on the wafer, hundreds of times. */
const Layers: React.FC<PropArgs> = ({ f, color }) => {
  const n = 8;
  const cyc = 0.25 + ((f * 0.006) % 0.75);
  const LCOL = ["#38e8ff", "#a78bfa", "#f472b6", "#facc15", "#4ade80", "#fb923c", "#60a5fa", "#e879f9"];
  return (
    <group position={[0, 0.2, 0]}>
      <Wafer p={[0, 0.02, 0]} s={2.4} />
      {Array.from({ length: n }, (_, k) => {
        const appear = Math.min(1, Math.max(0, cyc * n - k));
        const y = 0.06 + k * 0.1 + (1 - appear) * 0.8;
        return appear > 0 ? (
          <group key={k} position={[0, y, 0]}>
            <mesh>
              <boxGeometry args={[1.2, 0.05, 1.2]} />
              <meshPhysicalMaterial color={LCOL[k]} transparent opacity={0.45 * appear} roughness={0.1} metalness={0.2} emissive={LCOL[k]} emissiveIntensity={0.3} />
            </mesh>
            {/* circuit traces on each layer */}
            {Array.from({ length: 4 }, (_, j) => (
              <mesh key={j} position={[-0.45 + j * 0.3, 0.03, 0]} rotation={[0, (k % 2) * Math.PI / 2, 0]}>
                <boxGeometry args={[0.03, 0.01, 1.1]} />
                {neon(LCOL[k], 1.8 * appear)}
              </mesh>
            ))}
          </group>
        ) : null;
      })}
      {/* deposition nozzle */}
      <group position={[0, 2.0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.18, 0.06, 0.3, 16]} />
          {mat("#94a3b8", { metalness: 0.9, roughness: 0.2 })}
        </mesh>
        <mesh position={[0, -0.6, 0]}>
          <coneGeometry args={[0.7, 1.0, 32, 1, true]} />
          <meshBasicMaterial color={color} transparent opacity={0.035} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
      <Label3D p={[1.15, 1.4, 0]} text={"×1000+\nbước"} color={color} w={0.7} h={0.45} size={110} />
    </group>
  );
};

/** 6. Dicing, packaging and testing: a robotic arm moves a die into a package. */
const Package: React.FC<PropArgs> = ({ f, color }) => {
  const t = (f % 120) / 120;
  const k = t < 0.5 ? t * 2 : 1;
  const armX = -0.75 + Math.min(1, k) * 1.35;
  return (
    <group>
      <Wafer p={[-0.75, 0.25, 0.1]} s={1.2} />
      <RBox p={[-0.75, 0.12, 0.1]} s={[1.1, 0.22, 1.1]} c="#475569" rad={0.04} />
      {/* finished chip package with gold pins */}
      <group position={[0.6, 0.12, 0.15]}>
        <RBox s={[0.6, 0.08, 0.6]} c="#111827" rad={0.02} m={0.3} ro={0.5} />
        {Array.from({ length: 10 }, (_, i) =>
          [-1, 1].map((sd) => (
            <Box key={`${i}${sd}`} p={[-0.27 + i * 0.06, -0.02, sd * 0.32]} s={[0.025, 0.02, 0.06]} c="#eab308" m={1} ro={0.25} />
          )),
        )}
        <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.34, 0.34]} />
          {neon(color, k >= 1 ? 1.6 + Math.sin(f * 0.2) * 0.4 : 0.2)}
        </mesh>
        {k >= 1 && <Glow p={[0, 0.15, 0]} c={color} s={1.0} o={0.5} />}
      </group>
      {/* pick-and-place gantry */}
      <group>
        {[-1.35, 1.1].map((x) => (
          <Box key={x} p={[x, 0.75, -0.1]} s={[0.08, 1.5, 0.08]} c="#cbd5e1" m={0.8} ro={0.25} />
        ))}
        <Box p={[-0.12, 1.5, -0.1]} s={[2.55, 0.1, 0.12]} c="#f97316" m={0.4} ro={0.3} />
        <RBox p={[armX, 1.5, 0.05]} s={[0.2, 0.18, 0.22]} c="#1f2937" rad={0.03} />
        {(() => {
          const tipY = 0.34 + Math.sin(Math.min(1, k) * Math.PI) * 0.45;
          const L = 1.41 - tipY;
          return (
            <group position={[armX, 0, 0.1]}>
              <mesh position={[0, tipY + L / 2, 0]}>
                <cylinderGeometry args={[0.025, 0.025, L, 8]} />
                {mat("#e5e7eb", { metalness: 0.9 })}
              </mesh>
              {k < 1 && (
                <mesh position={[0, tipY - 0.02, 0]}>
                  <boxGeometry args={[0.16, 0.02, 0.16]} />
                  {neon(color, 1.8)}
                </mesh>
              )}
            </group>
          );
        })()}
      </group>
      {/* test probes: green check */}
      <Label3D p={[0.6, 0.75, 0.15]} text={k >= 1 ? "✓ PASS" : "TEST..."} color={k >= 1 ? "#4ade80" : "#94a3b8"} w={0.7} h={0.2} size={100} />
    </group>
  );
};

export const CHIP_PROPS: Record<string, React.FC<PropArgs>> = {
  "chip-sand": Sand,
  "chip-ingot": Ingot,
  "chip-slice": Slice,
  "chip-euv": Euv,
  "chip-layers": Layers,
  "chip-package": Package,
};

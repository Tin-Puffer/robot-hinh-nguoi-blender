/** Station props for "Internet dưới đáy biển" (submarine cables). */
import React from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Box, Glow, Label3D, Person, RBox, Tube, mat, neon, type PropArgs, type V3 } from "./techKit";

/** Translucent block of sea water with a sandy floor: a mini aquarium diorama. */
const SeaBlock: React.FC<{ w?: number; h?: number; d?: number; f: number; children?: React.ReactNode; fish?: boolean }> = ({ w = 2.6, h = 1.5, d = 1.8, f, children, fish = true }) => (
  <group>
    <mesh position={[0, 0.06, 0]}>
      <boxGeometry args={[w, 0.12, d]} />
      {mat("#c9a96e", { roughness: 0.95 })}
    </mesh>
    {Array.from({ length: 14 }, (_, i) => (
      <mesh key={i} position={[(random(`rk${i}`) - 0.5) * (w - 0.2), 0.13, (random(`rz${i}`) - 0.5) * (d - 0.2)]} rotation={[i, i * 2, 0]}>
        <dodecahedronGeometry args={[0.04 + random(`rs${i}`) * 0.06, 0]} />
        {mat("#6b7280", { flatShading: true, roughness: 0.9 })}
      </mesh>
    ))}
    {/* seaweed */}
    {Array.from({ length: 7 }, (_, i) => {
      const x = (random(`sw${i}`) - 0.5) * (w - 0.3);
      const z = (random(`sv${i}`) - 0.5) * (d - 0.3);
      const hh = 0.3 + random(`sh${i}`) * 0.5;
      return (
        <mesh key={i} position={[x, 0.12 + hh / 2, z]} rotation={[Math.sin(f * 0.05 + i) * 0.15, 0, Math.cos(f * 0.04 + i) * 0.15]}>
          <coneGeometry args={[0.04, hh, 5]} />
          {mat(i % 2 ? "#15803d" : "#16a34a", { flatShading: true })}
        </mesh>
      );
    })}
    {fish &&
      Array.from({ length: 5 }, (_, i) => {
        const a = f * 0.012 * (i % 2 ? 1 : -1) + i * 1.3;
        return (
          <group key={i} position={[Math.cos(a) * (w * 0.35), 0.5 + i * 0.15, Math.sin(a) * (d * 0.3)]} rotation={[0, -a + (i % 2 ? 0 : Math.PI), 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1.8, 0.6]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              {mat(["#f97316", "#facc15", "#38bdf8", "#f472b6", "#a3e635"][i], { roughness: 0.4 })}
            </mesh>
            <mesh position={[0, 0, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.04, 0.06, 3]} />
              {mat(["#f97316", "#facc15", "#38bdf8", "#f472b6", "#a3e635"][i])}
            </mesh>
          </group>
        );
      })}
    {children}
    {/* water volume */}
    <mesh position={[0, h / 2 + 0.06, 0]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color="#0369a1" transparent opacity={0.16} roughness={0.1} metalness={0} envMapIntensity={0.2} depthWrite={false} />
    </mesh>
    {/* surface */}
    <mesh position={[0, h + 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[w, d, 16, 12]} />
      <meshStandardMaterial color="#0e7490" transparent opacity={0.4} roughness={0.15} metalness={0.2} emissive="#075985" emissiveIntensity={0.15} envMapIntensity={0.25} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
    {/* caustic light rays */}
    {Array.from({ length: 4 }, (_, i) => (
      <mesh key={i} position={[-w / 2 + 0.4 + i * (w / 4), h / 2, 0]} rotation={[0, 0, 0.25]}>
        <planeGeometry args={[0.12, h]} />
        <meshBasicMaterial color="#7dd3fc" transparent opacity={0.08 + 0.05 * Math.sin(f * 0.07 + i)} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

/** 1. Cable ship laying cable from a giant spool. */
const Ship: React.FC<PropArgs> = ({ f, color }) => {
  const bob = Math.sin(f * 0.06) * 0.03;
  return (
    <group>
      <SeaBlock f={f} h={0.9}>
        {/* cable on seabed */}
        <Tube pts={[[1.2, 0.14, 0.2], [0.3, 0.14, 0.1], [-0.6, 0.14, -0.1], [-1.25, 0.14, -0.3]]} c={color} r={0.025} ei={1.2} />
        <Tube pts={[[0.25, 1.0, 0.05], [0.45, 0.55, 0.1], [0.9, 0.2, 0.18], [1.2, 0.14, 0.2]]} c="#111827" r={0.02} ei={0} />
      </SeaBlock>
      <group position={[0, 1.0 + bob, 0]} rotation={[0, 0, Math.sin(f * 0.05) * 0.03]}>
        {/* hull */}
        <RBox p={[0, 0.12, 0]} s={[1.9, 0.28, 0.6]} c="#1e3a8a" rad={0.08} />
        <Box p={[0, 0.28, 0]} s={[1.85, 0.04, 0.58]} c="#e5e7eb" />
        <RBox p={[-0.55, 0.5, 0]} s={[0.55, 0.4, 0.45]} c="#f8fafc" rad={0.04} />
        <RBox p={[-0.55, 0.78, 0]} s={[0.35, 0.16, 0.35]} c="#f8fafc" rad={0.03} />
        <mesh position={[-0.55, 0.55, 0.23]}>
          <planeGeometry args={[0.45, 0.08]} />
          {neon("#fde68a", 1.6)}
        </mesh>
        {/* cable spool */}
        <group position={[0.35, 0.5, 0]} rotation={[Math.PI / 2, 0, f * 0.03]}>
          <mesh>
            <cylinderGeometry args={[0.22, 0.22, 0.4, 24]} />
            {mat("#111827")}
          </mesh>
          {[-0.21, 0.21].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <cylinderGeometry args={[0.3, 0.3, 0.03, 24]} />
              {mat("#f59e0b", { metalness: 0.5 })}
            </mesh>
          ))}
        </group>
        {/* crane */}
        <Box p={[0.8, 0.55, 0]} s={[0.06, 0.55, 0.06]} c="#f59e0b" />
        <Box p={[0.65, 0.82, 0]} s={[0.4, 0.05, 0.05]} c="#f59e0b" r={[0, 0, -0.3]} />
        <mesh position={[0.8, 0.9, 0]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          {neon("#ef4444", f % 30 < 15 ? 4 : 0.3)}
        </mesh>
      </group>
    </group>
  );
};

/** 2. Giant cross-section of a deep-sea cable: sheath, steel, copper, glass fibres. */
const Cross: React.FC<PropArgs> = ({ f, color }) => {
  const layers: [number, string, number, number][] = [
    [0.62, "#111827", 0.2, 0.6],
    [0.52, "#94a3b8", 0.9, 0.25],
    [0.4, "#b45309", 0.95, 0.3],
    [0.3, "#e5e7eb", 0.1, 0.5],
  ];
  return (
    <group position={[0, 1.15, 0]} rotation={[0, -0.5 + Math.sin(f * 0.01) * 0.2, 0]}>
      {layers.map(([r, c, m, ro], k) => (
        <mesh key={k} position={[0, 0, -k * 0.25]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[r, r, 1.6 - k * 0.0, 48, 1]} />
          <meshStandardMaterial color={c} metalness={m} roughness={ro} />
        </mesh>
      ))}
      {/* steel wires ring */}
      {Array.from({ length: 18 }, (_, k) => {
        const a = (k / 18) * Math.PI * 2;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 1.5, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0.25} />
          </mesh>
        );
      })}
      {/* glass fibres glowing at the cut face */}
      {Array.from({ length: 8 }, (_, k) => {
        const a = (k / 8) * Math.PI * 2;
        const pulse = 2 + Math.max(0, Math.sin(f * 0.3 + k)) * 4;
        return (
          <group key={k} position={[Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.05]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.035, 0.035, 1.7, 10]} />
              {neon(["#38e8ff", "#f472b6", "#facc15", "#4ade80"][k % 4], pulse)}
            </mesh>
            <Glow p={[0, 0, 0.88]} c={["#38e8ff", "#f472b6", "#facc15", "#4ade80"][k % 4]} s={0.35} o={0.7} />
          </group>
        );
      })}
      <Label3D p={[0, 0.9, 0.3]} text="~ 2 cm" color={color} w={0.6} h={0.2} size={110} />
    </group>
  );
};

/** 3. Light bouncing inside a glass fibre (total internal reflection). */
const Light: React.FC<PropArgs> = ({ f, color }) => {
  const zig: V3[] = Array.from({ length: 11 }, (_, k) => [-1.5 + k * 0.3, 1.0 + (k % 2 ? 0.16 : -0.16), 0.1]);
  return (
    <group>
      {/* glass tube */}
      <mesh position={[0, 1.0, 0.1]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.24, 0.24, 3.1, 40, 1, true]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.16} roughness={0.05} envMapIntensity={0.3} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 1.0, 0.1]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 3.08, 40, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <Tube pts={zig} c={color} r={0.012} ei={1.4} seg={80} />
      {/* bright pulses (bits) running along the zigzag */}
      {Array.from({ length: 6 }, (_, i) => {
        const t = (f * 0.012 + i / 6) % 1;
        const seg = t * 10;
        const k = Math.floor(seg);
        const u = seg - k;
        const a = zig[k];
        const b = zig[k + 1] ?? zig[k];
        return (
          <group key={i} position={[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0.1]}>
            <mesh>
              <sphereGeometry args={[0.045, 12, 12]} />
              {neon("#ffffff", 5)}
            </mesh>
            <Glow c={color} s={0.45} o={0.8} />
          </group>
        );
      })}
      {/* binary labels popping */}
      {["1", "0", "1", "1", "0"].map((b, k) => (
        <Label3D key={k} p={[-1.0 + k * 0.5, 1.5 + Math.sin(f * 0.08 + k) * 0.05, 0.1]} text={b} color={color} w={0.25} h={0.25} size={150} o={0.85} />
      ))}
      <Label3D p={[0, 0.45, 0.4]} text="~200.000 km/giây" color="#e2e8f0" w={1.4} h={0.22} size={100} />
    </group>
  );
};

/** 4. Repeater pod on the seabed boosting the signal every ~60–100 km. */
const Repeater: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <SeaBlock f={f} h={1.4}>
      <Tube pts={[[-1.3, 0.16, 0.2], [-0.4, 0.16, 0.05], [0.4, 0.16, -0.05], [1.3, 0.16, -0.2]]} c="#1f2937" r={0.03} ei={0} />
      <group position={[0, 0.25, 0]} rotation={[0, 0.12, Math.PI / 2]}>
        <mesh>
          <capsuleGeometry args={[0.14, 0.6, 8, 20]} />
          <meshStandardMaterial color="#d1d5db" metalness={0.8} roughness={0.25} />
        </mesh>
        {[-0.2, 0, 0.2].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <torusGeometry args={[0.145, 0.012, 6, 24]} />
            {neon(color, 1.5 + Math.max(0, Math.sin(f * 0.2 - y * 10)) * 3)}
          </mesh>
        ))}
      </group>
      {/* signal pulses: weak in, strong out */}
      {Array.from({ length: 4 }, (_, i) => {
        const t = (f * 0.015 + i / 4) % 1;
        const x = -1.3 + t * 2.6;
        const strong = x > 0;
        return (
          <mesh key={i} position={[x, 0.2, 0.2 - t * 0.4]}>
            <sphereGeometry args={[strong ? 0.06 : 0.03, 10, 10]} />
            {neon(color, strong ? 5 : 1.2)}
          </mesh>
        );
      })}
    </SeaBlock>
    <Label3D p={[0, 1.85, 0]} text="mỗi 60–100 km" color={color} w={1.2} h={0.22} size={100} />
  </group>
);

/** 5. Landing station: cable comes ashore into a building and a data center. */
const Landing: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {/* sea half */}
    <mesh position={[-0.75, 0.1, 0]}>
      <boxGeometry args={[1.5, 0.2, 2.0]} />
      <meshStandardMaterial color="#0284c7" transparent opacity={0.65} roughness={0.08} metalness={0.3} emissive="#0369a1" emissiveIntensity={0.25} />
    </mesh>
    {/* beach + land */}
    <mesh position={[0.15, 0.08, 0]} rotation={[0, 0, 0.12]}>
      <boxGeometry args={[0.6, 0.16, 2.0]} />
      {mat("#e8c37a", { roughness: 0.95 })}
    </mesh>
    <mesh position={[0.95, 0.1, 0]}>
      <boxGeometry args={[1.2, 0.2, 2.0]} />
      {mat("#3f6212", { roughness: 0.9 })}
    </mesh>
    {/* palm */}
    <group position={[0.25, 0.2, 0.7]}>
      <mesh position={[0, 0.35, 0]} rotation={[0, 0, 0.15]}>
        <cylinderGeometry args={[0.025, 0.04, 0.7, 6]} />
        {mat("#92400e")}
      </mesh>
      {Array.from({ length: 5 }, (_, k) => (
        <mesh key={k} position={[0.05, 0.7, 0]} rotation={[0.6, (k / 5) * Math.PI * 2, 0]}>
          <coneGeometry args={[0.05, 0.4, 3]} />
          {mat("#16a34a", { flatShading: true })}
        </mesh>
      ))}
    </group>
    {/* landing building */}
    <RBox p={[0.95, 0.5, -0.25]} s={[0.8, 0.6, 0.7]} c="#e5e7eb" rad={0.04} />
    <mesh position={[0.95, 0.55, 0.106]}>
      <planeGeometry args={[0.5, 0.08]} />
      {neon(color, 2)}
    </mesh>
    <Label3D p={[0.95, 0.95, -0.25]} text="TRẠM CẬP BỜ" color="#ffffff" w={0.9} h={0.16} size={90} />
    {/* data streams from cable to the city */}
    <Tube pts={[[-1.45, 0.12, -0.25], [-0.6, 0.12, -0.25], [0.2, 0.2, -0.25], [0.6, 0.35, -0.25]]} c={color} r={0.025} ei={2} />
    {Array.from({ length: 4 }, (_, i) => {
      const t = (f * 0.02 + i / 4) % 1;
      return (
        <mesh key={i} position={[-1.45 + t * 2.05, 0.14 + Math.max(0, t - 0.6) * 0.5, -0.25]}>
          <sphereGeometry args={[0.05, 10, 10]} />
          {neon("#ffffff", 4)}
        </mesh>
      );
    })}
    {/* phone & laptop receiving */}
    <group position={[0.95, 0.2, 0.5]}>
      <RBox p={[-0.2, 0.18, 0]} s={[0.16, 0.3, 0.025]} c="#111827" rad={0.02} />
      <mesh position={[-0.2, 0.18, 0.014]}>
        <planeGeometry args={[0.13, 0.26]} />
        {neon(color, 1.2)}
      </mesh>
      <Person p={[0.2, 0, 0]} color="#f472b6" seed={2} s={0.7} wave={1} f={f} />
    </group>
  </group>
);

/** 6. A ship anchor drags across the seabed and snaps the cable; sparks. */
const Break: React.FC<PropArgs> = ({ f, color }) => {
  const cyc = (f % 160) / 160;
  const ax = -1.1 + Math.min(1, cyc * 1.6) * 1.1;
  const broken = cyc > 0.62;
  return (
    <group>
      <SeaBlock f={f} h={1.4} fish={false}>
        {/* cable halves */}
        <Tube pts={[[-1.3, 0.16, 0], [-0.6, 0.16, 0], [broken ? -0.08 : 0, broken ? 0.3 : 0.16, broken ? 0.15 : 0]]} c={broken ? "#ef4444" : color} r={0.03} ei={broken ? 2.2 : 1.2} seg={12} />
        <Tube pts={[[broken ? 0.08 : 0, broken ? 0.25 : 0.16, broken ? -0.12 : 0], [0.6, 0.16, 0], [1.3, 0.16, 0]]} c={broken ? "#ef4444" : color} r={0.03} ei={broken ? 2.2 : 1.2} seg={12} />
        {broken &&
          Array.from({ length: 10 }, (_, i) => {
            const t = ((f * 0.04 + i / 10) % 1);
            return (
              <mesh key={i} position={[Math.cos(i * 2.3) * t * 0.4, 0.28 + t * 0.4, Math.sin(i * 1.7) * t * 0.3]}>
                <sphereGeometry args={[0.02, 6, 6]} />
                {neon("#fde047", 5 * (1 - t))}
              </mesh>
            );
          })}
        {broken && <Glow p={[0, 0.3, 0]} c="#ef4444" s={1.0} o={0.6 + 0.3 * Math.sin(f * 0.5)} />}
        {/* anchor */}
        <group position={[ax, 0.38, 0]}>
          <Box p={[0, 0.25, 0]} s={[0.05, 0.5, 0.05]} c="#374151" m={0.8} />
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.18, 0.03, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#374151" metalness={0.8} roughness={0.35} />
          </mesh>
          <Box p={[0, 0.45, 0]} s={[0.25, 0.04, 0.04]} c="#374151" m={0.8} />
          <Tube pts={[[0, 0.5, 0], [0.1, 0.9, 0], [0.2, 1.3, 0]]} c="#475569" r={0.01} ei={0} seg={6} />
        </group>
      </SeaBlock>
      <Label3D p={[0, 1.85, 0]} text={broken ? "⚠ ĐỨT CÁP" : "Neo tàu kéo lê..."} color={broken ? "#f87171" : "#e2e8f0"} w={1.3} h={0.24} size={100} />
    </group>
  );
};

export const CABLE_PROPS: Record<string, React.FC<PropArgs>> = {
  "cable-ship": Ship,
  "cable-cross": Cross,
  "cable-light": Light,
  "cable-repeater": Repeater,
  "cable-landing": Landing,
  "cable-break": Break,
};

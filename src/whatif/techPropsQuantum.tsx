/** Station props for "Máy tính lượng tử là gì?" */
import React from "react";
import * as THREE from "three";
import { Box, Glow, Label3D, Person, RBox, Tube, mat, neon, type PropArgs, type V3 } from "./techKit";

/** Bloch sphere with a rotating state arrow. */
const Bloch: React.FC<{ p: V3; s?: number; f: number; c: string; speed?: number }> = ({ p, s = 1, f, c, speed = 0.03 }) => {
  const th = 0.8 + Math.sin(f * speed) * 0.6;
  const ph = f * speed * 1.7;
  const tip: V3 = [Math.sin(th) * Math.cos(ph) * 0.42, Math.cos(th) * 0.42, Math.sin(th) * Math.sin(ph) * 0.42];
  return (
    <group position={p} scale={s}>
      <mesh>
        <sphereGeometry args={[0.45, 32, 24]} />
        <meshPhysicalMaterial color={c} transparent opacity={0.12} roughness={0.05} depthWrite={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.45, 0.004, 4, 64]} />
        {neon(c, 1)}
      </mesh>
      <mesh>
        <torusGeometry args={[0.45, 0.004, 4, 64]} />
        {neon(c, 0.6)}
      </mesh>
      <Tube pts={[[0, 0, 0], [tip[0] / 2, tip[1] / 2, tip[2] / 2], tip]} c="#ffffff" r={0.012} ei={3} seg={4} />
      <mesh position={tip}>
        <sphereGeometry args={[0.04, 12, 12]} />
        {neon(c, 4)}
      </mesh>
      <Label3D p={[0, 0.58, 0]} text="|0⟩" color="#e2e8f0" w={0.3} h={0.14} size={110} />
      <Label3D p={[0, -0.58, 0]} text="|1⟩" color="#e2e8f0" w={0.3} h={0.14} size={110} />
    </group>
  );
};

/** 1. Bit vs qubit. */
const Bit: React.FC<PropArgs> = ({ f, color }) => {
  const on = Math.floor(f / 30) % 2;
  return (
    <group>
      <group position={[-0.8, 1.0, 0]}>
        <RBox s={[0.45, 0.7, 0.15]} c="#1e293b" rad={0.05} />
        <RBox p={[0, on ? 0.12 : -0.12, 0.1]} s={[0.25, 0.25, 0.1]} c={on ? "#4ade80" : "#475569"} e={on ? "#4ade80" : undefined} ei={1} rad={0.04} />
        <Label3D p={[0, 0.55, 0]} text={on ? "BIT = 1" : "BIT = 0"} color="#e2e8f0" w={0.6} h={0.16} size={100} />
      </group>
      <Bloch p={[0.65, 1.05, 0]} f={f} c={color} />
      <Label3D p={[0.65, 1.8, 0]} text="QUBIT" color={color} w={0.6} h={0.18} size={110} />
    </group>
  );
};

/** 2. Superposition: a spinning coin that is heads and tails at once. */
const Super: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group position={[0, 1.15, 0]} rotation={[0, f * 0.25, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.05, 48]} />
        <meshStandardMaterial color="#facc15" metalness={1} roughness={0.2} />
      </mesh>
      <Label3D p={[0, 0, 0.03]} text="0" color="#78350f" w={0.4} h={0.4} size={300} />
      <Label3D p={[0, 0, -0.03]} r={[0, Math.PI, 0]} text="1" color="#78350f" w={0.4} h={0.4} size={300} />
    </group>
    {/* motion ghosts */}
    {[1, 2].map((k) => (
      <mesh key={k} position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, f * 0.25 - k * 0.4]}>
        <torusGeometry args={[0.46, 0.01, 4, 48]} />
        {neon(color, 1.5 / k)}
      </mesh>
    ))}
    <Glow p={[0, 1.15, 0]} c={color} s={1.6} o={0.3} />
    <RBox p={[0, 0.3, 0]} s={[0.6, 0.06, 0.6]} c="#334155" rad={0.02} />
    <Label3D p={[0, 1.9, 0]} text="0 và 1 cùng lúc" color={color} w={1.0} h={0.18} size={100} />
  </group>
);

/** 3. Entanglement: two linked spheres always flip together. */
const Entangle: React.FC<PropArgs> = ({ f, color }) => {
  const up = Math.floor(f / 40) % 2 === 0;
  return (
    <group>
      {[-0.85, 0.85].map((x, k) => (
        <group key={k} position={[x, 1.1, 0]} rotation={[0, 0, up ? 0 : Math.PI]}>
          {/* Bloch-sphere qubit: glass shell, glowing core, equator + meridian, spin arrow */}
          <mesh>
            <sphereGeometry args={[0.3, 48, 32]} />
            <meshPhysicalMaterial color={k ? "#fbcfe8" : "#cffafe"} transparent opacity={0.22} roughness={0.05} metalness={0} clearcoat={1} depthWrite={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.07, 20, 16]} />
            {neon(k ? "#f472b6" : color, 1.8)}
          </mesh>
          {[0, Math.PI / 2].map((ry, q) => (
            <mesh key={q} rotation={[q ? 0 : Math.PI / 2, ry, 0]}>
              <torusGeometry args={[0.3, 0.004, 6, 64]} />
              {neon(k ? "#f9a8d4" : "#a5f3fc", 1.2)}
            </mesh>
          ))}
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.24, 8]} />
            {neon(k ? "#f472b6" : color, 2)}
          </mesh>
          <mesh position={[0, 0.27, 0]}>
            <coneGeometry args={[0.04, 0.08, 16]} />
            {neon(k ? "#f472b6" : color, 2.2)}
          </mesh>
          <Glow c={k ? "#f472b6" : color} s={0.9} o={0.35} />
        </group>
      ))}
      <Tube pts={[[-0.6, 1.1, 0], [-0.3, 1.25 + Math.sin(f * 0.1) * 0.08, 0], [0, 1.1, 0], [0.3, 0.95 - Math.sin(f * 0.1) * 0.08, 0], [0.6, 1.1, 0]]} c="#e879f9" r={0.012} ei={2.5} seg={40} />
      <Label3D p={[0, 1.75, 0]} text="Vướng víu lượng tử" color="#f0abfc" w={1.3} h={0.18} size={100} />
    </group>
  );
};

/** 4. The "chandelier" dilution refrigerator colder than outer space. */
const Fridge: React.FC<PropArgs> = ({ f, color }) => (
  <group position={[0, 0, 0]}>
    <group position={[0, 2.2, 0]}>
      {[0, 1, 2, 3, 4].map((k) => (
        <group key={k} position={[0, -k * 0.38, 0]}>
          <mesh>
            <cylinderGeometry args={[0.55 - k * 0.07, 0.55 - k * 0.07, 0.05, 40]} />
            <meshStandardMaterial color="#f59e0b" metalness={1} roughness={0.18} />
          </mesh>
          {k < 4 &&
            Array.from({ length: 6 }, (_, j) => {
              const a = (j / 6) * Math.PI * 2;
              const r = 0.45 - k * 0.07;
              return (
                <mesh key={j} position={[Math.cos(a) * r, -0.19, Math.sin(a) * r]}>
                  <cylinderGeometry args={[0.015, 0.015, 0.38, 6]} />
                  <meshStandardMaterial color="#fbbf24" metalness={1} roughness={0.2} />
                </mesh>
              );
            })}
          {/* coiled wires */}
          {k < 4 && (
            <mesh position={[0.12, -0.19, 0.1]} rotation={[0, f * 0.005, 0]}>
              <torusGeometry args={[0.1, 0.006, 4, 24]} />
              <meshStandardMaterial color="#d1d5db" metalness={1} roughness={0.2} />
            </mesh>
          )}
        </group>
      ))}
      <mesh position={[0, -1.75, 0]}>
        <boxGeometry args={[0.18, 0.06, 0.18]} />
        {neon(color, 2.5)}
      </mesh>
      <Glow p={[0, -1.75, 0]} c={color} s={0.7} o={0.6} />
    </group>
    {/* frost particles */}
    {Array.from({ length: 10 }, (_, i) => {
      const t = (f * 0.008 + i / 10) % 1;
      return (
        <mesh key={i} position={[Math.cos(i * 2.4) * 0.8, 2.3 - t * 2, Math.sin(i * 2.4) * 0.5]}>
          <octahedronGeometry args={[0.025, 0]} />
          {neon("#bae6fd", 2)}
        </mesh>
      );
    })}
    <Label3D p={[1.05, 1.2, 0.2]} text={"~ −273°C\n(0,01 K)"} color="#bae6fd" w={0.8} h={0.36} size={100} />
  </group>
);

/** 5. A quantum chip with a grid of qubits. */
const Chip: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group position={[0, 0.9, 0]} rotation={[-0.9, 0, 0]}>
      <RBox s={[1.4, 1.4, 0.06]} c="#1e293b" m={0.8} ro={0.25} rad={0.03} />
      {Array.from({ length: 10 }, (_, i) =>
        Array.from({ length: 10 }, (_, j) => {
          const lit = Math.sin(i * 1.3 + j * 0.7 + f * 0.1) > 0.5;
          return (
            <mesh key={`${i}${j}`} position={[-0.585 + i * 0.13, -0.585 + j * 0.13, 0.04]}>
              <boxGeometry args={[0.06, 0.06, 0.02]} />
              {neon(lit ? color : "#334155", lit ? 2.5 : 0.3)}
            </mesh>
          );
        }),
      )}
      {Array.from({ length: 16 }, (_, k) => (
        <Box key={k} p={[-0.7 + (k % 8) * 0.2, k < 8 ? 0.72 : -0.72, 0]} s={[0.06, 0.06, 0.05]} c="#eab308" m={1} ro={0.2} />
      ))}
    </group>
    <Label3D p={[0, 1.85, 0]} text="5 phút  vs  10²⁵ năm" color={color} w={1.6} h={0.24} size={110} />
  </group>
);

/** 6. Threat to encryption: a padlock under quantum attack, then a new shield. */
const Crypto: React.FC<PropArgs> = ({ f, color }) => {
  const shield = Math.floor(f / 70) % 2 === 1;
  return (
    <group>
      <group position={[0, 1.0, 0]}>
        <mesh position={[0, 0.32, 0]}>
          <torusGeometry args={[0.22, 0.05, 10, 24, Math.PI]} />
          <meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0.2} />
        </mesh>
        <RBox s={[0.65, 0.55, 0.25]} c={shield ? "#22c55e" : "#facc15"} m={0.8} ro={0.25} rad={0.06} />
        {!shield && (
          <mesh position={[0.05, 0, 0.14]} rotation={[0, 0, 0.7]}>
            <boxGeometry args={[0.02, 0.45, 0.01]} />
            {neon("#ef4444", 3)}
          </mesh>
        )}
      </group>
      {shield ? (
        <mesh position={[0, 1.05, 0]}>
          <icosahedronGeometry args={[0.75, 1]} />
          <meshBasicMaterial color={color} wireframe transparent opacity={0.6} toneMapped={false} />
        </mesh>
      ) : (
        Array.from({ length: 6 }, (_, i) => {
          const t = (f * 0.03 + i / 6) % 1;
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * (1.3 - t), 1.0 + Math.sin(a) * (1.0 - t * 0.8), 0.2]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              {neon("#a78bfa", 4)}
            </mesh>
          );
        })
      )}
      <Label3D p={[0, 1.95, 0]} text={shield ? "Mã hóa hậu lượng tử ✓" : "RSA bị đe dọa"} color={shield ? "#86efac" : "#fca5a5"} w={1.5} h={0.2} size={100} />
    </group>
  );
};

export const QUANTUM_PROPS: Record<string, React.FC<PropArgs>> = {
  "q-bit": Bit,
  "q-super": Super,
  "q-entangle": Entangle,
  "q-fridge": Fridge,
  "q-chip": Chip,
  "q-crypto": Crypto,
};

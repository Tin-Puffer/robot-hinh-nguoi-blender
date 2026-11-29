/** Station props for "Starlink hoạt động ra sao?" */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Earth } from "./earth";
import { Box, Glow, Label3D, Person, RBox, Tube, mat, neon, type PropArgs, type V3 } from "./techKit";

/** Small Earth for the station props. */
const Planet: React.FC<{ p: V3; r: number; f: number }> = ({ p, r, f }) => (
  <group position={p}>
    <Earth r={r} f={f} />
  </group>
);

/** A Starlink-like flat satellite with one long solar wing. */
export const Sat: React.FC<{ p?: V3; r?: V3; s?: number; c?: string; f?: number }> = ({ p, r, s = 1, c = "#38e8ff", f = 0 }) => (
  <group position={p} rotation={r} scale={s}>
    <RBox s={[0.3, 0.04, 0.18]} c="#cbd5e1" m={0.9} ro={0.2} rad={0.01} />
    <group position={[0.42, 0.04, 0]}>
      <Box p={[0, 0, 0]} s={[0.5, 0.008, 0.16]} c="#1e3a8a" m={0.6} ro={0.2} e="#1d4ed8" ei={0.3} />
      {[-0.15, 0, 0.15].map((x) => <Box key={x} p={[x, 0.005, 0]} s={[0.005, 0.004, 0.16]} c="#93c5fd" />)}
    </group>
    <mesh position={[-0.16, 0, 0]}>
      <sphereGeometry args={[0.02, 8, 8]} />
      {neon(c, f % 20 < 10 ? 4 : 1)}
    </mesh>
  </group>
);

/** 1. Low orbit: a ring of satellites at ~550 km vs one far geostationary one. */
const Orbit: React.FC<PropArgs> = ({ f, color }) => (
  <group position={[0, 1.15, 0]}>
    <Planet p={[0, 0, 0]} r={0.6} f={f} />
    {[0, 1, 2].map((ring) => (
      <group key={ring} rotation={[0.4 + ring * 0.7, ring * 1.1, 0.2 * ring]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.72, 0.003, 4, 96]} />
          {neon(color, 0.8)}
        </mesh>
        {Array.from({ length: 10 }, (_, k) => {
          const a = (k / 10) * Math.PI * 2 + f * 0.012 * (ring % 2 ? 1 : -1);
          return (
            <mesh key={k} position={[Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72]}>
              <boxGeometry args={[0.03, 0.01, 0.02]} />
              {neon("#ffffff", 3)}
            </mesh>
          );
        })}
      </group>
    ))}
    {/* the old geostationary satellite far away */}
    <group position={[1.45, 0.55, -0.2]}>
      <Sat s={0.6} c="#f97316" f={f} />
      <Label3D p={[0, 0.2, 0]} text="35.786 km" color="#fdba74" w={0.6} h={0.14} size={100} />
    </group>
    <Label3D p={[0, 0.95, 0]} text="~550 km" color={color} w={0.6} h={0.16} size={110} />
  </group>
);

/** 2. Close-up of one satellite with ion thruster glow. */
const SatClose: React.FC<PropArgs> = ({ f, color }) => (
  <group position={[-0.1, 1.2 + Math.sin(f * 0.04) * 0.06, 0.2]} rotation={[0.7, -0.3 + Math.sin(f * 0.01) * 0.2, 0.1]}>
    <group position={[-0.8, 0, 0]}><Sat s={2.4} c={color} f={f} /></group>
    {/* ion thruster plume */}
    <group position={[-1.22, 0, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[-0.25, 0, 0]}>
        <coneGeometry args={[0.07, 0.5, 16, 1, true]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <Glow p={[-0.05, 0, 0]} c="#a78bfa" s={0.5} o={0.8} />
    </group>
    {/* antenna beams down */}
    {Array.from({ length: 3 }, (_, k) => (
      <mesh key={k} position={[-0.1 + k * 0.1, -0.6, 0]}>
        <coneGeometry args={[0.18, 1.1, 16, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.05 + 0.04 * Math.sin(f * 0.2 + k)} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

/** 3. User dish on a roof: a flat phased-array panel steering a beam. */
const Dish: React.FC<PropArgs> = ({ f, color }) => {
  const tilt = Math.sin(f * 0.02) * 0.25;
  return (
    <group>
      {/* house */}
      <RBox p={[0, 0.4, 0]} s={[1.2, 0.8, 0.9]} c="#fef3c7" rad={0.03} />
      <mesh position={[0, 1.05, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.95, 0.5, 4]} />
        {mat("#b91c1c", { flatShading: true })}
      </mesh>
      <mesh position={[0.25, 0.35, 0.452]}>
        <planeGeometry args={[0.3, 0.3]} />
        {neon("#fde68a", 1.2)}
      </mesh>
      <Box p={[-0.25, 0.25, 0.46]} s={[0.25, 0.5, 0.02]} c="#78350f" />
      {/* dish on mast */}
      <group position={[0.75, 0, 0.55]}>
        <Box p={[0, 0.45, 0]} s={[0.04, 0.9, 0.04]} c="#e5e7eb" m={0.8} />
        <group position={[0, 0.95, 0]} rotation={[-0.6 + tilt * 0.3, tilt, 0]}>
          <RBox s={[0.42, 0.6, 0.04]} c="#f8fafc" rad={0.03} />
          {Array.from({ length: 4 }, (_, i) =>
            Array.from({ length: 6 }, (_, j) => (
              <mesh key={`${i}${j}`} position={[-0.15 + i * 0.1, -0.25 + j * 0.1, 0.022]}>
                <circleGeometry args={[0.025, 8]} />
                {neon(color, 0.6 + Math.max(0, Math.sin(f * 0.2 - i - j)) * 1.5)}
              </mesh>
            )),
          )}
          {/* beam */}
          <mesh position={[0, 0, 1.0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.04, 2.0, 16, 1, true]} />
            <meshBasicMaterial color={color} transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
      <Sat p={[0.2 + tilt * 2, 2.35, 1.1]} r={[0, 0, 0.2]} s={0.9} c={color} f={f} />
      <Person p={[-0.9, 0, 0.6]} color="#0ea5e9" seed={3} r={0.4} wave={1} f={f} />
    </group>
  );
};

/** 4. Laser links relaying data between satellites across the sky. */
const SATS: V3[] = [[-1.3, 1.4, 0.2], [-0.45, 2.0, -0.3], [0.45, 1.7, 0.3], [1.3, 2.2, -0.2]];
const Laser: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {SATS.map((p, k) => <Sat key={k} p={p} r={[0, k, 0.1]} s={1.0} c={color} f={f + k * 5} />)}
    {SATS.slice(0, -1).map((p, k) => (
      <Tube key={k} pts={[p, [(p[0] + SATS[k + 1][0]) / 2, (p[1] + SATS[k + 1][1]) / 2, (p[2] + SATS[k + 1][2]) / 2], SATS[k + 1]]} c="#f43f5e" r={0.012} ei={3} seg={4} />
    ))}
    {Array.from({ length: 3 }, (_, i) => {
      const t = (f * 0.012 + i / 3) % 1;
      const seg = t * (SATS.length - 1);
      const k = Math.floor(seg);
      const u = seg - k;
      const a = SATS[k];
      const b = SATS[k + 1];
      return (
        <group key={i} position={[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]}>
          <mesh>
            <sphereGeometry args={[0.04, 10, 10]} />
            {neon("#ffffff", 5)}
          </mesh>
          <Glow c="#f43f5e" s={0.4} o={0.8} />
        </group>
      );
    })}
    <Label3D p={[0, 0.8, 0.3]} text="Laser: không cần trạm mặt đất" color="#fda4af" w={1.8} h={0.2} size={90} />
  </group>
);

/** 5. Ground gateway: radome dishes connected to the fibre internet. */
const Gateway: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <RBox p={[0.6, 0.3, -0.4]} s={[0.9, 0.6, 0.6]} c="#e5e7eb" rad={0.04} />
    <mesh position={[0.6, 0.35, -0.09]}>
      <planeGeometry args={[0.6, 0.06]} />
      {neon(color, 2)}
    </mesh>
    <Label3D p={[0.6, 0.75, -0.4]} text="GATEWAY" color="#ffffff" w={0.8} h={0.16} size={90} />
    {[[-0.9, 0.3], [-0.3, 0.55], [-0.95, -0.55]].map(([x, z], k) => (
      <group key={k} position={[x, 0, z]}>
        <Box p={[0, 0.2, 0]} s={[0.08, 0.4, 0.08]} c="#94a3b8" m={0.8} />
        <mesh position={[0, 0.62, 0]}>
          <sphereGeometry args={[0.28, 24, 16]} />
          {mat("#f8fafc", { roughness: 0.4 })}
        </mesh>
        <mesh position={[0, 0.95 + ((f * 0.02 + k / 3) % 1) * 1.2, 0]}>
          <torusGeometry args={[0.15 + ((f * 0.02 + k / 3) % 1) * 0.3, 0.008, 4, 32]} />
          {neon(color, 2.5 * (1 - ((f * 0.02 + k / 3) % 1)))}
        </mesh>
      </group>
    ))}
    {/* fibre out to the internet */}
    <Tube pts={[[1.05, 0.08, -0.4], [1.3, 0.08, 0.3], [1.5, 0.08, 1.0]]} c="#38e8ff" r={0.02} ei={2} />
    <Sat p={[0, 2.3, 0]} s={0.9} c={color} f={f} />
  </group>
);

/** 6. Vietnam: a dish serving a remote mountain village and a fishing boat. */
const Vietnam: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {/* mountains */}
    {[[-1.0, -0.3, 0.9], [-0.4, -0.6, 1.2], [-1.3, 0.4, 0.6]].map(([x, z, h], k) => (
      <mesh key={k} position={[x, h / 2, z]}>
        <coneGeometry args={[0.55, h, 6]} />
        {mat(k % 2 ? "#15803d" : "#166534", { flatShading: true })}
      </mesh>
    ))}
    {/* stilt house */}
    <group position={[-0.4, 0, 0.55]}>
      {[[-0.18, -0.12], [0.18, -0.12], [-0.18, 0.12], [0.18, 0.12]].map(([x, z], k) => (
        <Box key={k} p={[x, 0.15, z]} s={[0.03, 0.3, 0.03]} c="#78350f" />
      ))}
      <RBox p={[0, 0.42, 0]} s={[0.5, 0.25, 0.35]} c="#a16207" rad={0.02} />
      <mesh position={[0, 0.65, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.42, 0.25, 4]} />
        {mat("#713f12", { flatShading: true })}
      </mesh>
      <RBox p={[0.3, 0.72, 0.1]} s={[0.16, 0.22, 0.02]} c="#f8fafc" r={[-0.6, 0, 0]} rad={0.01} />
    </group>
    {/* sea + boat */}
    <mesh position={[0.85, 0.05, 0.1]}>
      <boxGeometry args={[1.3, 0.1, 1.8]} />
      <meshStandardMaterial color="#0284c7" transparent opacity={0.7} roughness={0.08} metalness={0.3} />
    </mesh>
    <group position={[0.85, 0.16 + Math.sin(f * 0.06) * 0.02, 0.3]} rotation={[0, 0.4, Math.sin(f * 0.05) * 0.05]}>
      <RBox s={[0.7, 0.14, 0.25]} c="#1d4ed8" rad={0.05} />
      <RBox p={[-0.1, 0.15, 0]} s={[0.25, 0.16, 0.2]} c="#f8fafc" rad={0.02} />
      <RBox p={[0.15, 0.2, 0]} s={[0.12, 0.16, 0.02]} c="#f8fafc" r={[0, 0, -0.5]} rad={0.01} />
    </group>
    {/* beams from sky */}
    {[[-0.1, 1.3], [1.0, 1.0]].map(([x, z], k) => (
      <mesh key={k} position={[x * 0.5 + (k ? 0.5 : -0.15), 1.6, k ? 0.3 : 0.6]}>
        <cylinderGeometry args={[0.03, 0.2, 1.8, 12, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.08 + 0.04 * Math.sin(f * 0.2 + k)} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    ))}
    <Sat p={[0.3, 2.15, 0.4]} s={0.9} c={color} f={f} />
    <Label3D p={[0.3, 1.85, 0.4]} text="🇻🇳 tối đa 600.000 thiết bị" color="#fde68a" w={1.6} h={0.2} size={90} />
  </group>
);

export const STARLINK_PROPS: Record<string, React.FC<PropArgs>> = {
  "star-orbit": Orbit,
  "star-sat": SatClose,
  "star-dish": Dish,
  "star-laser": Laser,
  "star-gateway": Gateway,
  "star-vn": Vietnam,
};

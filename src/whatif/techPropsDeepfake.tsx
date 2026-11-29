/** Station props for "Nhận biết lừa đảo deepfake". */
import React from "react";
import * as THREE from "three";
import { Box, Glow, Label3D, Person, RBox, mat, neon, type PropArgs, type V3 } from "./techKit";
import { Hacker } from "./techPropsHack";

/** A head whose "mask" face glitches between a real face and wireframe. */
const MaskFace: React.FC<{ p: V3; s?: number; f: number; c: string; glitch?: number }> = ({ p, s = 1, f, c, glitch = 1 }) => {
  const g = glitch > 0 && f % 40 < 6;
  return (
    <group position={p} scale={s}>
      <mesh position={[g ? 0.03 : 0, 0, 0]}>
        <sphereGeometry args={[0.3, 32, 24]} />
        {g ? <meshBasicMaterial color={c} wireframe toneMapped={false} /> : mat("#f1c27d", { roughness: 0.6 })}
      </mesh>
      {!g && (
        <>
          <mesh position={[0, 0.08, -0.03]} scale={[1.05, 0.85, 1.05]}>
            <sphereGeometry args={[0.3, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {mat("#3b2414")}
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.1, 0.04, 0.27]}>
              <sphereGeometry args={[0.035, 10, 10]} />
              <meshBasicMaterial color="#111" />
            </mesh>
          ))}
          <mesh position={[0, -0.12, 0.27]} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.12, 0.025 + Math.abs(Math.sin(f * 0.4)) * 0.03, 0.01]} />
            <meshBasicMaterial color="#7f1d1d" />
          </mesh>
        </>
      )}
      {g && <Glow c={c} s={0.9} o={0.5} />}
    </group>
  );
};

/** 1. Fake video call from a "relative" asking for money. */
const Call: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group position={[-0.3, 1.1, 0]} rotation={[0, 0.2, 0]}>
      <RBox s={[0.8, 1.45, 0.07]} c="#0b1020" rad={0.09} m={0.7} ro={0.2} />
      <mesh position={[0, 0, 0.038]}>
        <planeGeometry args={[0.72, 1.33]} />
        <meshStandardMaterial color="#000" emissive="#1e293b" emissiveIntensity={0.8} />
      </mesh>
      <MaskFace p={[0, 0.15, 0.1]} s={0.85} f={f} c={color} />
      <group position={[0, -0.45, 0.05]}>
        <RBox s={[0.6, 0.16, 0.02]} c="#fee2e2" rad={0.05} />
        <Label3D p={[0, 0, 0.015]} text="Con cần tiền gấp!" color="#991b1b" w={0.56} h={0.12} size={90} />
      </group>
      {[-0.18, 0.18].map((x, k) => (
        <mesh key={k} position={[x, -0.6, 0.05]}>
          <circleGeometry args={[0.06, 20]} />
          {neon(k ? "#22c55e" : "#ef4444", 1.5)}
        </mesh>
      ))}
    </group>
    <Person p={[0.85, 0, 0.4]} color="#f59e0b" seed={5} r={-0.7} f={f} />
    <Hacker p={[1.1, 0, -0.6]} r={-0.4} f={f} s={0.85} />
  </group>
);

/** 2. Voice cloning: a short sound clip turns into a full fake voice. */
const Voice: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {/* short source clip */}
    <group position={[-0.95, 1.1, 0]}>
      <RBox s={[0.55, 0.35, 0.05]} c="#1e293b" rad={0.05} />
      {Array.from({ length: 7 }, (_, k) => (
        <mesh key={k} position={[-0.2 + k * 0.067, 0, 0.03]}>
          <boxGeometry args={[0.03, 0.06 + Math.abs(Math.sin(k * 1.7 + f * 0.2)) * 0.18, 0.01]} />
          {neon("#94a3b8", 1.4)}
        </mesh>
      ))}
      <Label3D p={[0, -0.3, 0]} text="3 giây" color="#e2e8f0" w={0.5} h={0.16} size={100} />
    </group>
    {/* AI box */}
    <group position={[0, 1.1, 0]}>
      <RBox s={[0.5, 0.5, 0.5]} c="#0b1020" rad={0.08} m={0.7} ro={0.2} />
      <mesh rotation={[f * 0.02, f * 0.03, 0]}>
        <icosahedronGeometry args={[0.18, 0]} />
        <meshBasicMaterial color={color} wireframe toneMapped={false} />
      </mesh>
      <Glow c={color} s={1.0} o={0.4} />
    </group>
    {/* long cloned waveform */}
    <group position={[1.0, 1.1, 0]}>
      {Array.from({ length: 12 }, (_, k) => (
        <mesh key={k} position={[-0.35 + k * 0.065, 0, 0]}>
          <boxGeometry args={[0.035, 0.08 + Math.abs(Math.sin(k * 0.9 + f * 0.25)) * 0.45, 0.035]} />
          {neon(color, 2)}
        </mesh>
      ))}
      <Label3D p={[0, -0.4, 0]} text="Giọng giả 85%+" color={color} w={0.8} h={0.16} size={100} />
    </group>
    {/* particles stream */}
    {Array.from({ length: 6 }, (_, i) => {
      const t = (f * 0.02 + i / 6) % 1;
      return (
        <mesh key={i} position={[-0.65 + t * 1.3, 1.1 + Math.sin(t * Math.PI * 2) * 0.08, 0.1]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          {neon("#ffffff", 3)}
        </mesh>
      );
    })}
  </group>
);

/** 3. Tell-tale eyes: unnatural blinking and lighting. A magnifier scans the face. */
const Eyes: React.FC<PropArgs> = ({ f, color }) => {
  const mx = Math.sin(f * 0.03) * 0.25;
  return (
    <group>
      <MaskFace p={[0, 1.1, -0.2]} s={1.5} f={f} c={color} glitch={1} />
      {/* magnifier */}
      <group position={[mx, 1.15, 0.45]}>
        <mesh>
          <torusGeometry args={[0.22, 0.03, 10, 32]} />
          <meshStandardMaterial color="#e5e7eb" metalness={1} roughness={0.2} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.21, 32]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.18} roughness={0} depthWrite={false} />
        </mesh>
        <Box p={[0.2, -0.28, 0]} s={[0.05, 0.3, 0.05]} c="#78350f" r={[0, 0, 0.6]} />
      </group>
      <Label3D p={[1.0, 1.85, 0]} text="👁 không chớp mắt?" color="#fca5a5" w={1.1} h={0.18} size={90} />
    </group>
  );
};

/** 4. Lips out of sync: mouth moves while the waveform lags. */
const Lips: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group position={[-0.35, 1.1, 0]}>
      <RBox s={[1.0, 0.75, 0.06]} c="#0b1020" rad={0.04} />
      <mesh position={[0, 0, 0.032]}>
        <planeGeometry args={[0.92, 0.67]} />
        <meshStandardMaterial color="#000" emissive="#1e293b" emissiveIntensity={0.7} />
      </mesh>
      <MaskFace p={[0, 0.02, 0.1]} s={0.8} f={f} c={color} glitch={0} />
    </group>
    {/* waveform delayed */}
    <group position={[0.85, 1.1, 0]}>
      {Array.from({ length: 9 }, (_, k) => (
        <mesh key={k} position={[-0.3 + k * 0.075, 0, 0]}>
          <boxGeometry args={[0.04, 0.06 + Math.abs(Math.sin((f - 12) * 0.4 + k)) * 0.35, 0.04]} />
          {neon(color, 1.8)}
        </mesh>
      ))}
      <Label3D p={[0, -0.38, 0]} text="⏱ lệch tiếng" color={color} w={0.7} h={0.16} size={100} />
    </group>
    <Person p={[0.4, 0, 0.7]} color="#22c55e" seed={6} r={Math.PI} f={f} />
  </group>
);

/** 5. A whole video meeting of fakes (the Arup case): a grid of masked faces. */
const Meeting: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group position={[0, 1.2, -0.3]}>
      <RBox s={[2.0, 1.25, 0.06]} c="#0b1020" rad={0.04} m={0.6} />
      {Array.from({ length: 6 }, (_, k) => {
        const x = -0.62 + (k % 3) * 0.62;
        const y = 0.28 - Math.floor(k / 3) * 0.58;
        return (
          <group key={k} position={[x, y, 0.035]}>
            <mesh>
              <planeGeometry args={[0.58, 0.52]} />
              <meshStandardMaterial color="#000" emissive={k === 4 ? "#14532d" : "#1e293b"} emissiveIntensity={0.8} />
            </mesh>
            {k === 4 ? (
              <Label3D p={[0, 0, 0.02]} text="BẠN" color="#86efac" w={0.4} h={0.16} size={110} />
            ) : (
              <MaskFace p={[0, 0, 0.05]} s={0.55} f={f + k * 9} c="#ef4444" />
            )}
          </group>
        );
      })}
    </group>
    <group position={[0, 0.35, 0.5]}>
      <RBox s={[1.2, 0.3, 0.05]} c="#7f1d1d" e="#ef4444" ei={0.4} rad={0.05} />
      <Label3D p={[0, 0, 0.03]} text="−25,6 triệu USD" color="#fecaca" w={1.1} h={0.2} size={110} />
    </group>
    <Glow p={[0, 1.2, 0]} c={color} s={1.5} o={0.15} />
  </group>
);

/** 6. Family safe word: two people share a secret code word shield. */
const SafeWord: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <Person p={[-0.6, 0, 0.3]} color="#0ea5e9" seed={1} r={0.6} f={f} />
    <Person p={[0.6, 0, 0.3]} color="#f472b6" seed={2} r={-0.6} f={f} wave={1} />
    <group position={[0, 1.55 + Math.sin(f * 0.06) * 0.05, 0.3]}>
      <RBox s={[0.95, 0.32, 0.06]} c={color} e={color} ei={0.6} rad={0.08} />
      <Label3D p={[0, 0, 0.04]} text="🔑 “con mèo vàng”" color="#0b1020" w={0.9} h={0.22} size={100} />
      <Glow c={color} s={1.3} o={0.35} />
    </group>
    {[-1, 1].map((sd) => (
      <mesh key={sd} position={[sd * 0.3, 1.25, 0.3]} rotation={[0, 0, sd * 0.6]}>
        <cylinderGeometry args={[0.008, 0.008, 0.4, 4]} />
        {neon(color, 2)}
      </mesh>
    ))}
    {/* hacker bounced back */}
    <Hacker p={[1.3, 0, -0.5]} r={-0.6} f={f} s={0.8} />
    <mesh position={[0.95, 0.7, -0.25]} rotation={[0, -0.6, 0]}>
      <circleGeometry args={[0.45, 6]} />
      <meshBasicMaterial color={color} transparent opacity={0.18} side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
    </mesh>
  </group>
);

export const DEEPFAKE_PROPS: Record<string, React.FC<PropArgs>> = {
  "df-call": Call,
  "df-voice": Voice,
  "df-eyes": Eyes,
  "df-lips": Lips,
  "df-meeting": Meeting,
  "df-safeword": SafeWord,
};

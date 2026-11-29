/** Station props for "Passkey là gì? Vì sao sắp thay thế mật khẩu". */
import React from "react";
import * as THREE from "three";
import { Box, Glow, Label3D, Person, RBox, Tube, mat, neon, type PropArgs, type V3 } from "./techKit";
import { Hacker } from "./techPropsHack";

const Key: React.FC<{ p: V3; c: string; s?: number; r?: V3 }> = ({ p, c, s = 1, r }) => (
  <group position={p} scale={s} rotation={r}>
    <mesh>
      <torusGeometry args={[0.12, 0.035, 10, 24]} />
      {neon(c, 2)}
    </mesh>
    <Box p={[0.28, 0, 0]} s={[0.34, 0.05, 0.04]} c={c} e={c} ei={2} />
    <Box p={[0.38, -0.06, 0]} s={[0.04, 0.08, 0.04]} c={c} e={c} ei={2} />
    <Box p={[0.3, -0.05, 0]} s={[0.04, 0.06, 0.04]} c={c} e={c} ei={2} />
    <Glow c={c} s={0.6} o={0.4} />
  </group>
);

/** 1. Old passwords: sticky notes everywhere, a hacker reads them. */
const OldPw: React.FC<PropArgs> = ({ f }) => (
  <group>
    <group position={[-0.2, 1.05, -0.2]}>
      <RBox s={[1.2, 0.8, 0.05]} c="#111827" rad={0.03} />
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[1.1, 0.7]} />
        <meshStandardMaterial color="#000" emissive="#1e3a8a" emissiveIntensity={0.5} />
      </mesh>
      {["123456", "matkhau", "ngaysinh", "abc123", "iloveyou"].map((t, k) => (
        <group key={k} position={[-0.6 + (k % 3) * 0.6 + (k > 2 ? 0.3 : 0), 0.45 - Math.floor(k / 3) * 0.75, 0.06]} rotation={[0, 0, Math.sin(k * 3) * 0.2 + Math.sin(f * 0.05 + k) * 0.03]}>
          <Box s={[0.32, 0.26, 0.01]} c="#fde047" />
          <Label3D p={[0, 0, 0.01]} text={t} color="#1f2937" w={0.3} h={0.12} size={90} />
        </group>
      ))}
    </group>
    <Hacker p={[1.1, 0, 0.3]} r={-0.7} f={f} />
  </group>
);

/** 2. Key pair: private key stays on the phone, public key goes to the server. */
const Pair: React.FC<PropArgs> = ({ f, color }) => {
  const t = (f * 0.012) % 1;
  return (
    <group>
      {/* phone */}
      <group position={[-0.85, 1.0, 0.1]}>
        <RBox s={[0.5, 0.95, 0.06]} c="#0b1020" rad={0.07} m={0.7} />
        <mesh position={[0, 0, 0.032]}>
          <planeGeometry args={[0.44, 0.87]} />
          <meshStandardMaterial color="#000" emissive="#14532d" emissiveIntensity={0.6} />
        </mesh>
        <Key p={[-0.12, 0, 0.1]} c="#4ade80" s={0.7} />
        <Label3D p={[0, -0.62, 0]} text="Khóa riêng 🔒" color="#86efac" w={0.7} h={0.16} size={90} />
      </group>
      {/* server */}
      <group position={[0.9, 0, -0.2]}>
        <RBox p={[0, 0.7, 0]} s={[0.55, 1.4, 0.5]} c="#1e293b" rad={0.04} m={0.7} />
        {Array.from({ length: 6 }, (_, k) => (
          <mesh key={k} position={[0, 0.25 + k * 0.2, 0.26]}>
            <planeGeometry args={[0.4, 0.025]} />
            {neon(color, (k + Math.floor(f / 6)) % 3 === 0 ? 2.5 : 0.6)}
          </mesh>
        ))}
        <Key p={[-0.15, 1.65, 0]} c={color} s={0.7} />
        <Label3D p={[0, 1.95, 0]} text="Khóa công khai" color={color} w={0.8} h={0.16} size={90} />
      </group>
      {/* challenge travelling */}
      <group position={[0.6 - t * 1.3, 1.15 + Math.sin(t * Math.PI) * 0.35, 0]}>
        <RBox s={[0.26, 0.16, 0.04]} c="#f8fafc" rad={0.03} />
        <Label3D p={[0, 0, 0.03]} text={t < 0.5 ? "❓" : "✍️"} color="#0f172a" w={0.14} h={0.14} size={200} />
      </group>
    </group>
  );
};

/** 3. Unlock with face or fingerprint. */
const Bio: React.FC<PropArgs> = ({ f, color }) => {
  const scan = (f * 0.03) % 1;
  return (
    <group>
      <Person p={[-0.55, 0, 0.3]} color="#0ea5e9" seed={1} r={0.6} f={f} />
      <group position={[0.35, 1.1, 0.2]} rotation={[0, -0.5, 0]}>
        <RBox s={[0.55, 1.0, 0.06]} c="#0b1020" rad={0.08} m={0.7} />
        <mesh position={[0, 0, 0.032]}>
          <planeGeometry args={[0.49, 0.92]} />
          <meshStandardMaterial color="#000" emissive="#0f172a" emissiveIntensity={0.6} />
        </mesh>
        {/* fingerprint rings */}
        {[0.05, 0.09, 0.13, 0.17].map((r, k) => (
          <mesh key={k} position={[0, -0.05, 0.04]}>
            <torusGeometry args={[r, 0.008, 4, 32, Math.PI * 1.6]} />
            {neon(color, 1.2 + (scan * 4 > k ? 2 : 0))}
          </mesh>
        ))}
        <mesh position={[0, -0.25 + scan * 0.4, 0.045]}>
          <planeGeometry args={[0.42, 0.01]} />
          {neon("#ffffff", 3)}
        </mesh>
        <Label3D p={[0, 0.32, 0.04]} text="Đăng nhập?" color="#e2e8f0" w={0.45} h={0.1} size={90} />
      </group>
      <Label3D p={[0.35, 1.85, 0.2]} text="Không cần gõ gì cả" color={color} w={1.2} h={0.18} size={90} />
    </group>
  );
};

/** 4. Anti-phishing: the passkey refuses to work on a fake site. */
const AntiPhish: React.FC<PropArgs> = ({ f, color }) => {
  const k = Math.floor(f / 60) % 2;
  return (
    <group>
      {[["nganhang.vn", "#22c55e", true], ["ngan-hang-vn.co", "#ef4444", false]].map(([d, c, ok], i) => (
        <group key={i} position={[-0.6 + i * 1.2, 1.05, -0.1]}>
          <RBox s={[1.0, 0.7, 0.05]} c="#f8fafc" rad={0.03} />
          <Box p={[0, 0.28, 0.03]} s={[1.0, 0.14, 0.01]} c={c as string} />
          <Label3D p={[0, 0.28, 0.04]} text={d as string} color="#ffffff" w={0.9} h={0.12} size={90} />
          <Label3D p={[0, -0.05, 0.04]} text={ok ? "✅" : "⛔"} color="#000" w={0.3} h={0.3} size={200} />
        </group>
      ))}
      <Key p={[-0.6 + k * 1.2 - 0.2, 1.75 + Math.sin(f * 0.1) * 0.05, 0.1]} c={k ? "#ef4444" : color} s={0.8} />
      <Hacker p={[1.3, 0, 0.5]} r={-0.6} f={f} s={0.8} />
    </group>
  );
};

/** 5. Synced across devices through an encrypted cloud. */
const Sync: React.FC<PropArgs> = ({ f, color }) => {
  const devs: V3[] = [[-1.0, 0.6, 0.3], [0, 0.45, 0.6], [1.0, 0.6, 0.3]];
  return (
    <group>
      {/* cloud */}
      <group position={[0, 1.75, -0.2]}>
        {[[-0.25, 0, 0, 0.25], [0.05, 0.1, 0, 0.32], [0.33, 0, 0, 0.22]].map(([x, y, z, r], k) => (
          <mesh key={k} position={[x, y, z]}>
            <sphereGeometry args={[r, 20, 16]} />
            {mat("#e0f2fe", { roughness: 0.6, emissive: "#38bdf8", emissiveIntensity: 0.15 })}
          </mesh>
        ))}
        <Label3D p={[0.05, 0, 0.35]} text="🔒" color="#000" w={0.25} h={0.25} size={200} />
      </group>
      {devs.map((p, k) => (
        <group key={k}>
          <RBox p={p} s={k === 1 ? [0.7, 0.45, 0.04] : [0.25, 0.45, 0.04]} c="#0b1020" rad={0.04} />
          <mesh position={[p[0], p[1], p[2] + 0.025]}>
            <planeGeometry args={k === 1 ? [0.64, 0.39] : [0.21, 0.39]} />
            {neon(color, 0.6)}
          </mesh>
          <Tube pts={[[p[0], p[1] + 0.25, p[2]], [p[0] * 0.6, 1.3, (p[2] - 0.2) / 2], [0, 1.6, -0.2]]} c={color} r={0.008} ei={1.5} seg={12} />
          {(() => {
            const t = (f * 0.02 + k / 3) % 1;
            return (
              <mesh position={[p[0] * (1 - t), p[1] + 0.25 + (1.35 - p[1]) * t, p[2] + (-0.2 - p[2]) * t]}>
                <sphereGeometry args={[0.03, 8, 8]} />
                {neon("#ffffff", 4)}
              </mesh>
            );
          })()}
        </group>
      ))}
    </group>
  );
};

/** 6. How to turn it on: a big settings toggle switching on. */
const Enable: React.FC<PropArgs> = ({ f, color }) => {
  const on = (f % 120) > 40;
  return (
    <group>
      <group position={[0, 1.1, 0]}>
        <RBox s={[1.6, 0.9, 0.06]} c="#f8fafc" rad={0.06} />
        <Label3D p={[-0.25, 0.25, 0.04]} text="⚙️ Bảo mật" color="#0f172a" w={0.9} h={0.16} size={90} />
        <Label3D p={[-0.25, -0.05, 0.04]} text="Tạo khóa truy cập" color="#334155" w={0.9} h={0.14} size={80} />
        <group position={[0.5, -0.05, 0.05]}>
          <RBox s={[0.38, 0.2, 0.04]} c={on ? "#22c55e" : "#94a3b8"} e={on ? "#22c55e" : undefined} ei={0.6} rad={0.1} />
          <mesh position={[on ? 0.09 : -0.09, 0, 0.03]}>
            <sphereGeometry args={[0.085, 16, 16]} />
            {mat("#ffffff")}
          </mesh>
        </group>
      </group>
      {on && Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const t = ((f % 120) - 40) / 80;
        return (
          <mesh key={i} position={[0.5 + Math.cos(a) * t * 0.6, 1.05 + Math.sin(a) * t * 0.6, 0.1]}>
            <octahedronGeometry args={[0.03, 0]} />
            {neon(color, 3 * (1 - t))}
          </mesh>
        );
      })}
      <Person p={[-0.95, 0, 0.5]} color="#f472b6" seed={2} r={0.5} f={f} wave={on ? 1 : 0} />
    </group>
  );
};

export const PASSKEY_PROPS: Record<string, React.FC<PropArgs>> = {
  "pk-old": OldPw,
  "pk-pair": Pair,
  "pk-bio": Bio,
  "pk-phish": AntiPhish,
  "pk-sync": Sync,
  "pk-enable": Enable,
};

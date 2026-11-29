/** Station props for "7 cách hacker lấy mật khẩu của bạn". */
import React from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Box, Desk, Glow, Label3D, Monitor, Person, RBox, Tube, canvasTex, mat, neon, type PropArgs, type V3 } from "./techKit";

/** Hooded hacker figure with a glowing visor. */
export const Hacker: React.FC<{ p: V3; r?: number; s?: number; f: number; c?: string }> = ({ p, r = 0, s = 1, f, c = "#ef4444" }) => (
  <group position={p} rotation={[0, r, 0]} scale={s}>
    {[-1, 1].map((k) => (
      <mesh key={k} position={[k * 0.075, 0.2, 0]}>
        <capsuleGeometry args={[0.06, 0.26, 4, 10]} />
        {mat("#0f172a")}
      </mesh>
    ))}
    <mesh position={[0, 0.58, 0]}>
      <capsuleGeometry args={[0.17, 0.24, 6, 14]} />
      {mat("#3f3f46", { roughness: 0.7 })}
    </mesh>
    <mesh position={[0, 0.92, 0]}>
      <sphereGeometry args={[0.16, 20, 16]} />
      {mat("#3f3f46", { roughness: 0.7 })}
    </mesh>
    <mesh position={[0, 0.9, 0.06]}>
      <sphereGeometry args={[0.12, 20, 16]} />
      <meshStandardMaterial color="#000000" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.92, 0.17]}>
      <boxGeometry args={[0.16, 0.03, 0.02]} />
      {neon(c, 3 + Math.sin(f * 0.3) * 1)}
    </mesh>
    <Glow p={[0, 0.92, 0.2]} c={c} s={0.35} o={0.6} />
    <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.24, 0.3, 32]} />
      {neon(c, 2)}
    </mesh>
    <pointLight position={[0.3, 1.1, 0.5]} color={c} intensity={1.2} distance={1.6} />
  </group>
);

/** Floating red "hacker core" used in the risk phase. */
export const HackerCore: React.FC<{ f: number; s: number; glyph?: string; c?: string }> = ({ f, s, glyph = "☠", c = "#ef4444" }) => (
  <group position={[0, 2.75 + Math.sin(f * 0.06) * 0.08, 0]} scale={s}>
    <mesh rotation={[0, f * 0.02, 0]}>
      <octahedronGeometry args={[0.36, 0]} />
      <meshBasicMaterial color={c} wireframe toneMapped={false} />
    </mesh>
    <Label3D p={[0, 0, 0]} text={glyph} color="#fff7ed" w={0.45} h={0.45} size={300} />
    {[0, 1].map((k) => (
      <mesh key={k} rotation={[Math.PI / 2 + k * 0.5, f * 0.04 * (k ? -1 : 1), 0]}>
        <torusGeometry args={[0.55 + k * 0.1, 0.01, 6, 64, Math.PI * 1.5]} />
        {neon(c, 3)}
      </mesh>
    ))}
    <Glow c={c} s={2.0} o={0.45} />
    <mesh position={[0, -1.05, 0]}>
      <coneGeometry args={[0.85, 1.9, 32, 1, true]} />
      <meshBasicMaterial color={c} transparent opacity={0.06 + 0.03 * Math.sin(f * 0.25)} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  </group>
);

const loginTex = (fake: boolean) =>
  canvasTex(`login-${fake}`, (g, w, h) => {
    g.fillStyle = "#f8fafc";
    g.fillRect(0, 0, w, h);
    g.fillStyle = fake ? "#dc2626" : "#2563eb";
    g.fillRect(0, 0, w, 60);
    g.fillStyle = "#fff";
    g.font = "700 30px Arial";
    g.fillText(fake ? "ngan-hang-vn.co" : "Ngân hàng", 20, 40);
    g.fillStyle = "#334155";
    g.font = "700 34px Arial";
    g.fillText("ĐĂNG NHẬP", w / 2 - 100, 130);
    g.strokeStyle = "#94a3b8";
    g.lineWidth = 4;
    g.strokeRect(60, 170, w - 120, 50);
    g.strokeRect(60, 240, w - 120, 50);
    g.fillStyle = "#2563eb";
    g.fillRect(60, 320, w - 120, 56);
  }, 512, 400);

/** 1. Phishing: an email on a hook dangling over a laptop with a fake login page. */
const Phish: React.FC<PropArgs> = ({ f, color }) => {
  const sw = Math.sin(f * 0.05) * 0.15;
  return (
    <group>
      <Desk />
      <group position={[-0.1, 0.82, -0.1]}>
        <Box p={[0, 0, 0.15]} s={[0.9, 0.03, 0.55]} c="#9ca3af" m={0.7} ro={0.3} />
        <group position={[0, 0, -0.12]} rotation={[-0.2, 0, 0]}>
          <Box p={[0, 0.3, 0]} s={[0.9, 0.58, 0.03]} c="#4b5563" m={0.7} ro={0.3} />
          <mesh position={[0, 0.3, 0.017]}>
            <planeGeometry args={[0.82, 0.5]} />
            <meshStandardMaterial map={loginTex(true)} emissiveMap={loginTex(true)} emissive="#ffffff" emissiveIntensity={0.9} color="#000" toneMapped={false} />
          </mesh>
        </group>
      </group>
      {/* fishing line + hook + envelope */}
      <group position={[0.55, 2.7, 0.2]} rotation={[0, 0, sw]}>
        <mesh position={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 1.0, 4]} />
          <meshBasicMaterial color="#e5e7eb" />
        </mesh>
        <mesh position={[0, -1.05, 0]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.08, 0.012, 6, 16, Math.PI * 1.3]} />
          <meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0.2} />
        </mesh>
        <group position={[0, -1.3, 0]}>
          <RBox s={[0.5, 0.32, 0.04]} c="#fef3c7" rad={0.02} />
          <mesh position={[0, 0.06, 0.025]} rotation={[0, 0, Math.PI / 4]}>
            <planeGeometry args={[0.25, 0.25]} />
            <meshStandardMaterial color="#fde68a" />
          </mesh>
          <Label3D p={[0.18, 0.13, 0.04]} text="!" color="#dc2626" w={0.15} h={0.15} size={300} />
        </group>
      </group>
      <Hacker p={[1.25, 0, -0.3]} r={-0.6} f={f} c={color === "#ef4444" ? "#ef4444" : "#ef4444"} />
    </group>
  );
};

/** 2. Weak passwords: a padlock with spinning wheels and guesses flying at it. */
const GUESSES = ["123456", "password", "111111", "qwerty", "iloveyou", "000000"];
const Brute: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group position={[0, 1.0, 0]}>
      <mesh position={[0, 0.45, 0]}>
        <torusGeometry args={[0.32, 0.07, 12, 32, Math.PI]} />
        <meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0.2} />
      </mesh>
      <RBox s={[0.95, 0.8, 0.35]} c="#facc15" m={0.8} ro={0.25} rad={0.08} />
      {[-0.27, 0, 0.27].map((x, k) => (
        <group key={k} position={[x, -0.05, 0.19]} rotation={[f * (0.15 + k * 0.05), 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.12, 0.12, 0.2, 10]} />
            {mat("#1f2937", { metalness: 0.6 })}
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.25, 0.18]}>
        <planeGeometry args={[0.7, 0.04]} />
        {neon(color, 2)}
      </mesh>
    </group>
    {GUESSES.map((g, i) => {
      const t = (f * 0.012 + i / GUESSES.length) % 1;
      const a = i * 1.05;
      const r = 1.6 * (1 - t) + 0.45;
      return (
        <Label3D key={i} p={[Math.cos(a) * r, 1.0 + Math.sin(a * 1.3) * 0.6, Math.sin(a) * r * 0.5 + 0.2]} text={g} color={t > 0.8 ? "#f87171" : "#e2e8f0"} w={0.7} h={0.18} size={110} o={Math.min(1, (1 - t) * 4)} bg="rgba(15,23,42,0.85)" />
      );
    })}
    <Hacker p={[-1.3, 0, 0.3]} r={0.7} f={f} />
  </group>
);

/** 3. Reusing passwords: one glowing key opens every vault in a row. */
const Reuse: React.FC<PropArgs> = ({ f, color }) => {
  const step = Math.floor(f / 40) % 4;
  return (
    <group>
      {[-0.95, 0, 0.95].map((x, k) => {
        const open = k < step;
        return (
          <group key={k} position={[x, 0, -0.2]}>
            <RBox p={[0, 0.45, 0]} s={[0.7, 0.8, 0.6]} c="#334155" m={0.8} ro={0.3} rad={0.05} />
            <group position={[-0.35, 0.45, 0.3]} rotation={[0, open ? -1.6 : 0, 0]}>
              <RBox p={[0.33, 0, 0.02]} s={[0.66, 0.74, 0.05]} c="#64748b" m={0.9} ro={0.25} rad={0.02} />
              <mesh position={[0.33, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.1, 0.1, 0.03, 20]} />
                {neon(open ? "#ef4444" : color, 1.6)}
              </mesh>
            </group>
            {open && <Glow p={[0, 0.45, 0.2]} c="#facc15" s={0.7} o={0.5} />}
            <Label3D p={[0, 1.0, 0]} text={["Facebook", "Email", "Ngân hàng"][k]} color="#e2e8f0" w={0.8} h={0.18} size={100} />
          </group>
        );
      })}
      {/* key travelling between vaults */}
      <group position={[-0.95 + Math.min(step, 2) * 0.95 + Math.sin(f * 0.15) * 0.04, 0.5, 0.55]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <torusGeometry args={[0.08, 0.025, 8, 20]} />
          {neon("#facc15", 2.5)}
        </mesh>
        <Box p={[0, -0.2, 0]} s={[0.035, 0.28, 0.03]} c="#facc15" e="#facc15" ei={2} />
        <Box p={[0.04, -0.3, 0]} s={[0.06, 0.03, 0.03]} c="#facc15" e="#facc15" ei={2} />
        <Glow c="#facc15" s={0.5} o={0.6} />
      </group>
    </group>
  );
};

/** 4. Data leaks: a server database leaking glowing records to a hacker. */
const Leak: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {[0, 1, 2].map((k) => (
      <group key={k} position={[-0.5, 0.2 + k * 0.38, -0.1]}>
        <mesh>
          <cylinderGeometry args={[0.45, 0.45, 0.3, 32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.151, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.3, 0.44, 32]} />
          {neon(color, 1.2)}
        </mesh>
      </group>
    ))}
    {/* crack */}
    <mesh position={[-0.05, 0.6, 0.25]} rotation={[0, 0.5, 0.4]}>
      <boxGeometry args={[0.02, 0.4, 0.02]} />
      {neon("#ef4444", 4)}
    </mesh>
    {/* leaking records */}
    {Array.from({ length: 14 }, (_, i) => {
      const t = (f * 0.015 + i / 14) % 1;
      return (
        <group key={i} position={[-0.05 + t * 1.15, 0.6 + Math.sin(t * Math.PI) * 0.5 - t * 0.3, 0.25 + Math.sin(i * 2) * 0.15]} rotation={[0, 0, t * 4]}>
          <mesh>
            <boxGeometry args={[0.1, 0.06, 0.01]} />
            {neon(i % 3 ? "#38e8ff" : "#facc15", 2.5)}
          </mesh>
        </group>
      );
    })}
    <Label3D p={[0.45, 1.55, 0.2]} text={"email\nmật khẩu"} color="#fca5a5" w={0.8} h={0.38} size={100} />
    <Hacker p={[1.15, 0, 0.3]} r={-0.8} f={f} />
    <group position={[1.15, 0.95, 0.65]}>
      <RBox s={[0.3, 0.2, 0.05]} c="#111827" rad={0.02} />
    </group>
  </group>
);

/** 5. Keyloggers: every key press is sent to a spy bug. */
const Keylog: React.FC<PropArgs> = ({ f, color }) => {
  const pressed = Math.floor(f / 5) % 24;
  return (
    <group>
      <Desk w={1.9} />
      <Monitor p={[-0.2, 0.82, -0.2]} c="#1e3a8a" />
      {/* keyboard */}
      <group position={[-0.2, 0.86, 0.18]}>
        <RBox s={[0.9, 0.04, 0.32]} c="#1f2937" rad={0.015} />
        {Array.from({ length: 24 }, (_, k) => {
          const x = -0.38 + (k % 8) * 0.11;
          const z = -0.1 + Math.floor(k / 8) * 0.1;
          const on = k === pressed;
          return (
            <mesh key={k} position={[x, on ? 0.02 : 0.035, z]}>
              <boxGeometry args={[0.085, 0.03, 0.08]} />
              {on ? neon(color, 2.5) : mat("#374151")}
            </mesh>
          );
        })}
      </group>
      {/* spy bug */}
      <group position={[0.75, 0.88, 0.15]} rotation={[0, -0.8, 0]}>
        <mesh scale={[1, 0.6, 1.3]}>
          <sphereGeometry args={[0.1, 16, 12]} />
          {mat("#111827", { metalness: 0.6 })}
        </mesh>
        {[-1, 1].map((sd) =>
          [-0.05, 0, 0.05].map((z) => (
            <mesh key={`${sd}${z}`} position={[sd * 0.1, -0.03, z]} rotation={[0, 0, sd * 0.8]}>
              <cylinderGeometry args={[0.006, 0.006, 0.12, 4]} />
              {mat("#111827")}
            </mesh>
          )),
        )}
        <mesh position={[0, 0.03, 0.12]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          {neon("#ef4444", 4)}
        </mesh>
      </group>
      {/* packets flying from keyboard to bug, then off to the hacker */}
      {Array.from({ length: 5 }, (_, i) => {
        const t = (f * 0.03 + i / 5) % 1;
        return (
          <mesh key={i} position={[-0.2 + t * 0.95, 0.95 + Math.sin(t * Math.PI) * 0.3, 0.18]}>
            <boxGeometry args={[0.04, 0.04, 0.04]} />
            {neon("#ef4444", 3)}
          </mesh>
        );
      })}
      <Label3D p={[0.2, 1.75, 0.2]} text="m a t k h a u 1 2 3" color="#fca5a5" w={1.4} h={0.18} size={90} />
    </group>
  );
};

/** 6. Evil-twin Wi-Fi: two routers with the same name, one is the hacker's. */
const WifiArcs: React.FC<{ c: string; f: number }> = ({ c, f }) => (
  <group rotation={[0, 0, 0]}>
    {[0, 1, 2].map((k) => {
      const pulse = ((f * 0.03 + k / 3) % 1);
      return (
        <mesh key={k} position={[0, 0.05, 0]} rotation={[0, 0, Math.PI / 4]}>
          <torusGeometry args={[0.12 + k * 0.12, 0.014, 6, 24, Math.PI / 2]} />
          {neon(c, 1 + (1 - pulse) * 2.5)}
        </mesh>
      );
    })}
  </group>
);
const Wifi: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {/* cafe table */}
    <group position={[0, 0, 0.35]}>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.04, 28]} />
        {mat("#e5e7eb", { roughness: 0.3 })}
      </mesh>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.7, 10]} />
        {mat("#374151", { metalness: 0.8 })}
      </mesh>
      <mesh position={[0.15, 0.77, 0.1]}>
        <cylinderGeometry args={[0.06, 0.05, 0.1, 16]} />
        {mat("#f8fafc")}
      </mesh>
      <RBox p={[-0.12, 0.73, 0.05]} s={[0.16, 0.012, 0.3]} c="#111827" rad={0.005} />
      <Person p={[-0.45, 0, 0.35]} color="#22c55e" seed={4} r={0.8} sit f={f} />
    </group>
    {/* legit router */}
    <group position={[-0.95, 1.2, -0.5]}>
      <RBox s={[0.45, 0.1, 0.3]} c="#f8fafc" rad={0.03} />
      <Box p={[-0.15, 0.15, -0.1]} s={[0.025, 0.25, 0.025]} c="#f8fafc" />
      <Box p={[0.15, 0.15, -0.1]} s={[0.025, 0.25, 0.025]} c="#f8fafc" />
      <group position={[0, 0.35, 0]}><WifiArcs c="#4ade80" f={f} /></group>
      <Label3D p={[0, -0.22, 0]} text="Cafe_Free" color="#86efac" w={0.7} h={0.16} size={100} />
    </group>
    {/* evil twin */}
    <group position={[0.95, 1.2, -0.5]}>
      <RBox s={[0.45, 0.1, 0.3]} c="#111827" rad={0.03} />
      <Box p={[-0.15, 0.15, -0.1]} s={[0.025, 0.25, 0.025]} c="#111827" />
      <Box p={[0.15, 0.15, -0.1]} s={[0.025, 0.25, 0.025]} c="#111827" />
      <group position={[0, 0.35, 0]}><WifiArcs c="#ef4444" f={f} /></group>
      <Label3D p={[0, -0.22, 0]} text="Cafe_Free" color="#fca5a5" w={0.7} h={0.16} size={100} />
    </group>
    <Packets3 f={f} />
    <Hacker p={[1.3, 0, 0.1]} r={-0.6} f={f} s={0.9} />
  </group>
);
const Packets3: React.FC<{ f: number }> = ({ f }) => (
  <>
    {Array.from({ length: 4 }, (_, i) => {
      const t = (f * 0.02 + i / 4) % 1;
      return (
        <mesh key={i} position={[-0.1 + t * 1.05, 0.85 + t * 0.45, 0.4 - t * 0.9]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          {neon("#ef4444", 3)}
        </mesh>
      );
    })}
  </>
);

/** 7. OTP scam: a phone receives a 6-digit code, a caller asks for it. */
const Otp: React.FC<PropArgs> = ({ f, color }) => {
  const t = (f % 120) / 120;
  return (
    <group>
      {/* giant phone */}
      <group position={[-0.5, 1.05, 0]} rotation={[0, 0.25, 0]}>
        <RBox s={[0.7, 1.35, 0.08]} c="#0f172a" rad={0.08} m={0.6} ro={0.25} />
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[0.62, 1.22]} />
          <meshStandardMaterial color="#000" emissive="#1e3a8a" emissiveIntensity={0.7} />
        </mesh>
        <group position={[0, 0.25, 0.05]}>
          <RBox s={[0.54, 0.3, 0.02]} c="#f8fafc" rad={0.04} />
          <Label3D p={[0, 0.06, 0.015]} text="Mã OTP của bạn:" color="#334155" w={0.5} h={0.08} size={80} />
          <Label3D p={[0, -0.05, 0.015]} text="4 8 2 9 1 7" color="#2563eb" w={0.5} h={0.13} size={110} />
        </group>
        <Label3D p={[0, -0.25, 0.05]} text={"KHÔNG chia sẻ\nmã này cho ai"} color="#fca5a5" w={0.55} h={0.2} size={80} />
      </group>
      {/* code digits flying out toward the scammer */}
      {t > 0.3 &&
        "482917".split("").map((d, k) => {
          const u = Math.min(1, (t - 0.3) * 2.2 - k * 0.08);
          if (u <= 0) return null;
          return <Label3D key={k} p={[-0.4 + u * 1.5, 1.35 + Math.sin(u * Math.PI) * 0.4 + k * 0.02, 0.2]} text={d} color="#facc15" w={0.18} h={0.18} size={160} />;
        })}
      <Hacker p={[1.05, 0, 0.2]} r={-0.7} f={f} />
      {/* scammer's phone + speech bubble */}
      <RBox p={[0.98, 0.98, 0.42]} s={[0.08, 0.16, 0.02]} c="#111827" rad={0.01} />
      <group position={[1.05, 1.65, 0.2]}>
        <RBox s={[0.95, 0.32, 0.05]} c="#fee2e2" rad={0.06} />
        <Label3D p={[0, 0, 0.03]} text={"“Tôi là nhân viên\nngân hàng...”"} color="#991b1b" w={0.9} h={0.3} size={80} />
      </group>
      <mesh position={[-0.5, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.5, 40]} />
        {neon(color, 1.5)}
      </mesh>
    </group>
  );
};

export const HACK_PROPS: Record<string, React.FC<PropArgs>> = {
  "hack-phish": Phish,
  "hack-brute": Brute,
  "hack-reuse": Reuse,
  "hack-leak": Leak,
  "hack-keylog": Keylog,
  "hack-wifi": Wifi,
  "hack-otp": Otp,
};

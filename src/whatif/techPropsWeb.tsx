/** Station props for "Bấm Enter thì chuyện gì xảy ra?" (how a web request works). */
import React from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Box, Desk, Glow, Label3D, Person, RBox, Tube, canvasTex, mat, neon, type PropArgs, type V3 } from "./techKit";

const browserTex = (stage: number) =>
  canvasTex(`browser-${stage}`, (g, w, h) => {
    g.fillStyle = "#e2e8f0";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#cbd5e1";
    g.fillRect(0, 0, w, 54);
    ["#ef4444", "#f59e0b", "#22c55e"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(24 + i * 26, 27, 8, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = "#fff";
    g.beginPath();
    g.roundRect(110, 12, w - 130, 30, 15);
    g.fill();
    g.fillStyle = "#334155";
    g.font = "600 20px Arial";
    g.fillText("🔒 google.com", 128, 34);
    if (stage >= 1) {
      g.fillStyle = "#fff";
      g.fillRect(0, 54, w, h - 54);
      g.font = "800 64px Arial";
      const word = "Google";
      const cols = ["#4285f4", "#ea4335", "#fbbc05", "#4285f4", "#34a853", "#ea4335"];
      let x = w / 2 - 105;
      word.split("").forEach((ch, i) => {
        g.fillStyle = cols[i];
        g.fillText(ch, x, 190);
        x += g.measureText(ch).width;
      });
      g.strokeStyle = "#cbd5e1";
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(70, 230, w - 140, 46, 23);
      g.stroke();
    }
    if (stage >= 2) {
      g.fillStyle = "#94a3b8";
      for (let r = 0; r < 4; r++) g.fillRect(90, 310 + r * 26, w - 180 - (r % 2) * 80, 10);
    }
  }, 512, 420);

/** 1. Typing the address: a giant Enter key gets pressed. */
const Type: React.FC<PropArgs> = ({ f, color }) => {
  const press = Math.max(0, Math.sin(f * 0.12)) > 0.85 ? 1 : 0;
  return (
    <group>
      <Desk w={1.9} />
      <group position={[-0.3, 0.83, -0.15]}>
        <RBox p={[0, 0.38, 0]} s={[1.0, 0.66, 0.04]} c="#111827" rad={0.02} m={0.6} />
        <mesh position={[0, 0.38, 0.022]}>
          <planeGeometry args={[0.92, 0.58]} />
          <meshStandardMaterial map={browserTex(0)} emissiveMap={browserTex(0)} emissive="#ffffff" emissiveIntensity={0.85} color="#000" toneMapped={false} />
        </mesh>
        <Box p={[0, 0.03, 0]} s={[0.06, 0.06, 0.06]} c="#374151" />
      </group>
      {/* giant enter key */}
      <group position={[0.55, 0.86 - press * 0.05, 0.2]}>
        <RBox s={[0.42, 0.14, 0.32]} c={color} e={color} ei={0.6 + press * 2} rad={0.05} />
        <Label3D p={[0, 0.075, 0]} r={[-Math.PI / 2, 0, 0]} text="ENTER ↵" color="#0b1020" w={0.38} h={0.14} size={100} />
      </group>
      {press > 0 && <Glow p={[0.55, 1.0, 0.2]} c={color} s={1.2} o={0.7} />}
      {/* typed letters flying into the screen */}
      {"google.com".split("").map((ch, k) => {
        const t = (f * 0.015 + k / 10) % 1;
        return <Label3D key={k} p={[0.5 - t * 0.8, 1.1 + t * 0.4, 0.25 - t * 0.35]} text={ch} color="#e2e8f0" w={0.14} h={0.14} size={180} o={Math.sin(t * Math.PI)} />;
      })}
      <Person p={[0.5, 0, 0.75]} color="#0ea5e9" seed={1} r={Math.PI} sit f={f} />
    </group>
  );
};

/** 2. DNS: asking the internet's phone book for google.com's IP address. */
const Dns: React.FC<PropArgs> = ({ f, color }) => {
  const t = (f % 120) / 120;
  return (
    <group>
      {/* phone-book tower */}
      <group position={[0.6, 0, -0.2]}>
        {Array.from({ length: 6 }, (_, k) => (
          <RBox key={k} p={[0, 0.12 + k * 0.22, 0]} s={[0.75 - k * 0.04, 0.2, 0.6 - k * 0.03]} c={k % 2 ? "#1e293b" : "#334155"} m={0.6} ro={0.3} rad={0.03} />
        ))}
        {Array.from({ length: 6 }, (_, k) => (
          <mesh key={k} position={[0, 0.12 + k * 0.22, 0.31 - k * 0.015]}>
            <planeGeometry args={[0.55 - k * 0.04, 0.03]} />
            {neon(color, Math.floor(f / 6 + k) % 3 === 0 ? 3 : 0.8)}
          </mesh>
        ))}
        <Label3D p={[0, 1.6, 0]} text="DNS" color={color} w={0.6} h={0.25} size={140} />
      </group>
      {/* question bubble going in */}
      {t < 0.5 && (
        <group position={[-0.9 + t * 2.6, 1.1 + Math.sin(t * Math.PI * 2) * 0.1, 0.3]}>
          <RBox s={[0.85, 0.22, 0.05]} c="#f8fafc" rad={0.06} />
          <Label3D p={[0, 0, 0.03]} text="google.com ở đâu?" color="#0f172a" w={0.8} h={0.18} size={90} />
        </group>
      )}
      {/* answer coming back */}
      {t >= 0.5 && (
        <group position={[0.4 - (t - 0.5) * 2.6, 1.1, 0.3]}>
          <RBox s={[0.85, 0.22, 0.05]} c={color} e={color} ei={0.6} rad={0.06} />
          <Label3D p={[0, 0, 0.03]} text="142.250.x.x" color="#0b1020" w={0.8} h={0.18} size={100} />
        </group>
      )}
      <group position={[-1.1, 0, 0.3]}>
        <RBox p={[0, 0.5, 0]} s={[0.45, 0.32, 0.03]} c="#111827" rad={0.02} r={[0, 0.5, 0]} />
        <Box p={[0, 0.25, 0]} s={[0.04, 0.5, 0.04]} c="#374151" />
      </group>
    </group>
  );
};

/** 3. Handshake + encryption: two hands meet, a padlock locks the channel. */
const Tls: React.FC<PropArgs> = ({ f, color }) => {
  const k = (Math.sin(f * 0.05) + 1) / 2;
  const meet = 0.15 + k * 0.25;
  return (
    <group position={[0, 0, 0.1]}>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * (0.35 + meet), 1.0, 0]}>
          <RBox s={[0.45, 0.22, 0.25]} c={sd < 0 ? "#0ea5e9" : "#f59e0b"} rad={0.1} />
          {[0, 1, 2, 3].map((j) => (
            <RBox key={j} p={[-sd * 0.28, 0.07 - j * 0.05, 0]} s={[0.16, 0.04, 0.2]} c={sd < 0 ? "#0ea5e9" : "#f59e0b"} rad={0.018} />
          ))}
          <Label3D p={[sd * 0.15, -0.3, 0]} text={sd < 0 ? "Bạn" : "Google"} color="#e2e8f0" w={0.6} h={0.16} size={100} />
        </group>
      ))}
      {/* encrypted tunnel */}
      <mesh position={[0, 1.0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.4, 0.4, 2.6, 32, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.07} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {[-1.2, -0.6, 0, 0.6, 1.2].map((x) => (
        <mesh key={x} position={[x, 1.0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.4, 0.008, 4, 40]} />
          {neon(color, 1.5)}
        </mesh>
      ))}
      {/* padlock */}
      <group position={[0, 1.75 + Math.sin(f * 0.08) * 0.05, 0]}>
        <mesh position={[0, 0.17, 0]}>
          <torusGeometry args={[0.12, 0.03, 10, 24, Math.PI]} />
          <meshStandardMaterial color="#e5e7eb" metalness={1} roughness={0.2} />
        </mesh>
        <RBox s={[0.34, 0.28, 0.14]} c="#facc15" m={0.8} ro={0.25} rad={0.04} />
        <Glow c="#facc15" s={0.8} o={0.4} />
      </group>
      {/* scrambled characters flowing */}
      {Array.from({ length: 6 }, (_, i) => {
        const t = (f * 0.015 + i / 6) % 1;
        return <Label3D key={i} p={[-1.2 + t * 2.4, 1.0 + Math.sin(i * 2) * 0.15, 0]} text={["x9#", "$Qa", "7&k", "@Lz", "!3p", "%Rw"][i]} color={color} w={0.3} h={0.14} size={110} />;
      })}
    </group>
  );
};

/** 4. Packets hop across many routers toward the destination. */
const ROUTERS: V3[] = [[-1.3, 0.7, 0.4], [-0.7, 1.15, -0.3], [-0.1, 0.8, 0.35], [0.5, 1.25, -0.35], [1.1, 0.75, 0.3]];
const Router: React.FC<PropArgs> = ({ f, color }) => {
  const t = (f * 0.01) % 1;
  const seg = t * (ROUTERS.length - 1);
  const k = Math.floor(seg);
  const u = seg - k;
  const a = ROUTERS[k];
  const b = ROUTERS[k + 1];
  return (
    <group>
      {ROUTERS.map((p, i) => (
        <group key={i} position={p}>
          <mesh position={[0, -p[1] / 2, 0]}>
            <cylinderGeometry args={[0.03, 0.05, p[1], 6]} />
            {mat("#334155", { metalness: 0.7 })}
          </mesh>
          <RBox s={[0.42, 0.13, 0.3]} c="#1e293b" m={0.6} rad={0.03} />
          {[-0.1, 0, 0.1].map((x) => (
            <mesh key={x} position={[x, 0.051, 0.1]}>
              <sphereGeometry args={[0.015, 6, 6]} />
              {neon(i <= k ? color : "#475569", i <= k ? 3 : 0.5)}
            </mesh>
          ))}
        </group>
      ))}
      {ROUTERS.slice(0, -1).map((p, i) => (
        <Tube key={i} pts={[[p[0], p[1] + 0.06, p[2]], [(p[0] + ROUTERS[i + 1][0]) / 2, Math.max(p[1], ROUTERS[i + 1][1]) + 0.35, (p[2] + ROUTERS[i + 1][2]) / 2], [ROUTERS[i + 1][0], ROUTERS[i + 1][1] + 0.06, ROUTERS[i + 1][2]]]} c={color} r={0.008} ei={i < k ? 2 : 0.6} seg={16} />
      ))}
      {/* the packet (an envelope cube) */}
      <group position={[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 0.16 + Math.sin(u * Math.PI) * 0.3, a[2] + (b[2] - a[2]) * u]}>
        <RBox s={[0.16, 0.11, 0.06]} c="#facc15" e="#facc15" ei={1.2} rad={0.02} />
        <Glow c="#facc15" s={0.5} o={0.6} />
      </group>
      <Label3D p={[0, 2.05, 0]} text="hàng chục chặng" color={color} w={1.2} h={0.22} size={100} />
    </group>
  );
};

/** 5. Data center: rows of servers, cooling and a glowing core. */
const DataCenter: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {[-0.6, 0, 0.6].map((z, row) =>
      [-1.05, -0.35, 0.35, 1.05].map((x, col) => (
        <group key={`${row}${col}`} position={[x, 0, z - 0.1]}>
          <RBox p={[0, 0.45, 0]} s={[0.5, 0.9, 0.35]} c="#0b1020" m={0.7} ro={0.3} rad={0.02} />
          {Array.from({ length: 5 }, (_, j) => {
            const on = (Math.floor(f / 3) + j * 7 + col * 3 + row * 5) % 5 !== 0;
            return (
              <mesh key={j} position={[0, 0.15 + j * 0.15, 0.18]}>
                <planeGeometry args={[0.38, 0.02]} />
                {neon(on ? color : "#1e3a5f", on ? 2.2 : 0.3)}
              </mesh>
            );
          })}
        </group>
      )),
    )}
    {/* cold air flow */}
    {Array.from({ length: 10 }, (_, i) => {
      const t = (f * 0.012 + i / 10) % 1;
      return (
        <mesh key={i} position={[-1.3 + t * 2.6, 1.15 + Math.sin(t * 6 + i) * 0.05, -0.6 + (i % 3) * 0.6]}>
          <boxGeometry args={[0.18, 0.01, 0.01]} />
          {neon("#93c5fd", 1.5, { transparent: true, opacity: Math.sin(t * Math.PI) })}
        </mesh>
      );
    })}
    <Person p={[0, 0, 0.7]} color="#64748b" seed={3} f={f} s={0.9} />
  </group>
);

/** 6. Response arrives: the page assembles itself from HTML/CSS/JS blocks. */
const Render: React.FC<PropArgs> = ({ f, color }) => {
  const stage = Math.floor((f % 150) / 50);
  const blocks: [string, string][] = [["HTML", "#f97316"], ["CSS", "#3b82f6"], ["JS", "#facc15"]];
  return (
    <group>
      <group position={[0, 1.2, -0.3]}>
        <RBox s={[1.7, 1.25, 0.06]} c="#111827" rad={0.04} m={0.6} />
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[1.6, 1.15]} />
          <meshStandardMaterial map={browserTex(stage)} emissiveMap={browserTex(stage)} emissive="#ffffff" emissiveIntensity={0.85} color="#000" toneMapped={false} />
        </mesh>
      </group>
      {blocks.map(([b, c], k) => {
        const t = ((f * 0.012 + k / 3) % 1);
        return (
          <group key={b} position={[-0.8 + k * 0.8, 0.35 + t * 0.5, 0.5 - t * 0.6]} rotation={[0, t * 2, 0]} scale={1 - t * 0.5}>
            <RBox s={[0.42, 0.24, 0.24]} c={c} e={c} ei={0.5} rad={0.04} />
            <Label3D p={[0, 0, 0.125]} text={b} color="#0b1020" w={0.4} h={0.18} size={110} />
          </group>
        );
      })}
      <Label3D p={[0, 2.0, -0.3]} text="< 1 giây" color={color} w={0.9} h={0.24} size={120} />
    </group>
  );
};

export const WEB_PROPS: Record<string, React.FC<PropArgs>> = {
  "web-type": Type,
  "web-dns": Dns,
  "web-tls": Tls,
  "web-router": Router,
  "web-dc": DataCenter,
  "web-render": Render,
};

/** Station props for "Điện thoại theo dõi bạn thế nào?" */
import React from "react";
import * as THREE from "three";
import { Box, Glow, Label3D, Person, RBox, Tube, canvasTex, mat, neon, type PropArgs, type V3 } from "./techKit";

const mapTex = () =>
  canvasTex("map", (g, w, h) => {
    g.fillStyle = "#dbeafe";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#bbf7d0";
    g.fillRect(30, 40, 160, 120);
    g.fillRect(300, 300, 180, 160);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 22;
    [[0, 220, w, 260], [240, 0, 200, h], [0, 420, w, 380]].forEach(([a, b, c, d]) => {
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(c, d);
      g.stroke();
    });
    g.fillStyle = "#93c5fd";
    g.beginPath();
    g.arc(420, 110, 60, 0, Math.PI * 2);
    g.fill();
  });

const BigPhone: React.FC<{ p: V3; r?: V3; s?: number; tex?: THREE.Texture; screen?: string; children?: React.ReactNode }> = ({ p, r, s = 1, tex, screen = "#0f172a", children }) => (
  <group position={p} rotation={r} scale={s}>
    <RBox s={[0.62, 1.2, 0.07]} c="#0b1020" rad={0.08} m={0.7} ro={0.2} />
    <mesh position={[0, 0, 0.038]}>
      <planeGeometry args={[0.56, 1.1]} />
      {tex ? (
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.7} color="#000" toneMapped={false} />
      ) : (
        <meshStandardMaterial color="#000" emissive={screen} emissiveIntensity={0.6} />
      )}
    </mesh>
    <group position={[0, 0, 0.045]}>{children}</group>
  </group>
);

const Pin: React.FC<{ p: V3; c: string; s?: number }> = ({ p, c, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.12, 0]}>
      <sphereGeometry args={[0.09, 20, 16]} />
      {neon(c, 1.8)}
    </mesh>
    <mesh position={[0, 0.02, 0]} rotation={[Math.PI, 0, 0]}>
      <coneGeometry args={[0.07, 0.14, 16]} />
      {neon(c, 1.8)}
    </mesh>
    <mesh position={[0, 0.12, 0.07]}>
      <sphereGeometry args={[0.035, 10, 10]} />
      <meshBasicMaterial color="#ffffff" />
    </mesh>
  </group>
);

/** 1. Location: GPS satellites, cell towers and Wi-Fi all pin you on the map. */
const Gps: React.FC<PropArgs> = ({ f, color }) => {
  const me: V3 = [0, 1.05, 0.15];
  const srcs: [V3, string][] = [[[-1.3, 2.2, -0.4], "#facc15"], [[1.3, 2.0, -0.4], "#a78bfa"], [[-1.2, 0.9, 0.2], "#38e8ff"], [[1.2, 0.8, 0.3], "#4ade80"]];
  return (
    <group>
      <BigPhone p={me} r={[-0.15, 0, 0]} tex={mapTex()}>
        <Pin p={[0.05, -0.05, 0.02]} c="#ef4444" s={1.2 + Math.sin(f * 0.15) * 0.1} />
      </BigPhone>
      {srcs.map(([p, c], k) => (
        <group key={k}>
          <group position={p}>
            {k < 2 ? (
              <>
                <RBox s={[0.2, 0.06, 0.12]} c="#cbd5e1" m={0.9} rad={0.01} />
                <Box p={[0.22, 0, 0]} s={[0.25, 0.01, 0.1]} c="#1e3a8a" e="#1d4ed8" ei={0.3} />
                <Box p={[-0.22, 0, 0]} s={[0.25, 0.01, 0.1]} c="#1e3a8a" e="#1d4ed8" ei={0.3} />
              </>
            ) : k === 2 ? (
              <group>
                <mesh position={[0, -0.4, 0]}>
                  <cylinderGeometry args={[0.02, 0.06, 0.9, 4]} />
                  {mat("#94a3b8", { metalness: 0.8 })}
                </mesh>
                <Box p={[0, 0, 0]} s={[0.12, 0.2, 0.05]} c="#e5e7eb" />
              </group>
            ) : (
              <RBox s={[0.3, 0.07, 0.2]} c="#f8fafc" rad={0.02} />
            )}
          </group>
          <Tube pts={[p, [(p[0] + me[0]) / 2, (p[1] + me[1]) / 2 + 0.1, (p[2] + me[2]) / 2], me]} c={c} r={0.006} ei={1.4} seg={8} />
          {(() => {
            const t = (f * 0.02 + k / 4) % 1;
            return (
              <mesh position={[p[0] + (me[0] - p[0]) * t, p[1] + (me[1] - p[1]) * t, p[2] + (me[2] - p[2]) * t]}>
                <sphereGeometry args={[0.035, 8, 8]} />
                {neon(c, 4)}
              </mesh>
            );
          })()}
        </group>
      ))}
      <mesh position={[0, 0.02, 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5 + ((f * 0.02) % 1) * 0.8, 0.53 + ((f * 0.02) % 1) * 0.8, 48]} />
        <meshBasicMaterial color={color} transparent opacity={1 - ((f * 0.02) % 1)} toneMapped={false} />
      </mesh>
    </group>
  );
};

/** 2. App permissions: camera, mic, contacts, photos cards flipping on. */
const PERMS: [string, string][] = [["📷", "Camera"], ["🎤", "Micro"], ["👥", "Danh bạ"], ["🖼️", "Ảnh"], ["📍", "Vị trí"]];
const Perm: React.FC<PropArgs> = ({ f, color }) => {
  const on = Math.floor(f / 18) % (PERMS.length + 2);
  return (
    <group>
      <BigPhone p={[-0.65, 1.05, 0]} r={[0, 0.35, 0]} screen="#1e293b">
        <Label3D p={[0, 0.4, 0]} text="App đèn pin" color="#e2e8f0" w={0.5} h={0.12} size={90} />
        <Label3D p={[0, 0.2, 0]} text="muốn truy cập:" color="#94a3b8" w={0.5} h={0.1} size={80} />
      </BigPhone>
      {PERMS.map(([ic, name], k) => {
        const lit = k < on;
        return (
          <group key={k} position={[0.45, 1.65 - k * 0.3, 0.1]}>
            <RBox s={[0.95, 0.24, 0.05]} c={lit ? "#1f2937" : "#334155"} rad={0.05} />
            <Label3D p={[-0.18, 0, 0.03]} text={`${ic} ${name}`} color="#f8fafc" w={0.55} h={0.17} size={90} />
            <group position={[0.32, 0, 0.03]}>
              <RBox s={[0.2, 0.11, 0.03]} c={lit ? "#ef4444" : "#64748b"} e={lit ? "#ef4444" : undefined} ei={0.8} rad={0.05} />
              <mesh position={[lit ? 0.05 : -0.05, 0, 0.02]}>
                <sphereGeometry args={[0.045, 12, 12]} />
                {mat("#ffffff")}
              </mesh>
            </group>
          </group>
        );
      })}
      <Glow p={[0.45, 1.0, 0.2]} c={color} s={0.8} o={0.2} />
    </group>
  );
};

/** 3. Advertising ID: a person tagged with an ID, ads follow them around. */
const AdId: React.FC<PropArgs> = ({ f, color }) => {
  const x = Math.sin(f * 0.03) * 0.5;
  return (
    <group>
      <Person p={[x, 0, 0.3]} color="#0ea5e9" seed={1} r={Math.cos(f * 0.03) > 0 ? Math.PI / 2 : -Math.PI / 2} f={f} />
      <group position={[x, 1.25, 0.3]}>
        <RBox s={[0.55, 0.16, 0.03]} c={color} e={color} ei={0.8} rad={0.04} />
        <Label3D p={[0, 0, 0.02]} text="ID: 7F3A-91C2" color="#0b1020" w={0.5} h={0.12} size={90} />
      </group>
      {[-1.1, 0, 1.1].map((bx, k) => (
        <group key={k} position={[bx, 1.0, -0.6]} rotation={[0, -bx * 0.2, 0]}>
          <Box p={[0, -0.5, 0]} s={[0.05, 1.0, 0.05]} c="#475569" />
          <RBox p={[0, 0.25, 0]} s={[0.75, 0.5, 0.05]} c="#111827" rad={0.03} />
          <mesh position={[0, 0.25, 0.03]}>
            <planeGeometry args={[0.68, 0.43]} />
            {neon(["#f472b6", "#facc15", "#38e8ff"][k], Math.abs(bx - x) < 0.7 ? 1.6 : 0.3)}
          </mesh>
          <Label3D p={[0, 0.25, 0.04]} text={["👟 Giày -50%", "📱 Ốp lưng", "✈️ Vé rẻ"][k]} color="#0b1020" w={0.6} h={0.16} size={90} o={Math.abs(bx - x) < 0.7 ? 1 : 0.3} />
        </group>
      ))}
    </group>
  );
};

/** 4. Photo metadata: a photo reveals the exact GPS location it was taken. */
const Photo: React.FC<PropArgs> = ({ f, color }) => {
  const reveal = (Math.sin(f * 0.04) + 1) / 2;
  return (
    <group>
      <group position={[-0.35, 1.1, 0]} rotation={[0, 0.3, 0]}>
        <RBox s={[0.95, 0.75, 0.04]} c="#f8fafc" rad={0.02} />
        <mesh position={[0, 0.05, 0.022]}>
          <planeGeometry args={[0.85, 0.55]} />
          <meshBasicMaterial map={canvasTex("photo", (g, w, h) => {
            const sky = g.createLinearGradient(0, 0, 0, h);
            sky.addColorStop(0, "#38bdf8");
            sky.addColorStop(1, "#bae6fd");
            g.fillStyle = sky;
            g.fillRect(0, 0, w, h);
            g.fillStyle = "#facc15";
            g.beginPath();
            g.arc(w * 0.75, h * 0.3, 40, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = "#16a34a";
            g.beginPath();
            g.moveTo(0, h);
            g.lineTo(w * 0.35, h * 0.45);
            g.lineTo(w * 0.7, h);
            g.fill();
            g.fillStyle = "#f97316";
            g.fillRect(w * 0.55, h * 0.6, 90, 100);
          })} toneMapped={false} />
        </mesh>
      </group>
      {/* metadata panel sliding out */}
      <group position={[-0.35 + reveal * 0.9, 1.1, -0.15]} rotation={[0, 0.3, 0]}>
        <RBox s={[0.85, 0.65, 0.03]} c="#0f172a" rad={0.04} />
        <Label3D p={[0, 0.2, 0.02]} text="EXIF" color={color} w={0.4} h={0.12} size={100} />
        <Label3D p={[0, 0.03, 0.02]} text="📍 21.0285, 105.8542" color="#fca5a5" w={0.8} h={0.12} size={80} />
        <Label3D p={[0, -0.12, 0.02]} text="🕒 28/11 · 18:42" color="#e2e8f0" w={0.8} h={0.12} size={80} />
      </group>
      <Pin p={[0.85, 1.65, 0.2]} c="#ef4444" s={1.3 * reveal} />
    </group>
  );
};

/** 5. "Is the mic listening?" — a microphone with a big question mark. */
const Mic: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group position={[-0.35, 0, 0]}>
      <mesh position={[0, 1.35, 0]}>
        <capsuleGeometry args={[0.2, 0.3, 8, 20]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.3} />
      </mesh>
      {Array.from({ length: 6 }, (_, k) => (
        <mesh key={k} position={[0, 1.2 + k * 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.205, 0.006, 4, 28]} />
          {mat("#64748b")}
        </mesh>
      ))}
      <mesh position={[0, 1.05, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.28, 0.025, 8, 24, Math.PI]} />
        {mat("#94a3b8", { metalness: 0.8 })}
      </mesh>
      <Box p={[0, 0.75, 0]} s={[0.05, 0.5, 0.05]} c="#94a3b8" m={0.8} />
      <RBox p={[0, 0.5, 0]} s={[0.4, 0.04, 0.3]} c="#334155" rad={0.02} />
      {/* sound waves */}
      {[0, 1, 2].map((k) => {
        const t = (f * 0.02 + k / 3) % 1;
        return (
          <mesh key={k} position={[0.25 + t * 0.4, 1.35, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.15 + t * 0.2, 0.01, 4, 24, Math.PI]} />
            {neon(color, 2 * (1 - t))}
          </mesh>
        );
      })}
    </group>
    <Label3D p={[0.75, 1.4, 0.1]} text="?" color={color} w={0.6} h={0.6} size={380} />
    <Person p={[0.85, 0, 0.5]} color="#f59e0b" seed={2} r={-0.5} f={f} />
  </group>
);

/** 6. Data brokers: your data cubes are packed and sold to many buyers. */
const Broker: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {/* market stall */}
    <group position={[0, 0, -0.3]}>
      <RBox p={[0, 0.4, 0]} s={[1.6, 0.8, 0.6]} c="#78350f" rad={0.03} />
      {[-0.75, 0.75].map((x) => <Box key={x} p={[x, 1.15, 0.25]} s={[0.05, 1.5, 0.05]} c="#78350f" />)}
      <mesh position={[0, 1.95, 0.05]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[1.8, 0.04, 0.9]} />
        {mat("#dc2626")}
      </mesh>
      <Label3D p={[0, 1.6, 0.28]} text="DỮ LIỆU GIÁ RẺ" color="#fde68a" w={1.3} h={0.2} size={100} />
      {Array.from({ length: 9 }, (_, k) => (
        <group key={k} position={[-0.55 + (k % 3) * 0.55, 0.92 + Math.floor(k / 3) * 0.0, -0.1 + Math.floor(k / 3) * 0.18]}>
          <mesh rotation={[0, f * 0.01 + k, 0]}>
            <boxGeometry args={[0.18, 0.18, 0.18]} />
            {neon(["#38e8ff", "#f472b6", "#facc15", "#4ade80", "#a78bfa"][k % 5], 1.4)}
          </mesh>
          <Label3D p={[0, 0.17, 0]} text={["📍", "🛒", "❤️", "📞", "🎵", "🏠", "💰", "📸", "🔎"][k]} color="#ffffff" w={0.16} h={0.16} size={200} />
        </group>
      ))}
    </group>
    {/* buyers */}
    {[-1.0, 0, 1.0].map((x, k) => (
      <Person key={k} p={[x, 0, 0.75]} color={["#64748b", "#334155", "#475569"][k]} seed={k + 3} r={Math.PI} f={f} />
    ))}
    {/* cubes flying to buyers */}
    {Array.from({ length: 3 }, (_, i) => {
      const t = (f * 0.015 + i / 3) % 1;
      const tx = [-1.0, 0, 1.0][i];
      return (
        <mesh key={i} position={[tx * t, 1.0 + Math.sin(t * Math.PI) * 0.5, -0.2 + t * 0.95]}>
          <boxGeometry args={[0.12, 0.12, 0.12]} />
          {neon(color, 2.5)}
        </mesh>
      );
    })}
  </group>
);

export const PRIVACY_PROPS: Record<string, React.FC<PropArgs>> = {
  "priv-gps": Gps,
  "priv-perm": Perm,
  "priv-adid": AdId,
  "priv-photo": Photo,
  "priv-mic": Mic,
  "priv-broker": Broker,
};

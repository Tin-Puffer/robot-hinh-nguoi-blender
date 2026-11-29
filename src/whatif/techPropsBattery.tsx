/** Station props for "6 thói quen làm pin điện thoại chai nhanh". */
import React from "react";
import * as THREE from "three";
import { canvasTex, Box, Glow, Label3D, Person, RBox, mat, neon, type PropArgs, type V3 } from "./techKit";

/** Big glossy battery with a fill level (0..1). */
export const Battery: React.FC<{ p: V3; level: number; s?: number; r?: V3; label?: string }> = ({ p, level, s = 1, r, label }) => {
  const c = level > 0.5 ? "#4ade80" : level > 0.2 ? "#facc15" : "#ef4444";
  const lv = Math.max(0.02, level);
  return (
    <group position={p} scale={s} rotation={r}>
      <mesh>
        <boxGeometry args={[0.5, 0.9, 0.3]} />
        <meshPhysicalMaterial color="#e2e8f0" transparent opacity={0.25} roughness={0.05} metalness={0.1} depthWrite={false} />
      </mesh>
      <RBox p={[0, 0.5, 0]} s={[0.2, 0.08, 0.16]} c="#cbd5e1" m={0.9} ro={0.2} rad={0.02} />
      <mesh position={[0, -0.42 + (0.84 * lv) / 2, 0]}>
        <boxGeometry args={[0.42, 0.84 * lv, 0.22]} />
        {neon(c, 1.6)}
      </mesh>
      <Label3D p={[0, 0, 0.16]} text={label ?? `${Math.round(level * 100)}%`} color="#ffffff" w={0.45} h={0.2} size={120} />
    </group>
  );
};

/** Generic phone home screen (white UI over black), tinted by the emissive colour. */
const phoneUiTex = () =>
  canvasTex("phone-ui", (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#5a5a5a");
    gr.addColorStop(1, "#262626");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.font = "800 44px Arial";
    g.textAlign = "center";
    g.fillText("9:41", w / 2, 70);
    for (let k = 0; k < 16; k++) {
      g.fillStyle = `rgba(255,255,255,${0.55 + (k % 3) * 0.15})`;
      g.beginPath();
      g.roundRect(18 + (k % 4) * 58, 110 + Math.floor(k / 4) * 66, 42, 42, 11);
      g.fill();
    }
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.beginPath();
    g.roundRect(14, h - 70, w - 28, 56, 20);
    g.fill();
  }, 256, 512);

const Phone: React.FC<{ p: V3; r?: V3; s?: number; screen?: string; ei?: number }> = ({ p, r, s = 1, screen = "#1e3a8a", ei = 0.8 }) => (
  <group position={p} rotation={r} scale={s}>
    <RBox s={[0.3, 0.6, 0.04]} c="#334155" rad={0.045} m={0.8} ro={0.22} />
    <mesh position={[0, 0, 0.0215]}>
      <planeGeometry args={[0.27, 0.56]} />
      <meshStandardMaterial color="#05070c" roughness={0.08} metalness={0.3} map={ei > 0 ? phoneUiTex() : undefined} emissiveMap={ei > 0 ? phoneUiTex() : undefined} emissive={screen} emissiveIntensity={ei * 1.6} />
    </mesh>
    <mesh position={[0, 0.255, 0.023]}>
      <planeGeometry args={[0.07, 0.018]} />
      <meshBasicMaterial color="#000000" />
    </mesh>
  </group>
);

/** 1. Charging to 100% overnight on the nightstand. */
const Overnight: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {/* bed */}
    <group position={[-0.55, 0, 0]}>
      <RBox p={[0, 0.25, 0]} s={[1.0, 0.3, 1.5]} c="#7c3aed" rad={0.06} />
      <RBox p={[0, 0.45, 0.1]} s={[0.95, 0.14, 1.2]} c="#e0e7ff" rad={0.06} />
      <RBox p={[0, 0.58, -0.55]} s={[0.6, 0.12, 0.28]} c="#f8fafc" rad={0.06} />
      <RBox p={[0, 0.6, -0.75]} s={[1.0, 0.8, 0.08]} c="#4c1d95" rad={0.04} />
      <group position={[0, 0.56, 0.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <Person p={[0, 0, 0]} color="#60a5fa" seed={2} s={0.8} />
      </group>
    </group>
    {/* nightstand + phone */}
    <group position={[0.65, 0, -0.3]}>
      <RBox p={[0, 0.3, 0]} s={[0.5, 0.6, 0.45]} c="#92400e" rad={0.03} />
      <Phone p={[0, 0.63, 0]} r={[-Math.PI / 2, 0, 0.3]} s={0.7} screen="#22c55e" ei={0.5} />
      <mesh position={[0.15, 0.62, 0.1]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.008, 0.008, 0.4, 6]} />
        {mat("#f8fafc")}
      </mesh>
    </group>
    <Battery p={[0.65, 1.5 + Math.sin(f * 0.05) * 0.05, -0.3]} level={1} s={0.9} />
    {/* moon */}
    <group position={[-0.2, 2.2, -0.8]}>
      <mesh>
        <sphereGeometry args={[0.18, 24, 24]} />
        {neon("#fef9c3", 1.4)}
      </mesh>
      <Glow c="#fde68a" s={0.9} o={0.4} />
    </group>
    <Label3D p={[0.3, 1.0, 0.4]} text="Z z z" color={color} w={0.5} h={0.2} size={110} o={0.5 + Math.sin(f * 0.1) * 0.4} />
  </group>
);

/** 2. Heat: phone baking on a car dashboard in the sun. */
const Heat: React.FC<PropArgs> = ({ f }) => (
  <group>
    {/* dashboard */}
    <RBox p={[0, 0.45, -0.2]} s={[2.2, 0.5, 0.9]} c="#1f2937" rad={0.1} ro={0.6} />
    <mesh position={[0, 1.05, -0.6]} rotation={[-0.5, 0, 0]}>
      <planeGeometry args={[2.1, 0.9]} />
      <meshPhysicalMaterial color="#7dd3fc" transparent opacity={0.18} roughness={0.05} depthWrite={false} />
    </mesh>
    {/* steering wheel */}
    <mesh position={[-0.6, 0.9, 0.15]} rotation={[0.9, 0, 0]}>
      <torusGeometry args={[0.25, 0.04, 10, 32]} />
      {mat("#111827")}
    </mesh>
    <Phone p={[0.4, 0.72, -0.05]} r={[-1.2, 0, 0.2]} s={0.9} screen="#ef4444" ei={0.6 + Math.sin(f * 0.3) * 0.3} />
    {/* sun */}
    <group position={[1.0, 2.5, -1.2]}>
      <mesh>
        <sphereGeometry args={[0.3, 24, 24]} />
        {neon("#fbbf24", 3)}
      </mesh>
      <Glow c="#f59e0b" s={2.2} o={0.6} />
      <pointLight color="#fbbf24" intensity={4} distance={5} />
    </group>
    {/* heat waves */}
    {Array.from({ length: 5 }, (_, i) => {
      const t = (f * 0.015 + i / 5) % 1;
      return (
        <mesh key={i} position={[0.2 + i * 0.1, 0.85 + t * 0.9, -0.05]} rotation={[0, 0, Math.sin(t * 8 + i) * 0.4]}>
          <torusGeometry args={[0.08, 0.008, 4, 12, Math.PI]} />
          {neon("#f97316", 2.5 * (1 - t))}
        </mesh>
      );
    })}
    {/* thermometer */}
    <group position={[-0.1, 1.4, 0.1]}>
      <mesh>
        <cylinderGeometry args={[0.04, 0.04, 0.6, 12]} />
        <meshPhysicalMaterial color="#e2e8f0" transparent opacity={0.4} />
      </mesh>
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.5, 10]} />
        {neon("#ef4444", 2.5)}
      </mesh>
      <mesh position={[0, -0.33, 0]}>
        <sphereGeometry args={[0.07, 16, 16]} />
        {neon("#ef4444", 2.5)}
      </mesh>
      <Label3D p={[0.35, 0.15, 0]} text="45°C+" color="#fca5a5" w={0.5} h={0.18} size={110} />
    </group>
  </group>
);

/** 3. Gaming while charging: hot phone with a cable, flames rising. */
const Game: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    {/* sofa */}
    <RBox p={[0, 0.25, -0.3]} s={[1.6, 0.35, 0.7]} c="#be185d" rad={0.08} />
    <RBox p={[0, 0.6, -0.6]} s={[1.6, 0.6, 0.18]} c="#9d174d" rad={0.08} />
    <Person p={[0, 0.3, -0.25]} color="#22c55e" seed={4} sit f={f} />
    <Phone p={[0, 1.05, 0.05]} r={[0, 0, Math.PI / 2]} s={0.9} screen={color} ei={1.2} />
    {/* cable to wall */}
    <mesh position={[0.6, 0.6, 0.05]} rotation={[0, 0, 0.9]}>
      <cylinderGeometry args={[0.01, 0.01, 1.2, 6]} />
      {mat("#f8fafc")}
    </mesh>
    {/* flames */}
    {Array.from({ length: 6 }, (_, i) => {
      const t = (f * 0.03 + i / 6) % 1;
      return (
        <mesh key={i} position={[-0.2 + i * 0.08, 1.2 + t * 0.6, 0.05]} scale={1 - t}>
          <coneGeometry args={[0.06, 0.2, 6]} />
          {neon(i % 2 ? "#f97316" : "#facc15", 3)}
        </mesh>
      );
    })}
    <Glow p={[0, 1.15, 0.1]} c="#f97316" s={1.0} o={0.4 + Math.sin(f * 0.3) * 0.15} />
    <Battery p={[1.15, 1.2, 0]} level={0.55} s={0.6} label="🔥" />
  </group>
);

/** 4. Cheap, uncertified charger sparking next to a proper one. */
const Charger: React.FC<PropArgs> = ({ f }) => {
  const spark = f % 20 < 6;
  return (
    <group>
      <RBox p={[0, 0.5, -0.6]} s={[2.0, 1.0, 0.08]} c="#e2e8f0" rad={0.03} />
      {[-0.5, 0.5].map((x, k) => (
        <group key={x} position={[x, 0.55, -0.5]}>
          <RBox s={[0.28, 0.38, 0.1]} c="#f8fafc" rad={0.03} />
          {[-0.05, 0.05].map((dx) => <Box key={dx} p={[dx, 0.06, 0.05]} s={[0.02, 0.07, 0.02]} c="#111827" />)}
        </group>
      ))}
      {/* good charger */}
      <group position={[-0.5, 0.55, -0.35]}>
        <RBox s={[0.3, 0.3, 0.22]} c="#f8fafc" rad={0.06} />
        <mesh position={[0, 0, 0.12]}>
          <circleGeometry args={[0.04, 16]} />
          {neon("#4ade80", 2)}
        </mesh>
        <Label3D p={[0, 0.35, 0]} text="✓ Chính hãng" color="#86efac" w={0.7} h={0.16} size={90} />
      </group>
      {/* cheap charger */}
      <group position={[0.5, 0.55, -0.35]} rotation={[0, 0, Math.sin(f * 0.8) * 0.03]}>
        <RBox s={[0.26, 0.26, 0.18]} c="#57534e" rad={0.02} />
        <mesh position={[0.06, 0.08, 0.1]} rotation={[0, 0, 0.6]}>
          <boxGeometry args={[0.015, 0.12, 0.01]} />
          {neon("#111827", 0)}
        </mesh>
        <Label3D p={[0, 0.35, 0]} text="✗ Hàng trôi nổi" color="#fca5a5" w={0.75} h={0.16} size={90} />
        {spark &&
          Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[Math.cos(i * 0.8) * 0.2, Math.sin(i * 0.8) * 0.2, 0.15]}>
              <sphereGeometry args={[0.015, 6, 6]} />
              {neon("#fde047", 5)}
            </mesh>
          ))}
        {spark && <Glow p={[0, 0, 0.15]} c="#fde047" s={0.8} o={0.7} />}
      </group>
      {/* cables to phones */}
      <Phone p={[-0.5, 0.05, 0.4]} r={[-Math.PI / 2, 0, 0]} s={0.8} screen="#22c55e" ei={0.6} />
      <Phone p={[0.5, 0.05, 0.4]} r={[-Math.PI / 2, 0, 0]} s={0.8} screen="#ef4444" ei={spark ? 1.2 : 0.4} />
    </group>
  );
};

/** 5. Draining to 0%: a big empty battery blinking red. */
const Empty: React.FC<PropArgs> = ({ f }) => {
  const blink = Math.floor(f / 12) % 2 === 0;
  return (
    <group>
      <Battery p={[0, 1.0, 0]} level={blink ? 0.03 : 0.0} s={1.6} label="0%" />
      {blink && <Glow p={[0, 0.35, 0.3]} c="#ef4444" s={1.4} o={0.5} />}
      <Phone p={[0.9, 0.45, 0.3]} r={[0, -0.4, 0]} s={1.1} screen="#ef4444" ei={blink ? 0.25 : 0.05} />
      <Person p={[-0.95, 0, 0.35]} color="#f59e0b" seed={5} r={0.5} f={f} wave={blink ? 1 : 0} />
    </group>
  );
};

/** 6. Long-term storage: a phone in a drawer, kept around 50%. */
const Storage: React.FC<PropArgs> = ({ f, color }) => {
  const open = 0.25 + Math.sin(f * 0.04) * 0.1;
  return (
    <group>
      <RBox p={[0, 0.45, -0.2]} s={[1.3, 0.9, 0.8]} c="#a16207" rad={0.04} />
      {[0.25, 0.65].map((y, k) => (
        <group key={y} position={[0, y, k === 1 ? open : 0.0]}>
          <RBox p={[0, 0, -0.2]} s={[1.2, 0.34, 0.8]} c="#ca8a04" rad={0.03} />
          <Box p={[0, 0, 0.21]} s={[0.25, 0.04, 0.03]} c="#e5e7eb" m={0.9} />
          {k === 1 && <Phone p={[0, 0.18, -0.15]} r={[-Math.PI / 2, 0, 0.2]} s={0.9} screen="#1e3a8a" ei={0.2} />}
        </group>
      ))}
      <Battery p={[0, 1.65 + Math.sin(f * 0.05) * 0.05, 0]} level={0.5} s={0.85} />
      <mesh position={[0, 0.02, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.7, 0.75, 48]} />
        {neon(color, 1.3)}
      </mesh>
    </group>
  );
};

export const BATTERY_PROPS: Record<string, React.FC<PropArgs>> = {
  "bat-overnight": Overnight,
  "bat-heat": Heat,
  "bat-game": Game,
  "bat-charger": Charger,
  "bat-empty": Empty,
  "bat-storage": Storage,
};

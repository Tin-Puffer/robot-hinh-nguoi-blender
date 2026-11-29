/** Station props for "Xe điện hoạt động thế nào?" */
import React from "react";
import * as THREE from "three";
import { Box, Glow, Label3D, Person, RBox, Tube, mat, neon, roundedBoxGeo, type PropArgs, type V3 } from "./techKit";

// ---------------------------------------------------------------- car model --
/** Side profile of a modern EV crossover (x forward, y up), wheel arches cut in. */
const carBodyGeo = (() => {
  let g: THREE.ExtrudeGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.Shape();
    s.moveTo(-0.79, 0.15);
    s.lineTo(-0.705, 0.14);
    s.absarc(-0.5, 0.17, 0.205, Math.PI, 0, true);
    s.lineTo(-0.295, 0.13);
    s.lineTo(0.295, 0.13);
    s.absarc(0.5, 0.17, 0.205, Math.PI, 0, true);
    s.lineTo(0.705, 0.14);
    s.lineTo(0.79, 0.16);
    s.quadraticCurveTo(0.83, 0.3, 0.8, 0.38);
    s.quadraticCurveTo(0.76, 0.45, 0.62, 0.47);
    s.lineTo(0.42, 0.505);
    s.quadraticCurveTo(0.26, 0.66, 0.1, 0.735);
    s.quadraticCurveTo(-0.15, 0.765, -0.4, 0.745);
    s.quadraticCurveTo(-0.62, 0.7, -0.74, 0.52);
    s.quadraticCurveTo(-0.8, 0.42, -0.81, 0.3);
    s.closePath();
    g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 5, curveSegments: 24 });
    g.translate(0, 0, -0.3);
    g.computeVertexNormals();
    return g;
  };
})();

/** Glass greenhouse sitting just proud of the body sides. */
const carGlassGeo = (() => {
  let g: THREE.ExtrudeGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.Shape();
    s.moveTo(0.405, 0.515);
    s.quadraticCurveTo(0.25, 0.655, 0.1, 0.718);
    s.quadraticCurveTo(-0.15, 0.745, -0.39, 0.727);
    s.quadraticCurveTo(-0.6, 0.685, -0.71, 0.53);
    s.closePath();
    g = new THREE.ExtrudeGeometry(s, { depth: 0.66, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 16 });
    g.translate(0, 0, -0.33);
    g.computeVertexNormals();
    return g;
  };
})();

/** Tyre + five-spoke rim + brake disc; `spin` in radians. */
export const Wheel: React.FC<{ p: V3; side: number; spin: number }> = ({ p, side, spin }) => (
  <group position={p} rotation={[Math.PI / 2, 0, 0]}>
    <group rotation={[0, spin, 0]}>
      <mesh>
        <cylinderGeometry args={[0.17, 0.17, 0.13, 32]} />
        {mat("#0b0d12", { roughness: 0.9 })}
      </mesh>
      <mesh position={[0, side * 0.066, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.15, 0.022, 10, 32]} />
        {mat("#0b0d12", { roughness: 0.85 })}
      </mesh>
      <mesh position={[0, side * 0.06, 0]}>
        <cylinderGeometry args={[0.118, 0.118, 0.012, 32]} />
        {mat("#1f2937", { metalness: 0.8, roughness: 0.35 })}
      </mesh>
      {Array.from({ length: 5 }, (_, k) => (
        <mesh key={k} position={[0, side * 0.068, 0]} rotation={[0, (k / 5) * Math.PI * 2, 0]}>
          <boxGeometry args={[0.03, 0.012, 0.22]} />
          {mat("#d4d8de", { metalness: 1, roughness: 0.18 })}
        </mesh>
      ))}
      <mesh position={[0, side * 0.072, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.014, 16]} />
        {mat("#e5e7eb", { metalness: 1, roughness: 0.15 })}
      </mesh>
      <mesh position={[0, side * 0.071, 0]}>
        <torusGeometry args={[0.115, 0.007, 6, 32]} />
        {mat("#d4d8de", { metalness: 1, roughness: 0.18 })}
      </mesh>
    </group>
    {/* caliper (does not spin) */}
    <mesh position={[0.07, side * 0.045, 0.05]}>
      <boxGeometry args={[0.05, 0.03, 0.06]} />
      {mat("#dc2626", { roughness: 0.4 })}
    </mesh>
  </group>
);

/**
 * EV crossover: extruded side profile with wheel arches, glass greenhouse,
 * B-pillar, door seams, mirrors, LED light bars, five-spoke wheels.
 * Same footprint as before (≈1.6 long, 0.72 wide, wheels at x ±0.5).
 * `cut` makes the shell see-through, `noWheels` drops the wheels (exploded hero).
 */
export const Car: React.FC<{ p?: V3; r?: number; s?: number; c?: string; f?: number; cut?: boolean; noWheels?: boolean; children?: React.ReactNode }> = ({ p, r = 0, s = 1, c = "#2563eb", f = 0, cut = false, noWheels = false, children }) => (
  <group position={p} rotation={[0, r, 0]} scale={s}>
    <mesh geometry={carBodyGeo()} castShadow={!cut}>
      {cut ? (
        <meshPhysicalMaterial color={c} transparent opacity={0.2} roughness={0.1} depthWrite={false} />
      ) : (
        <meshPhysicalMaterial color={c} metalness={0.55} roughness={0.28} clearcoat={1} clearcoatRoughness={0.06} />
      )}
    </mesh>
    <mesh geometry={carGlassGeo()}>
      {cut ? (
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.12} roughness={0.05} depthWrite={false} />
      ) : (
        <meshPhysicalMaterial color="#0b1220" metalness={0.4} roughness={0.04} clearcoat={1} />
      )}
    </mesh>
    {!cut && (
      <>
        {/* B-pillar + door seams + handles */}
        <mesh position={[-0.1, 0.62, 0]}>
          <boxGeometry args={[0.05, 0.22, 0.735]} />
          <meshPhysicalMaterial color={c} metalness={0.55} roughness={0.28} clearcoat={1} />
        </mesh>
        {[-0.1, 0.36].map((x) => (
          <mesh key={x} position={[x, 0.33, 0]}>
            <boxGeometry args={[0.006, 0.32, 0.725]} />
            {mat("#0b0d12", { roughness: 0.6 })}
          </mesh>
        ))}
        {[0.2, -0.3].map((x) => (
          <mesh key={x} position={[x, 0.45, 0]}>
            <boxGeometry args={[0.09, 0.014, 0.728]} />
            {mat("#cbd5e1", { metalness: 1, roughness: 0.2 })}
          </mesh>
        ))}
        {/* lower trim + mirrors */}
        <mesh position={[0, 0.17, 0]}>
          <boxGeometry args={[0.58, 0.05, 0.726]} />
          {mat("#111318", { roughness: 0.7 })}
        </mesh>
        {[-1, 1].map((z) => (
          <mesh key={z} position={[0.36, 0.52, z * 0.39]} geometry={roundedBoxGeo(0.08, 0.05, 0.07, 0.02)}>
            <meshPhysicalMaterial color={c} metalness={0.55} roughness={0.28} clearcoat={1} />
          </mesh>
        ))}
        {/* panoramic roof line */}
        <mesh position={[-0.15, 0.752, 0]} rotation={[0, 0, 0.02]}>
          <boxGeometry args={[0.5, 0.012, 0.5]} />
          <meshPhysicalMaterial color="#0b1220" roughness={0.04} clearcoat={1} />
        </mesh>
      </>
    )}
    {/* LED light bars */}
    <mesh position={[0.815, 0.36, 0]}>
      <boxGeometry args={[0.02, 0.022, 0.62]} />
      {neon("#e0f2fe", 2.6)}
    </mesh>
    {[-1, 1].map((z) => (
      <mesh key={z} position={[0.8, 0.36, z * 0.3]}>
        <boxGeometry args={[0.04, 0.05, 0.08]} />
        {neon("#f8fafc", 3)}
      </mesh>
    ))}
    <mesh position={[-0.815, 0.4, 0]}>
      <boxGeometry args={[0.02, 0.03, 0.66]} />
      {neon("#ef4444", 2.4)}
    </mesh>
    {!noWheels &&
      [[-0.5, 1], [0.5, 1], [-0.5, -1], [0.5, -1]].map(([x, z], k) => <Wheel key={k} p={[x, 0.17, z * 0.31]} side={z} spin={-f * 0.15} />)}
    {children}
  </group>
);

/** 1. Battery pack: thousands of small cells in the floor. */
const Pack: React.FC<PropArgs> = ({ f, color }) => {
  const lift = (Math.sin(f * 0.03) + 1) / 2;
  return (
    <group>
      <Car p={[0, 0.55 + lift * 0.3, 0]} s={1.05} f={0} c="#2563eb" />
      <group position={[0, 0.25, 0]}>
        <RBox s={[1.7, 0.12, 0.85]} c="#334155" m={0.8} ro={0.3} rad={0.02} />
        {Array.from({ length: 12 }, (_, i) =>
          Array.from({ length: 6 }, (_, j) => {
            const lit = (i + j + Math.floor(f / 4)) % 9 === 0;
            return (
              <mesh key={`${i}${j}`} position={[-0.75 + i * 0.136, 0.1, -0.33 + j * 0.132]}>
                <cylinderGeometry args={[0.05, 0.05, 0.12, 10]} />
                {lit ? neon(color, 2.2) : mat("#16a34a", { metalness: 0.6, roughness: 0.3 })}
              </mesh>
            );
          }),
        )}
      </group>
      <Label3D p={[0, 1.95, 0]} text="hàng nghìn viên pin nhỏ" color={color} w={1.6} h={0.2} size={90} />
    </group>
  );
};

/** 2. Inverter: DC (straight line) becomes AC (sine wave). */
const Inverter: React.FC<PropArgs> = ({ f, color }) => {
  const pts: V3[] = Array.from({ length: 30 }, (_, k) => [0.25 + k * 0.04, 1.2 + Math.sin(k * 0.6 - f * 0.2) * 0.2, 0.1]);
  return (
    <group>
      <RBox p={[-0.95, 0.6, 0]} s={[0.55, 0.9, 0.45]} c="#16a34a" rad={0.04} m={0.4} />
      <Label3D p={[-0.95, 0.6, 0.24]} text={"PIN\nDC"} color="#ffffff" w={0.45} h={0.35} size={110} />
      <Tube pts={[[-0.68, 1.2, 0.1], [-0.45, 1.2, 0.1], [-0.25, 1.2, 0.1]]} c="#facc15" r={0.02} ei={2.5} seg={4} />
      <RBox p={[0, 1.2, 0]} s={[0.45, 0.45, 0.4]} c="#1e293b" rad={0.05} m={0.7} />
      <mesh position={[0, 1.2, 0.205]}>
        <planeGeometry args={[0.3, 0.06]} />
        {neon(color, 2.5)}
      </mesh>
      <Label3D p={[0, 1.55, 0]} text="BIẾN TẦN" color={color} w={0.7} h={0.16} size={100} />
      <Tube pts={pts} c={color} r={0.018} ei={2.5} seg={60} />
      <Label3D p={[0.85, 0.75, 0.1]} text="AC" color={color} w={0.4} h={0.2} size={120} />
      <Label3D p={[-0.45, 0.95, 0.1]} text="DC" color="#facc15" w={0.4} h={0.2} size={120} />
    </group>
  );
};

/** 3. Electric motor: stator coils light up in turn, the rotor spins. */
const Motor: React.FC<PropArgs> = ({ f, color }) => (
  <group position={[0, 1.15, 0]} rotation={[0.25, -0.3, 0]}>
    {/* stator coils */}
    {Array.from({ length: 9 }, (_, k) => {
      const a = (k / 9) * Math.PI * 2;
      const on = Math.floor(f / 4) % 3 === k % 3;
      return (
        <group key={k} position={[Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0]} rotation={[0, 0, a]}>
          <RBox s={[0.18, 0.2, 0.4]} c="#b45309" m={0.9} ro={0.3} rad={0.03} />
          {on && <Glow c={color} s={0.5} o={0.7} />}
          <mesh>
            <torusGeometry args={[0.12, 0.012, 4, 16]} />
            {neon(on ? color : "#78350f", on ? 3 : 0.2)}
          </mesh>
        </group>
      );
    })}
    <mesh>
      <torusGeometry args={[0.75, 0.06, 8, 48]} />
      <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.3} />
    </mesh>
    {/* rotor */}
    <group rotation={[0, 0, -f * 0.12]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 0.38, 6]} />
        <meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0.2} />
      </mesh>
      {Array.from({ length: 6 }, (_, k) => {
        const a = (k / 6) * Math.PI * 2;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0]} rotation={[0, 0, a]}>
            <boxGeometry args={[0.06, 0.16, 0.39]} />
            {mat(k % 2 ? "#ef4444" : "#3b82f6", { metalness: 0.5 })}
          </mesh>
        );
      })}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 1.3, 12]} />
        <meshStandardMaterial color="#e5e7eb" metalness={1} roughness={0.15} />
      </mesh>
    </group>
  </group>
);

/** 4. Regenerative braking: energy flows back from wheels to battery. */
const Regen: React.FC<PropArgs> = ({ f, color }) => {
  const braking = Math.sin(f * 0.04) > 0;
  return (
    <group>
      <Car p={[0, 0.3, 0]} s={1.3} f={braking ? f * 0.3 : f} cut c="#0ea5e9">
        <RBox p={[0, 0.12, 0]} s={[1.1, 0.06, 0.55]} c="#16a34a" e="#16a34a" ei={braking ? 0.9 : 0.2} rad={0.02} />
        {[-0.5, 0.5].map((x) => (
          <Tube key={x} pts={[[x, 0.17, 0.3], [x * 0.6, 0.2, 0.2], [x * 0.2, 0.15, 0.1]]} c={braking ? "#4ade80" : "#facc15"} r={0.012} ei={2.5} seg={8} />
        ))}
        {Array.from({ length: 4 }, (_, i) => {
          const t = (f * 0.03 + i / 4) % 1;
          const u = braking ? t : 1 - t;
          const x = (i % 2 ? 0.5 : -0.5) * (1 - u * 0.8);
          return (
            <mesh key={i} position={[x, 0.18, 0.3 - u * 0.2]}>
              <sphereGeometry args={[0.025, 8, 8]} />
              {neon(braking ? "#4ade80" : "#facc15", 4)}
            </mesh>
          );
        })}
      </Car>
      <Label3D p={[0, 1.55, 0]} text={braking ? "⬅ PHANH: sạc ngược về pin" : "➡ CHẠY: pin cấp điện"} color={braking ? "#86efac" : "#fde68a"} w={1.8} h={0.2} size={90} />
    </group>
  );
};

/** 5. Charging: AC home charger vs DC fast charger. */
const Charge: React.FC<PropArgs> = ({ f, color }) => {
  const lvl = ((f * 0.004) % 0.8) + 0.2;
  return (
    <group>
      <Car p={[-0.35, 0, 0.2]} s={1.15} r={0.3} c="#f8fafc" />
      {/* fast charger */}
      <group position={[0.95, 0, -0.35]}>
        <RBox p={[0, 0.65, 0]} s={[0.42, 1.3, 0.3]} c="#0f172a" rad={0.05} m={0.6} />
        <mesh position={[0, 0.95, 0.155]}>
          <planeGeometry args={[0.3, 0.35]} />
          {neon(color, 1.6)}
        </mesh>
        <Label3D p={[0, 0.95, 0.16]} text={`${Math.round(lvl * 100)}%`} color="#0b1020" w={0.28} h={0.15} size={120} />
        <Label3D p={[0, 1.45, 0]} text="⚡ DC" color={color} w={0.5} h={0.18} size={110} />
      </group>
      <Tube pts={[[0.8, 0.55, -0.2], [0.55, 0.25, 0.1], [0.25, 0.4, 0.35]]} c={color} r={0.02} ei={2} seg={12} />
      {Array.from({ length: 3 }, (_, i) => {
        const t = (f * 0.04 + i / 3) % 1;
        return (
          <mesh key={i} position={[0.8 - t * 0.55, 0.55 - Math.sin(t * Math.PI) * 0.25, -0.2 + t * 0.55]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            {neon("#ffffff", 4)}
          </mesh>
        );
      })}
      <Person p={[-1.2, 0, 0.7]} color="#22c55e" seed={6} r={0.5} f={f} />
    </group>
  );
};

/** 6. Efficiency: energy bars, EV vs petrol car. */
const Efficiency: React.FC<PropArgs> = ({ f, color }) => {
  const g = Math.min(1, (f % 150) / 60);
  return (
    <group>
      {[[-0.55, 0.77, color, "XE ĐIỆN"], [0.55, 0.3, "#f97316", "XE XĂNG"]].map(([x, v, c, name], k) => {
        const h = 1.5 * (v as number) * g;
        return (
          <group key={k} position={[x as number, 0, 0]}>
            <mesh position={[0, 0.75, 0]}>
              <boxGeometry args={[0.5, 1.5, 0.5]} />
              <meshPhysicalMaterial color="#e2e8f0" transparent opacity={0.12} roughness={0.05} depthWrite={false} />
            </mesh>
            <mesh position={[0, h / 2 + 0.01, 0]}>
              <boxGeometry args={[0.44, h, 0.44]} />
              {neon(c as string, 1.4)}
            </mesh>
            <Label3D p={[0, 1.75, 0]} text={k ? "12–30%" : ">77%"} color={c as string} w={0.8} h={0.25} size={120} />
            <Label3D p={[0, -0.0, 0.3]} r={[-Math.PI / 2, 0, 0]} text={name as string} color="#ffffff" w={0.6} h={0.15} size={100} />
          </group>
        );
      })}
      {/* wasted heat from petrol */}
      {Array.from({ length: 5 }, (_, i) => {
        const t = (f * 0.02 + i / 5) % 1;
        return (
          <mesh key={i} position={[0.55 + Math.sin(i * 2) * 0.2, 0.5 + t * 1.3, 0.3]} rotation={[0, 0, t * 4]}>
            <torusGeometry args={[0.05, 0.008, 4, 10, Math.PI]} />
            {neon("#ef4444", 2 * (1 - t))}
          </mesh>
        );
      })}
    </group>
  );
};

export const EV_PROPS: Record<string, React.FC<PropArgs>> = {
  "ev-pack": Pack,
  "ev-inverter": Inverter,
  "ev-motor": Motor,
  "ev-regen": Regen,
  "ev-charge": Charge,
  "ev-eff": Efficiency,
};

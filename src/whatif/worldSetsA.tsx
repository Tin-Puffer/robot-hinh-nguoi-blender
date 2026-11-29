/**
 * World layouts A: conveyor (fab line), tower (stacked stages), exploded (hero object
 * with its parts orbiting on pedestals).
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Box, Glow, Label3D, RBox, Tube, canvasTex, mat, neon, roundedBoxGeo, type V3 } from "./techKit";
import { Cable, MirrorFloor, graphTex, metal } from "./techLabDetail";
import { Model } from "./techAssets";
import { Car, Wheel } from "./techPropsEV";
import type { Layout, SetProps } from "./worldTypes";

// ------------------------------------------------------------- shared bits ----
export const Rig: React.FC<{ key3?: V3; keyC?: string; keyI?: number; rimC?: string; fillC?: string; amb?: number; hemi?: [string, string, number]; fog?: [string, number, number]; shadowExt?: number; target?: V3 }> = ({ key3 = [-6, 11, 8], keyC = "#ffe8d0", keyI = 1.6, rimC = "#5eead4", fillC = "#f472b6", amb = 0.18, hemi = ["#bfdbfe", "#1a1022", 0.35], fog = ["#05070d", 18, 60], shadowExt = 14, target = [0, 0, 0] }) => {
  const light = useMemo(() => new THREE.DirectionalLight(keyC, keyI), [keyC, keyI]);
  light.position.set(target[0] + key3[0], target[1] + key3[1], target[2] + key3[2]);
  light.target.position.set(...target);
  light.target.updateMatrixWorld();
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  const sc = light.shadow.camera as THREE.OrthographicCamera;
  sc.left = -shadowExt; sc.right = shadowExt; sc.top = shadowExt; sc.bottom = -shadowExt; sc.near = 1; sc.far = 80;
  sc.updateProjectionMatrix();
  light.shadow.bias = -0.0004;
  light.shadow.radius = 4;
  return (
    <>
      <fog attach="fog" args={fog} />
      <ambientLight intensity={amb} />
      <hemisphereLight args={hemi} />
      <primitive object={light} />
      <primitive object={light.target} />
      <directionalLight position={[target[0] + 4, target[1] + 5, target[2] - 10]} intensity={1.1} color={rimC} />
      <directionalLight position={[target[0] + 7, target[1] + 1.5, target[2] + 5]} intensity={0.4} color={fillC} />
    </>
  );
};

export const tileTex = (key: string, base: string, line: string, rep: number, perf = false) => {
  const t = canvasTex(`tile-${key}`, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = line;
    g.lineWidth = 4;
    g.strokeRect(0, 0, w, h);
    if (perf) {
      g.fillStyle = line;
      for (let y = 24; y < h; y += 28) for (let x = 24; x < w; x += 28) {
        g.beginPath();
        g.arc(x, y, 4, 0, Math.PI * 2);
        g.fill();
      }
    }
  }, 256, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep);
  return t;
};

/** Stack light (red/amber/green tower lamp) used on industrial machines. */
const StackLight: React.FC<{ p: V3; f: number; seed: number }> = ({ p, f, seed }) => (
  <group position={p}>
    <mesh position={[0, -0.25, 0]}>
      <cylinderGeometry args={[0.025, 0.025, 0.5, 8]} />
      {mat("#94a3b8", { metalness: 0.9 })}
    </mesh>
    {["#ef4444", "#f59e0b", "#22c55e"].map((c, k) => {
      const on = k === 2 ? 1 : Math.floor(f / 40 + seed) % 3 === k ? 1 : 0;
      return (
        <mesh key={k} position={[0, k * 0.11, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.1, 16]} />
          {neon(c, on ? 2.6 : 0.15)}
        </mesh>
      );
    })}
  </group>
);

// ============================================================== CONVEYOR ======
const BAY = 6.2;
const ConveyorSet: React.FC<SetProps> = ({ a, cfg, n, f, active, accent }) => {
  const L = (n - 1) * BAY;
  const floor = useMemo(() => tileTex("fab2", "#9aa4b2", "#6b7587", 60, true), []);
  const ceil = useMemo(() => tileTex("ffu", "#ffffff", "#8b95a5", 30), []);
  const yellow = cfg.yellowAt ?? -1;
  return (
    <group>
      <Rig key3={[-4, 10, 9]} keyI={1.1} hemi={["#e2e8f0", "#1e293b", 0.5]} amb={0.16} fog={["#7d8798", 24, 85]} rimC="#93c5fd" fillC={accent} target={[L / 2, 0, 0]} shadowExt={L / 2 + 10} />
      {/* raised perforated cleanroom floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[L / 2, 0, 0]}>
        <planeGeometry args={[L + 60, 60]} />
        <meshStandardMaterial map={floor} color="#ffffff" metalness={0.4} roughness={0.55} />
      </mesh>
      {/* ceiling of fan-filter units */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[L / 2, 7.2, 0]}>
        <planeGeometry args={[L + 60, 60]} />
        <meshStandardMaterial map={ceil} emissiveMap={ceil} emissive="#fff7e6" emissiveIntensity={0.32} color="#ffffff" />
      </mesh>
      {/* back wall with window strip into the next bay */}
      <mesh position={[L / 2, 3.6, -5.4]}>
        <boxGeometry args={[L + 60, 7.2, 0.2]} />
        {mat("#e8edf3", { roughness: 0.6 })}
      </mesh>
      {/* window band into the yellow-lit lithography bay next door */}
      <mesh position={[L / 2, 4.6, -5.28]}>
        <boxGeometry args={[L + 60, 1.1, 0.02]} />
        <meshStandardMaterial color="#3a2a05" emissive="#f59e0b" emissiveIntensity={0.55} metalness={0.6} roughness={0.1} toneMapped={false} />
      </mesh>
      {[4.03, 5.17].map((y) => (
        <mesh key={y} position={[L / 2, y, -5.25]}>
          <boxGeometry args={[L + 60, 0.08, 0.08]} />
          {metal("#9aa4b2", { m: 0.8 })}
        </mesh>
      ))}
      {/* wall panels + pipes along the back wall */}
      {[0.9, 1.15, 1.4].map((y, k) => (
        <mesh key={y} position={[L / 2, y, -5.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, L + 60, 12]} />
          {metal(["#94a3b8", "#60a5fa", "#fbbf24"][k], { m: 0.8, r: 0.3 })}
        </mesh>
      ))}
      {Array.from({ length: n + 4 }, (_, k) => (
        <mesh key={`col${k}`} position={[(k - 2) * BAY - BAY / 2, 3.6, -5.2]}>
          <boxGeometry args={[0.35, 7.2, 0.35]} />
          {mat("#cbd5e1", { metalness: 0.4 })}
        </mesh>
      ))}
      {/* machine bays */}
      {Array.from({ length: n }, (_, i) => {
        const x = i * BAY;
        const lit = i === yellow;
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, 1.9, -3.5]} geometry={roundedBoxGeo(4.8, 3.8, 1.2, 0.08)}>
              {metal("#c9d0da", { m: 0.45, r: 0.4 })}
            </mesh>
            {/* machine face: dark lower panel with vents, accent stripe, viewing window */}
            <mesh position={[0, 0.55, -2.88]} geometry={roundedBoxGeo(4.4, 0.9, 0.04, 0.03)}>
              {metal("#2b313c", { m: 0.6, r: 0.35 })}
            </mesh>
            {Array.from({ length: 14 }, (_, k) => (
              <mesh key={k} position={[-1.95 + k * 0.3, 0.55, -2.855]}>
                <boxGeometry args={[0.18, 0.5, 0.01]} />
                {mat("#14181f", { roughness: 0.8 })}
              </mesh>
            ))}
            <mesh position={[0, 1.06, -2.87]}>
              <boxGeometry args={[4.4, 0.05, 0.02]} />
              {neon(cfg.stations[i]?.color ?? accent, 1.3)}
            </mesh>
            <mesh position={[0.9, 2.05, -2.88]} geometry={roundedBoxGeo(1.6, 0.8, 0.03, 0.06)}>
              <meshPhysicalMaterial color="#0b1220" emissive={cfg.stations[i]?.color ?? accent} emissiveIntensity={0.18} roughness={0.05} metalness={0.3} clearcoat={1} />
            </mesh>
            <mesh position={[0, 3.95, -3.05]} geometry={roundedBoxGeo(4.9, 0.3, 2.2, 0.05)}>
              {metal("#cfd6df", { m: 0.4, r: 0.4 })}
            </mesh>
            <mesh position={[0, 3.78, -2.0]}>
              <boxGeometry args={[4.4, 0.04, 0.12]} />
              {neon(lit ? "#fbbf24" : "#ffffff", lit ? 2.4 : 1.6)}
            </mesh>
            {[-1, 1].map((sx) => (
              <group key={sx}>
                <mesh position={[sx * 2.75, 1.25, -2.5]} geometry={roundedBoxGeo(0.7, 2.5, 1.4, 0.05)}>
                  {metal("#dde3ea", { m: 0.35, r: 0.45 })}
                </mesh>
                <mesh position={[sx * 2.75, 1.9, -1.79]}>
                  <planeGeometry args={[0.5, 0.36]} />
                  <meshBasicMaterial map={graphTex(i * 2 + sx + 4, Math.floor(f / 6) % 40, accent)} toneMapped={false} />
                </mesh>
                <StackLight p={[sx * 2.75, 2.9, -2.2]} f={f} seed={i * 2 + sx} />
              </group>
            ))}
            <mesh position={[-1.2, 2.6, -2.89]}>
              <planeGeometry args={[1.4, 0.8]} />
              <meshBasicMaterial map={graphTex(i + 11, Math.floor(f / 5) % 40, "#38bdf8")} toneMapped={false} />
            </mesh>
            <Label3D p={[1.1, 3.45, -2.89]} text={`BAY ${String(i + 1).padStart(2, "0")}`} color="#334155" w={1.2} h={0.25} size={100} />
            {lit && <pointLight position={[0, 3.4, 0.5]} color="#fbbf24" intensity={8} distance={8} decay={1.5} />}
            <Model a={a} id={i % 2 ? "tool_cart" : "metal_tool_chest"} p={[i % 2 ? 3.1 : -3.1, 0, 1.4]} r={[0, i % 2 ? -1.6 : 1.4, 0]} />
          </group>
        );
      })}
      {/* conveyor behind the stations (keeps the camera's view clear) */}
      <group position={[0, 0, -2.15]}>
        <mesh position={[L / 2, 0.82, 0]}>
          <boxGeometry args={[L + 10, 0.06, 0.9]} />
          {mat("#1f2937", { roughness: 0.7 })}
        </mesh>
        {[-0.5, 0.5].map((z) => (
          <mesh key={z} position={[L / 2, 0.86, z]}>
            <boxGeometry args={[L + 10, 0.12, 0.05]} />
            {metal("#94a3b8", { m: 0.9, r: 0.25 })}
          </mesh>
        ))}
        {Array.from({ length: Math.ceil((L + 10) / 1.6) }, (_, k) => (
          <group key={k} position={[-5 + k * 1.6, 0, 0]}>
            <mesh position={[0, 0.4, -0.42]}>
              <boxGeometry args={[0.08, 0.8, 0.08]} />
              {mat("#64748b", { metalness: 0.8 })}
            </mesh>
            <mesh position={[0, 0.4, 0.42]}>
              <boxGeometry args={[0.08, 0.8, 0.08]} />
              {mat("#64748b", { metalness: 0.8 })}
            </mesh>
          </group>
        ))}
        {Array.from({ length: 7 }, (_, k) => {
          const x = -5 + (((f * 0.03 + k * ((L + 10) / 7)) % (L + 10)));
          return (
            <group key={k} position={[x, 1.08, 0]}>
              <mesh geometry={roundedBoxGeo(0.62, 0.42, 0.5, 0.06)}>
                <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.55} roughness={0.15} clearcoat={1} />
              </mesh>
              {[0, 1, 2].map((w) => (
                <mesh key={w} position={[0, -0.12 + w * 0.1, 0]}>
                  <cylinderGeometry args={[0.22, 0.22, 0.01, 32]} />
                  <meshStandardMaterial color="#a5b4fc" metalness={0.9} roughness={0.15} />
                </mesh>
              ))}
              <mesh position={[0, 0.24, 0]}>
                <boxGeometry args={[0.3, 0.05, 0.2]} />
                {mat("#334155")}
              </mesh>
            </group>
          );
        })}
      </group>
      {/* overhead automated transport rail with moving pods */}
      <mesh position={[L / 2, 6.1, 0.6]}>
        <boxGeometry args={[L + 40, 0.14, 0.3]} />
        {metal("#94a3b8", { m: 0.85 })}
      </mesh>
      {Array.from({ length: 4 }, (_, k) => {
        const x = -10 + ((f * 0.05 + k * ((L + 20) / 4)) % (L + 20));
        return (
          <group key={k} position={[x, 5.65, 0.6]}>
            <mesh geometry={roundedBoxGeo(0.7, 0.5, 0.6, 0.06)}>
              {mat("#f8fafc", { roughness: 0.35 })}
            </mesh>
            <mesh position={[0, -0.27, 0.31]}>
              <boxGeometry args={[0.4, 0.03, 0.01]} />
              {neon(accent, 2)}
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

export const conveyor: Layout = {
  place: (i) => ({ p: [i * BAY, 0, 0], yaw: 0, s: 1 }),
  overview: (n, view) => {
    const L = (n - 1) * BAY;
    return view === "b" ? { pos: [L + 5, 5.2, 9], look: [L / 2, 0.8, -0.5] } : { pos: [-5.5, 5.8, 9.5], look: [L / 2 - 2, 0.6, -1] };
  },
  Set: ConveyorSet,
  maxY: 5.3,
  views: {
    a: { pos: [3.3, 3.2, 6.4], look: [0, 1.05, 0] },
    b: { pos: [-3.3, 3.0, 6.2], look: [0, 1.05, 0] },
    c: { pos: [1.2, 2.1, 3.6], look: [0, 1.15, 0] },
    d: { pos: [0.3, 5.0, 3.0], look: [0, 0.7, 0] },
    e: { pos: [2.6, 0.8, 5.8], look: [0, 1.4, 0] },
  },
  models: ["tool_cart", "metal_tool_chest"],
  env: 0.4,
};

// ================================================================= TOWER ======
const FLOOR = 4.6;
const towerYaw = (i: number) => -0.35 + i * 0.62;

const TowerSet: React.FC<SetProps> = ({ cfg, n, f, active, accent }) => {
  const gold = cfg.style !== "vault";
  const H = (n - 1) * FLOOR;
  const plateMat = gold ? <meshStandardMaterial color="#c99a42" metalness={0.95} roughness={0.42} envMapIntensity={0.6} /> : metal("#3a4458", { m: 0.85, r: 0.3 });
  const rodMat = gold ? <meshStandardMaterial color="#e6be6a" metalness={1} roughness={0.18} /> : metal("#64748b", { m: 0.9 });
  const labels = cfg.labels ?? [];
  return (
    <group>
      <Rig key3={[-7, 12, 9]} keyI={gold ? 1.5 : 1.9} amb={gold ? 0.18 : 0.4} hemi={["#bfdbfe", "#1a1022", gold ? 0.35 : 0.8]} fog={["#04060c", 22, 70]} rimC={gold ? "#93c5fd" : "#5eead4"} fillC={accent} target={[0, H / 2, 0]} shadowExt={H / 2 + 8} />
      {/* ground: dark lab floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]}>
        <circleGeometry args={[30, 64]} />
        <meshStandardMaterial map={tileTex("tw", "#0d1220", "#1e293b", 30)} metalness={0.5} roughness={0.4} />
      </mesh>
      {Array.from({ length: n }, (_, i) => {
        const y = i * FLOOR;
        const on = i === active;
        return (
          <group key={i} position={[0, y, 0]}>
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[2.7, 2.75, 0.14, 64]} />
              {plateMat}
            </mesh>
            {/* matte underside so the plate above never mirrors the lights into a white band */}
            <mesh position={[0, -0.075, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[2.74, 64]} />
              <meshStandardMaterial color={gold ? "#3a2c12" : "#151a24"} roughness={0.85} metalness={0.3} envMapIntensity={0.2} />
            </mesh>
            {Array.from({ length: 12 }, (_, k) => {
              const a = (k / 12) * Math.PI * 2;
              return (
                <mesh key={`rib${k}`} position={[Math.cos(a) * 1.4, -0.1, Math.sin(a) * 1.4]} rotation={[0, -a, 0]}>
                  <boxGeometry args={[2.5, 0.06, 0.06]} />
                  {mat(gold ? "#6b5326" : "#2b3447", { metalness: 0.7, roughness: 0.5 })}
                </mesh>
              );
            })}
            {/* bolt circle */}
            {Array.from({ length: 24 }, (_, k) => {
              const a = (k / 24) * Math.PI * 2;
              return (
                <mesh key={k} position={[Math.cos(a) * 2.55, 0.08, Math.sin(a) * 2.55]}>
                  <cylinderGeometry args={[0.035, 0.035, 0.04, 6]} />
                  {mat(gold ? "#8a6a2c" : "#cbd5e1", { metalness: 0.95, roughness: 0.2 })}
                </mesh>
              );
            })}
            <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[2.62, 2.66, 96]} />
              <meshBasicMaterial color={on ? cfg.stations[i]?.color ?? accent : gold ? "#fde68a" : accent} toneMapped={false} transparent opacity={on ? 1 : 0.4} />
            </mesh>
            {/* stage label on the rim */}
            {labels[i] && <Label3D p={[0, -0.25, 2.78]} text={labels[i]} color={gold ? "#fde68a" : "#e2e8f0"} w={1.6} h={0.3} size={110} />}
            {/* rods + coax to the stage above */}
            {i < n - 1 &&
              Array.from({ length: 6 }, (_, k) => {
                const a = (k / 6) * Math.PI * 2 + 0.3;
                // skip rods standing between this floor's camera and its station
                const cy = towerYaw(i), cy2 = towerYaw(i + 1);
                if (Math.cos(a) * Math.sin(cy) + Math.sin(a) * Math.cos(cy) > 0.45 || Math.cos(a) * Math.sin(cy2) + Math.sin(a) * Math.cos(cy2) > 0.45) return null;
                return (
                  <mesh key={k} position={[Math.cos(a) * 2.35, FLOOR / 2, Math.sin(a) * 2.35]}>
                    <cylinderGeometry args={[0.05, 0.05, FLOOR, 12]} />
                    {rodMat}
                  </mesh>
                );
              })}
            {i < n - 1 && gold && (
              <Tube pts={Array.from({ length: 14 }, (_, k) => { const tt = k / 13; const a = tt * Math.PI * 3 + i; return [Math.cos(a) * 2.0, tt * FLOOR, Math.sin(a) * 2.0] as V3; })} c="#c0843a" r={0.02} ei={0.15} seg={64} />
            )}
            {!gold && (
              <group>
                <pointLight position={[0, 2.3, 0.8]} color="#a5f3fc" intensity={3} distance={6} decay={1.6} />
                {/* vault door ring on the back */}
                <mesh position={[0, 1.6, -2.3]} rotation={[0, 0, f * 0.003 * (i % 2 ? 1 : -1)]}>
                  <torusGeometry args={[1.25, 0.16, 16, 48]} />
                  {metal("#7b8798", { m: 0.95, r: 0.22 })}
                </mesh>
                {Array.from({ length: 8 }, (_, k) => {
                  const a = (k / 8) * Math.PI * 2 + f * 0.003 * (i % 2 ? 1 : -1);
                  return (
                    <mesh key={k} position={[Math.cos(a) * 1.25, 1.6 + Math.sin(a) * 1.25, -2.15]} rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.09, 0.09, 0.3, 12]} />
                      {metal("#cbd5e1", { m: 1, r: 0.15 })}
                    </mesh>
                  );
                })}
                {/* laser grid */}
                {[0.6, 1.1, 1.6].map((h) => (
                  <mesh key={h} position={[0, h, -1.9]}>
                    <boxGeometry args={[3.6, 0.008, 0.008]} />
                    {neon("#ef4444", on ? 3 : 1.2)}
                  </mesh>
                ))}
              </group>
            )}
          </group>
        );
      })}
      {/* top flange + outer cryostat shell (cut away) */}
      <group position={[0, H + FLOOR, 0]}>
        <mesh>
          <cylinderGeometry args={[3.2, 3.2, 0.3, 64]} />
          {gold ? <meshStandardMaterial color="#9aa3b0" metalness={0.9} roughness={0.4} envMapIntensity={0.3} /> : metal("#2b3447")}
        </mesh>
        <mesh position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.19, 64]} />
          <meshStandardMaterial color={gold ? "#2a2418" : "#121620"} roughness={0.9} metalness={0.2} envMapIntensity={0.15} />
        </mesh>
        {gold && <Cable a={[0, 0.2, -0.6]} b={[2.5, 14, -7]} sag={0.6} r={0.06} />}
        {gold && <Cable a={[0.4, 0.2, -0.3]} b={[-2.5, 14, -6.5]} sag={0.5} r={0.06} />}
      </group>
      <mesh position={[0, H / 2 + 0.5, 0]}>
        <cylinderGeometry args={[3.4, 3.4, H + FLOOR * 1.3, 64, 1, true, Math.PI * 0.85, Math.PI * 1.3]} />
        <meshStandardMaterial color={gold ? "#94a3b8" : "#1e293b"} metalness={0.6} roughness={0.4} envMapIntensity={0.15} side={THREE.DoubleSide} transparent opacity={0.12} depthWrite={false} />
      </mesh>
      {/* rising light/data column at the back */}
      {Array.from({ length: 30 }, (_, k) => {
        const yy = ((f * 0.04 + k * 0.9) % (H + FLOOR * 1.4)) - 0.5;
        return (
          <mesh key={k} position={[Math.cos(k) * 3.1, yy, Math.sin(k) * 3.1]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            {neon(gold ? "#93c5fd" : accent, 3)}
          </mesh>
        );
      })}
    </group>
  );
};

export const tower: Layout = {
  place: (i) => ({ p: [0, i * FLOOR + 0.07, 0], yaw: towerYaw(i), s: 1 }),
  overview: (n, view) => {
    const H = (n - 1) * FLOOR;
    return view === "b" ? { pos: [8, H + 6, 10], look: [0, H * 0.55, 0] } : { pos: [5.5, H * 0.3, 13.5], look: [0, H * 0.5, 0] };
  },
  center: () => [0, 0, 0],
  Set: TowerSet,
  spotY: 4.0,
  lightY: 2.5,
  // "top-down" stays under the next floor plate (FLOOR 4.6) and the top flange
  views: { d: { pos: [0.4, 3.5, 3.6], look: [0, 0.6, 0] } },
  propLift: 0.08,
  env: 0.5,
};

// ============================================================== EXPLODED ======
const RING = 6.4;
const exAngle = (i: number, n: number) => (i / n) * Math.PI * 2 + 0.25;

const PhoneHero: React.FC<{ f: number; accent: string; active: number }> = ({ f, accent, active }) => {
  const ex = 0.45 + 0.25 * Math.sin(f * 0.02);
  const screenTex = canvasTex("hero-screen2", (g, w, h) => {
    // wallpaper: soft aurora gradient + blurred blobs
    const gr = g.createLinearGradient(0, 0, w * 0.4, h);
    gr.addColorStop(0, "#312e81");
    gr.addColorStop(0.55, "#7c3aed");
    gr.addColorStop(1, "#0e7490");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    [["#f472b6", 120, 260, 260], ["#22d3ee", 420, 700, 300], ["#facc15", 300, 980, 220]].forEach(([c, x, y, r]) => {
      const rg = g.createRadialGradient(x as number, y as number, 0, x as number, y as number, r as number);
      rg.addColorStop(0, (c as string) + "aa");
      rg.addColorStop(1, (c as string) + "00");
      g.fillStyle = rg;
      g.fillRect(0, 0, w, h);
    });
    // status bar + dynamic island
    g.fillStyle = "#fff";
    g.font = "700 30px Arial";
    g.fillText("9:41", 44, 52);
    g.fillRect(w - 98, 30, 52, 24);
    g.fillStyle = "#000";
    g.beginPath();
    g.roundRect(w / 2 - 70, 22, 140, 40, 20);
    g.fill();
    // clock widget
    g.fillStyle = "rgba(255,255,255,0.95)";
    g.font = "800 120px Arial";
    g.textAlign = "center";
    g.fillText("09:41", w / 2, 230);
    g.font = "600 30px Arial";
    g.fillText("Thứ Bảy, 29 tháng 11", w / 2, 280);
    // weather + map widgets
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.beginPath(); g.roundRect(36, 320, 210, 210, 36); g.fill();
    g.beginPath(); g.roundRect(266, 320, 210, 210, 36); g.fill();
    g.fillStyle = "#fde047"; g.beginPath(); g.arc(100, 390, 34, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.font = "800 56px Arial"; g.textAlign = "left"; g.fillText("31°", 70, 490);
    g.fillStyle = "#bbf7d0"; g.fillRect(286, 340, 170, 170);
    g.strokeStyle = "#fff"; g.lineWidth = 10; g.beginPath(); g.moveTo(286, 450); g.lineTo(360, 410); g.lineTo(456, 470); g.stroke();
    g.fillStyle = "#ef4444"; g.beginPath(); g.arc(370, 400, 20, 0, 7); g.fill();
    // app grid
    const cols = ["#22c55e", "#3b82f6", "#f97316", "#ec4899", "#eab308", "#14b8a6", "#8b5cf6", "#ef4444", "#0ea5e9", "#84cc16", "#f43f5e", "#6366f1"];
    cols.forEach((c, k) => {
      const x = 46 + (k % 4) * 112, y = 570 + Math.floor(k / 4) * 130;
      const ag = g.createLinearGradient(x, y, x, y + 84);
      ag.addColorStop(0, c);
      ag.addColorStop(1, c + "bb");
      g.fillStyle = ag;
      g.beginPath(); g.roundRect(x, y, 84, 84, 22); g.fill();
      g.fillStyle = "rgba(255,255,255,0.9)";
      g.beginPath(); g.arc(x + 42, y + 42, 18, 0, 7); g.fill();
    });
    // dock
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.beginPath(); g.roundRect(28, h - 150, w - 56, 120, 44); g.fill();
    ["#22c55e", "#3b82f6", "#f8fafc", "#f97316"].forEach((c, k) => {
      g.fillStyle = c;
      g.beginPath(); g.roundRect(56 + k * 112, h - 132, 84, 84, 22); g.fill();
    });
    g.fillStyle = "#fff"; g.fillRect(w / 2 - 80, h - 16, 160, 6);
  }, 512, 1024);
  return (
    <group position={[0, 3.2, 0]} rotation={[0.05, Math.sin(f * 0.004) * 0.6, 0]}>
      {/* back shell */}
      <mesh position={[0, 0, -ex * 1.2]} geometry={roundedBoxGeo(2.4, 4.9, 0.16, 0.3)}>
        <meshPhysicalMaterial color="#334155" metalness={0.6} roughness={0.25} clearcoat={1} />
      </mesh>
      {[[-0.6, 1.7], [-0.6, 1.15], [-0.05, 1.45]].map(([x, y], k) => (
        <group key={k} position={[x, y, -ex * 1.2 - 0.12]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.1, 32]} />
            {mat("#111827", { metalness: 0.8, roughness: 0.2 })}
          </mesh>
          <mesh position={[0, 0, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.02, 32]} />
            <meshPhysicalMaterial color="#1e3a8a" metalness={0.2} roughness={0.05} clearcoat={1} />
          </mesh>
        </group>
      ))}
      {/* battery */}
      <mesh position={[0, -0.5, -ex * 0.6]} geometry={roundedBoxGeo(1.9, 2.8, 0.18, 0.08)}>
        {mat("#1f2937", { roughness: 0.5 })}
      </mesh>
      <Label3D p={[0, -0.5, -ex * 0.6 + 0.1]} text={"Li-ion\n4.500 mAh"} color="#94a3b8" w={1.1} h={0.5} size={90} />
      {/* logic board with chips */}
      <group position={[0, 1.35, 0]}>
        <mesh geometry={roundedBoxGeo(2.1, 1.7, 0.06, 0.06)}>
          {mat("#14532d", { roughness: 0.5 })}
        </mesh>
        {[[-0.5, 0.3, 0.6, 0.5, "#111827"], [0.45, 0.35, 0.5, 0.4, "#1f2937"], [0.0, -0.4, 0.9, 0.3, "#111827"], [-0.7, -0.35, 0.3, 0.3, "#334155"]].map(([x, y, w, h, c], k) => (
          <mesh key={k} position={[x as number, y as number, 0.05]}>
            <boxGeometry args={[w as number, h as number, 0.05]} />
            {mat(c as string, { metalness: 0.5, roughness: 0.3 })}
          </mesh>
        ))}
        {Array.from({ length: 14 }, (_, k) => (
          <mesh key={k} position={[-0.95 + k * 0.145, -0.78, 0.04]}>
            <boxGeometry args={[0.03, 0.12, 0.01]} />
            {mat("#fbbf24", { metalness: 1, roughness: 0.2 })}
          </mesh>
        ))}
      </group>
      {/* frame */}
      <mesh position={[0, 0, ex * 0.4]} geometry={roundedBoxGeo(2.45, 4.95, 0.12, 0.32)}>
        <meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0.2} />
      </mesh>
      {/* display */}
      <mesh position={[0, 0, ex * 1.0]} geometry={roundedBoxGeo(2.35, 4.85, 0.06, 0.3)}>
        <meshPhysicalMaterial color="#020617" metalness={0.2} roughness={0.05} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0, ex * 1.0 + 0.035]}>
        <planeGeometry args={[2.2, 4.6]} />
        <meshBasicMaterial map={screenTex} color="#b4b4b4" toneMapped={false} />
      </mesh>
      {/* sensor glow points (GPS, mic, camera) */}
      {[[0.9, 2.2, "#38bdf8"], [-0.9, -2.2, "#f472b6"], [0, 2.3, "#facc15"]].map(([x, y, c], k) => (
        <group key={k} position={[x as number, y as number, ex * 1.05]}>
          <Glow c={c as string} s={0.6 + 0.2 * Math.sin(f * 0.1 + k)} o={0.7} />
        </group>
      ))}
    </group>
  );
};

const CarHero: React.FC<{ f: number; accent: string }> = ({ f, accent }) => {
  const ex = 0.22 + 0.12 * Math.sin(f * 0.02);
  return (
    <group rotation={[0, Math.sin(f * 0.003) * 0.55 - 0.5, 0]} scale={2.2}>
      {/* skateboard battery between the axles */}
      <mesh position={[0, 0.14, 0]} geometry={roundedBoxGeo(1.12, 0.08, 0.58, 0.02)}>
        {metal("#1f2937")}
      </mesh>
      {Array.from({ length: 24 }, (_, k) => (
        <mesh key={k} position={[-0.47 + (k % 8) * 0.134, 0.19, -0.2 + Math.floor(k / 8) * 0.2]}>
          <boxGeometry args={[0.115, 0.022, 0.17]} />
          {neon(k % 3 ? "#22c55e" : accent, 0.35 + 0.4 * Math.max(0, Math.sin(f * 0.05 - k * 0.3)))}
        </mesh>
      ))}
      {/* motors at both axles + half shafts */}
      {[-0.5, 0.5].map((x) => (
        <group key={x} position={[x, 0.17, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.22, 24]} />
            {metal("#94a3b8", { m: 0.9, r: 0.25 })}
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.62, 10]} />
            {metal("#cbd5e1", { m: 1, r: 0.2 })}
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.092, 0.008, 8, 32]} />
            {neon("#38bdf8", 1.6)}
          </mesh>
        </group>
      ))}
      {[[-0.5, 1], [0.5, 1], [-0.5, -1], [0.5, -1]].map(([x, z], k) => <Wheel key={k} p={[x, 0.17, z * 0.31]} side={z} spin={-f * 0.05} />)}
      {/* body shell lifted (exploded view) */}
      <Car p={[0, ex, 0]} c="#e2e8f0" noWheels />
    </group>
  );
};

const ExplodedSet: React.FC<SetProps> = ({ a, cfg, n, f, active, accent }) => {
  const hero = cfg.hero ?? "phone";
  return (
    <group>
      <Rig key3={[-6, 12, 9]} keyI={1.6} fog={["#05060c", 22, 60]} rimC="#93c5fd" fillC={accent} />
      <MirrorFloor r={30} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} userData={{ receive: true }}>
        <circleGeometry args={[30, 64]} />
        <meshStandardMaterial color="#0b0f1a" metalness={0.4} roughness={0.35} transparent opacity={0.88} />
      </mesh>
      {/* cyclorama backdrop */}
      <mesh position={[0, 8, 0]}>
        <cylinderGeometry args={[20, 20, 16, 64, 1, true]} />
        <meshStandardMaterial color="#0b1020" side={THREE.BackSide} roughness={0.9} />
      </mesh>
      {/* overhead ring lights */}
      {[3.0, 5.2].map((r, k) => (
        <mesh key={r} position={[0, 8.5 + k * 0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.06, 12, 96]} />
          {neon(k ? accent : "#f8fafc", 1.5)}
        </mesh>
      ))}
      <pointLight position={[0, 7.5, 0]} intensity={9} distance={16} decay={1.5} color="#e0f2fe" />
      {/* hero */}
      <group>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[2.6, 2.8, 0.24, 64]} />
          {metal("#1a2030", { rep: 2 })}
        </mesh>
        <mesh position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.5, 2.56, 96]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
        {hero === "car" ? <group position={[0, 0.24, 0]}><CarHero f={f} accent={accent} /></group> : <PhoneHero f={f} accent={accent} active={active} />}
      </group>
      {/* pedestals for the parts + light tethers to the hero */}
      {Array.from({ length: n }, (_, i) => {
        const an = exAngle(i, n);
        const p: V3 = [Math.sin(an) * RING, 0, Math.cos(an) * RING];
        const on = i === active;
        const c = cfg.stations[i]?.color ?? accent;
        return (
          <group key={i}>
            <group position={p}>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[1.95, 2.05, 0.32, 48]} />
                {metal("#1a2030", { rep: 2 })}
              </mesh>
              <mesh position={[0, 0.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.86, 1.92, 64]} />
                <meshBasicMaterial color={c} toneMapped={false} transparent opacity={on ? 1 : 0.35} />
              </mesh>
            </group>
            {on && <Tube pts={[[p[0] * 0.7, 0.4, p[2] * 0.7], [p[0] * 0.55, 1.0, p[2] * 0.55], [p[0] * 0.42, 1.5, p[2] * 0.42]]} c={c} r={0.012} ei={1.4} seg={24} />}
          </group>
        );
      })}
    </group>
  );
};

export const exploded: Layout = {
  place: (i, n) => {
    const an = exAngle(i, n);
    return { p: [Math.sin(an) * RING, 0, Math.cos(an) * RING], yaw: an, s: 1 };
  },
  overview: (n, view) => (view === "b" ? { pos: [-9, 7.5, 9.5], look: [0, 2.2, 0] } : { pos: [0.5, 4.2, 14.5], look: [0, 2.6, 0] }),
  center: () => [0, 0, 0],
  Set: ExplodedSet,
  env: 0.5,
};

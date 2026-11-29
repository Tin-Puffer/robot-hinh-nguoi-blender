/** Zones B: house, warehouse, simulation, expo, AI core, city exit, globe. */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Glow, Person, canvasTex, neon, roundedBoxGeo, windowsTex, type V3 } from "../techKit";
import { MirrorFloor, metal } from "../techLabDetail";
import { Model, type Assets } from "../techAssets";
import { getEarthMaps } from "../three";
import { R01, LOOKS, REST, carryPose, idlePose, walkPose, stumblePose, type Pose, type Variant } from "./R01";
import { Cup, Tote, Tray, gridGlowTex, plasterTex, woodFloorTex } from "./docKit";

// ================================================================ HOUSE =========
export const HOUSE_MODELS = [
  "Sofa_01", "throw_pillows_01", "modern_coffee_table_01", "television_02", "side_table_01", "potted_plant_02", "potted_plant_01",
  "wall_clock", "modern_ceiling_lamp_01", "dining_table", "dining_chair_02", "electric_stove", "vintage_microwave", "jug_01",
  "wooden_bowl_01", "food_apple_01", "bananas", "wicker_basket_01", "book_encyclopedia_set_01", "standing_picture_frame_02",
  "tea_set_01", "wooden_cutting_board", "modern_arm_chair_01",
];
export type HouseState = { night?: number; cups?: { c: string; p: V3 }[]; tray?: V3; shirt?: number; shirtFold?: number; measure?: number; elder?: boolean; shuffle?: number; dim?: number };

/** T-shirt silhouette alpha texture. */
const shirtTex = () =>
  canvasTex("tshirt", (g, w, h) => {
    g.fillStyle = "#e11d48";
    g.beginPath();
    g.moveTo(w * 0.32, h * 0.08);
    g.quadraticCurveTo(w * 0.5, h * 0.2, w * 0.68, h * 0.08);
    g.lineTo(w * 0.98, h * 0.26);
    g.lineTo(w * 0.86, h * 0.44);
    g.lineTo(w * 0.76, h * 0.38);
    g.lineTo(w * 0.76, h * 0.96);
    g.lineTo(w * 0.24, h * 0.96);
    g.lineTo(w * 0.24, h * 0.38);
    g.lineTo(w * 0.14, h * 0.44);
    g.lineTo(w * 0.02, h * 0.26);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(0,0,0,0.25)";
    g.lineWidth = 6;
    g.stroke();
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.font = "900 90px Arial";
    g.textAlign = "center";
    g.fillText("R-01", w / 2, h * 0.62);
  }, 512, 512);

/** Deforming cloth (wrinkles + lifted corner + fold progress). */
export const Cloth: React.FC<{ p: V3; f: number; lift: number; fold: number; s?: number }> = ({ p, f, lift, fold, s = 0.62 }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, 40, 40), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3], y = base[i * 3 + 1];
    let z = 0.012 * Math.sin(x * 23 + y * 7 + 1.3) * Math.cos(y * 17 - x * 4) + 0.008 * Math.sin(x * 51 + f * 0.02);
    // lifted corner (top-right)
    const d = Math.hypot(x - 0.5, y - 0.5);
    z += lift * Math.max(0, 0.75 - d) ** 2 * 0.9;
    // fold: left half flips over the centre line
    let xx = x;
    if (fold > 0 && x < 0) {
      const ang = fold * Math.PI;
      xx = -x * Math.cos(Math.PI - ang) * -1;
      xx = x * Math.cos(ang);
      z += -x * Math.sin(ang) + 0.004;
    }
    pos.setXYZ(i, xx, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} scale={s} geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial map={shirtTex()} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.95} />
    </mesh>
  );
};

export const HouseZone: React.FC<{ a: Assets; f: number; st: HouseState }> = ({ a, f, st }) => {
  const floor = useMemo(() => {
    const t = woodFloorTex().clone();
    t.needsUpdate = true;
    t.repeat.set(3, 3);
    return t;
  }, []);
  const wall = useMemo(() => {
    const t = plasterTex("#ddd5c6").clone();
    t.needsUpdate = true;
    t.repeat.set(3, 1.5);
    return t;
  }, []);
  const night = st.night ?? 0;
  const dim = st.dim ?? 1;
  const cups = st.cups ?? [
    { c: "#2563eb", p: [0.35, 0.775, 0.1] },
    { c: "#ef4444", p: [0.05, 0.775, -0.15] },
    { c: "#eab308", p: [-0.3, 0.775, 0.15] },
    { c: "#10b981", p: [-0.6, 0.775, -0.1] },
  ];
  return (
    <group>
      <fog attach="fog" args={[night ? "#0b1020" : "#d9d3c7", 14, 40]} />
      <ambientLight intensity={0.25 * dim} color="#fff3e0" />
      <hemisphereLight args={["#ffe9c7", "#3b2a1e", 0.45 * dim]} />
      {/* window light */}
      <directionalLight position={[-2, 5, -6]} intensity={(night ? 0.25 : 1.9) * dim} color={night ? "#93c5fd" : "#fff1d6"} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-bias={-0.0004} />
      <pointLight position={[0.5, 2.5, 0.5]} intensity={(night ? 6 : 2.5) * dim} distance={9} decay={1.6} color="#ffd9a8" />
      <pointLight position={[-3, 2.3, -1]} intensity={2 * dim} distance={6} decay={1.6} color="#ffe4c4" />
      {/* floor + rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ noGuard: true }}>
        <planeGeometry args={[9, 7]} />
        <meshStandardMaterial map={floor} roughness={0.45} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.3, 0.004, 0.6]} receiveShadow>
        <planeGeometry args={[2.8, 1.9]} />
        <meshStandardMaterial color="#6b7280" roughness={1} />
      </mesh>
      {/* walls: back (with window) + left; open front + right */}
      <group position={[0, 1.45, -3.5]}>
        {[[-3.05, 2.9], [3.05, 2.9]].map(([x, w], k) => (
          <mesh key={k} position={[x, 0, 0]} receiveShadow userData={{ noGuard: true }}>
            <boxGeometry args={[w, 2.9, 0.12]} />
            <meshStandardMaterial map={wall} roughness={0.9} />
          </mesh>
        ))}
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[3.2, 0.6, 0.12]} />
          <meshStandardMaterial map={wall} roughness={0.9} />
        </mesh>
        <mesh position={[0, -1.15, 0]}>
          <boxGeometry args={[3.2, 0.6, 0.12]} />
          <meshStandardMaterial map={wall} roughness={0.9} />
        </mesh>
        {/* window: view + frame */}
        <mesh position={[0, 0, -0.3]}>
          <planeGeometry args={[3.4, 1.9]} />
          <meshBasicMaterial map={windowsTex()} color={night ? "#6b7280" : "#c7d2fe"} toneMapped={false} />
        </mesh>
        {[[0, 0.85, 3.2, 0.08], [0, -0.85, 3.2, 0.08], [-1.6, 0, 0.08, 1.8], [1.6, 0, 0.08, 1.8], [0, 0, 0.06, 1.7]].map(([x, y, w, h], k) => (
          <mesh key={k} position={[x, y, 0.02]}>
            <boxGeometry args={[w, h, 0.12]} />
            <meshStandardMaterial color="#f5f5f4" roughness={0.5} />
          </mesh>
        ))}
      </group>
      <mesh position={[-4.5, 1.45, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow userData={{ noGuard: true }}>
        <boxGeometry args={[7, 2.9, 0.12]} />
        <meshStandardMaterial map={wall} roughness={0.9} />
      </mesh>
      {/* ceiling */}
      <mesh position={[0, 2.9, 0]} rotation={[Math.PI / 2, 0, 0]} userData={{ noGuard: true }}>
        <planeGeometry args={[9, 7]} />
        <meshStandardMaterial color="#efe9df" roughness={0.95} />
      </mesh>
      {/* skirting */}
      <mesh position={[0, 0.05, -3.43]}>
        <boxGeometry args={[9, 0.1, 0.02]} />
        <meshStandardMaterial color="#f5f5f4" />
      </mesh>
      {/* door on the left wall (height reference) */}
      <group position={[-4.43, 0, 2.2]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 1.02, 0]}>
          <boxGeometry args={[0.9, 2.04, 0.05]} />
          <meshStandardMaterial color="#a16207" roughness={0.5} />
        </mesh>
        <mesh position={[0.33, 1.0, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.08, 12]} />
          {metal("#d4d4d8", { m: 1 })}
        </mesh>
      </group>
      {/* light switch */}
      <mesh position={[-4.43, 1.25, 1.4]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.08, 0.12, 0.02]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      {/* kitchen run along the left wall */}
      <group position={[-3.9, 0, -1.4]}>
        <mesh position={[0, 0.45, 0]} geometry={roundedBoxGeo(0.65, 0.9, 2.6, 0.02)} castShadow receiveShadow>
          <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.915, 0]}>
          <boxGeometry args={[0.7, 0.04, 2.65]} />
          <meshStandardMaterial color="#374151" roughness={0.25} metalness={0.2} />
        </mesh>
        {[-0.85, 0, 0.85].map((z) => (
          <mesh key={z} position={[0.33, 0.6, z]}>
            <boxGeometry args={[0.01, 0.02, 0.3]} />
            {metal("#9ca3af", { m: 1 })}
          </mesh>
        ))}
        <Model a={a} id="vintage_microwave" p={[0, 0.935, -0.6]} r={[0, Math.PI / 2, 0]} s={0.5} />
        <Model a={a} id="wooden_cutting_board" p={[0.05, 0.935, 0.5]} r={[0, Math.PI / 2, 0]} />
        <Model a={a} id="jug_01" p={[0, 0.935, 0.9]} />
        {/* wall cabinets */}
        <mesh position={[-0.12, 2.05, 0]} geometry={roundedBoxGeo(0.4, 0.7, 2.6, 0.02)}>
          <meshStandardMaterial color="#e7e5e4" roughness={0.4} />
        </mesh>
      </group>
      <Model a={a} id="electric_stove" p={[-3.95, 0, 0.35]} r={[0, Math.PI / 2, 0]} />
      {/* dining table with cups and tray */}
      <group position={[0.2, 0, -1.3]}>
        <Model a={a} id="dining_table" s={0.75} />
        <Model a={a} id="dining_chair_02" p={[-0.6, 0, -0.75]} />
        <Model a={a} id="dining_chair_02" p={[0.6, 0, -0.75]} />
        {cups.map((c, k) => {
          const sh = st.shuffle ?? 0;
          const p: V3 = [c.p[0] + Math.sin(k * 2.7) * 0.35 * sh, c.p[1] - 0.115, c.p[2] + Math.cos(k * 1.9) * 0.18 * sh];
          return <Cup key={k} p={p} c={c.c} />;
        })}
        <Tray p={st.tray ?? [0.75, 0.665, 0.15]} />
        <Model a={a} id="wooden_bowl_01" p={[-0.75, 0.66, 0.15]} s={0.9} />
        <Model a={a} id="food_apple_01" p={[-0.78, 0.69, 0.12]} />
        <Model a={a} id="food_apple_01" p={[-0.7, 0.69, 0.18]} r={[0, 1, 0]} />
        {st.shirt !== undefined && <Cloth p={[0.1, 0.672, 0.05]} f={f} lift={st.shirt} fold={st.shirtFold ?? 0} />}
      </group>
      {/* living corner */}
      <group position={[2.4, 0, 1.0]}>
        <Model a={a} id="Sofa_01" p={[0, 0, -1.2]} s={1.2} />
        <Model a={a} id="throw_pillows_01" p={[0, 0.42, -1.25]} s={0.9} />
        <Model a={a} id="modern_coffee_table_01" p={[0, 0, 0.1]} r={[0, Math.PI / 2, 0]} />
        <Model a={a} id="tea_set_01" p={[0, 0.39, 0.1]} s={0.6} />
        <Model a={a} id="side_table_01" p={[1.6, 0, -1.4]} />
        <Model a={a} id="potted_plant_02" p={[1.6, 0.55, -1.45]} s={0.8} />
        <Model a={a} id="wicker_basket_01" p={[-1.3, 0, -1.3]} />
        <Model a={a} id="modern_arm_chair_01" p={[1.6, 0, 0.4]} r={[0, -1.6, 0]} />
        {st.elder && (
          <group position={[1.55, 0.42, 0.4]} rotation={[0, -1.6, 0]}>
            <Person p={[0, -0.36, 0]} color="#7c3aed" seed={6} sit f={f} />
          </group>
        )}
      </group>
      <Model a={a} id="potted_plant_01" p={[3.8, 0, -3.0]} />
      <Model a={a} id="wall_clock" p={[1.8, 2.15, -3.43]} />
      <Model a={a} id="book_encyclopedia_set_01" p={[-2.2, 0.0, -3.2]} s={1.2} />
      <Model a={a} id="standing_picture_frame_02" p={[3.4, 0.56, -0.4]} r={[0, -0.6, 0]} />
      <Model a={a} id="modern_ceiling_lamp_01" p={[0.2, 1.75, -1.3]} />
      {/* TV on a low cabinet against the right side */}
      <group position={[4.2, 0, 0.8]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.25, 0]} geometry={roundedBoxGeo(1.6, 0.5, 0.42, 0.02)} castShadow>
          <meshStandardMaterial color="#3f3f46" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.95, 0]} geometry={roundedBoxGeo(1.4, 0.8, 0.05, 0.02)}>
          {metal("#0b0d12", { m: 0.6 })}
        </mesh>
        <mesh position={[0, 0.95, 0.027]}>
          <planeGeometry args={[1.34, 0.74]} />
          <meshBasicMaterial color={night ? "#1d4ed8" : "#111827"} toneMapped={false} />
        </mesh>
      </group>
      {/* height lines for the "built for humans" shot */}
      {(st.measure ?? 0) > 0 &&
        [[-4.36, 1.0, 2.2, "1,0 m · tay nắm cửa"], [-4.36, 1.25, 1.4, "1,25 m · công tắc"], [-3.5, 0.92, -1.4, "0,9 m · bàn bếp"], [0.2, 0.75, -0.6, "0,75 m · bàn ăn"]].map(([x, y, z, t], k) => {
          const on = Math.max(0, Math.min(1, (st.measure as number) * 5 - k));
          return (
            <group key={k} position={[x as number, 0, z as number]} scale={[1, on, 1]}>
              <mesh position={[0.06, (y as number) / 2, 0]}>
                <boxGeometry args={[0.012, y as number, 0.012]} />
                {neon("#38bdf8", 2)}
              </mesh>
              <mesh position={[0.06, y as number, 0]}>
                <boxGeometry args={[0.2, 0.012, 0.012]} />
                {neon("#38bdf8", 2)}
              </mesh>
            </group>
          );
        })}
    </group>
  );
};

// ============================================================ WAREHOUSE =========
export const WAREHOUSE_MODELS = ["worn_metal_rack", "steel_frame_shelves_02", "cardboard_box_01", "plastic_crate_02", "hand_truck", "industrial_storage_cart", "hanging_industrial_lamp", "industrial_pastic_container"];

export const WarehouseZone: React.FC<{ a: Assets; f: number; count?: number; digits?: boolean }> = ({ a, f, count = 0, digits = true }) => (
  <group>
    <fog attach="fog" args={["#0f141c", 14, 46]} />
    <ambientLight intensity={0.25} />
    <hemisphereLight args={["#dbeafe", "#1a1712", 0.5]} />
    <directionalLight position={[6, 14, 8]} intensity={1.4} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ noGuard: true }}>
      <planeGeometry args={[60, 60]} />
      <meshStandardMaterial color="#4b5160" roughness={0.5} metalness={0.15} />
    </mesh>
    {/* aisle lines */}
    {[-2.2, 2.2].map((x) => (
      <mesh key={x} position={[x, 0.004, -4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.1, 30]} />
        <meshStandardMaterial color="#e5b80b" />
      </mesh>
    ))}
    {/* rack rows with totes */}
    {[-4, 4].map((x) =>
      Array.from({ length: 9 }, (_, k) => (
        <group key={`${x}${k}`} position={[x, 0, 6 - k * 1.95]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <Model a={a} id="worn_metal_rack" s={1.15} />
          {[0.05, 0.75, 1.42].map((y, j) => (
            <Tote key={j} p={[0, y * 1.15, 0]} c={["#2563eb", "#f97316", "#64748b", "#16a34a"][(k + j) % 4]} />
          ))}
        </group>
      )),
    )}
    {/* conveyor */}
    <group position={[0, 0, -9]}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[9, 0.12, 0.9]} />
        {metal("#262b33")}
      </mesh>
      {Array.from({ length: 14 }, (_, k) => (
        <mesh key={k} position={[-4.2 + k * 0.65, 0.2, 0]}>
          <boxGeometry args={[0.06, 0.4, 0.8]} />
          {metal("#4b5563")}
        </mesh>
      ))}
      {Array.from({ length: 5 }, (_, k) => <Tote key={k} p={[((k * 1.9 + f * 0.015) % 9) - 4.5, 0.51, 0]} c={["#2563eb", "#f97316"][k % 2]} r={Math.PI / 2} />)}
    </group>
    {/* Digit-like robots carrying totes */}
    {digits && [0, 1, 2].map((k) => {
      const ph = (f * 0.004 + k * 0.33) % 1;
      const z = 5 - ph * 13;
      return (
        <group key={k} position={[k === 1 ? 1.1 : -1.1, 0, z]} rotation={[0, Math.PI, 0]}>
          <R01 pose={carryPose(f + k * 20)} f={f} v={LOOKS.digit} />
          <Tote p={[0, 0.98, 0.47]} c="#2563eb" r={Math.PI / 2} />
        </group>
      );
    })}
    <Model a={a} id="hand_truck" p={[2.4, 0, 3]} r={[0, -0.6, 0]} />
    <Model a={a} id="industrial_storage_cart" p={[-2.8, 0, -12]} r={[0, 0.4, 0]} />
    {[-6, 0, 6].map((z) => (
      <group key={z} position={[0, 7.5, z]}>
        <Model a={a} id="hanging_industrial_lamp" s={1.2} />
        <pointLight position={[0, -1.6, 0]} intensity={7} distance={12} decay={1.6} color="#ffe9c7" />
      </group>
    ))}
  </group>
);

// =========================================================== SIMULATION =========
/** Cheap ghost robot for the training field (few capsules). */
const ghostMat = new THREE.MeshStandardMaterial({ color: "#7dd3fc", emissive: "#0ea5e9", emissiveIntensity: 0.45, transparent: true, opacity: 0.55, roughness: 0.3, depthWrite: false });
const failMat = new THREE.MeshStandardMaterial({ color: "#fda4af", emissive: "#e11d48", emissiveIntensity: 0.5, transparent: true, opacity: 0.6, roughness: 0.3, depthWrite: false });
export const GhostBot: React.FC<{ pose: Pose; fail?: boolean; s?: number }> = ({ pose, fail, s = 1 }) => {
  const m = fail ? failMat : ghostMat;
  const limb = (L: number, r: number) => (
    <mesh position={[0, -L / 2, 0]} material={m}>
      <capsuleGeometry args={[r, L - r * 2, 3, 6]} />
    </mesh>
  );
  const leg = (sd: number) => {
    const hip = sd < 0 ? pose.lHip : pose.rHip, knee = sd < 0 ? pose.lKnee : pose.rKnee;
    return (
      <group position={[sd * 0.1, 0.95, 0]} rotation={[-hip[0], 0, sd * hip[1]]}>
        {limb(0.43, 0.055)}
        <group position={[0, -0.43, 0]} rotation={[knee, 0, 0]}>
          {limb(0.45, 0.045)}
        </group>
      </group>
    );
  };
  const arm = (sd: number) => {
    const sh = sd < 0 ? pose.lSh : pose.rSh, el = sd < 0 ? pose.lEl : pose.rEl;
    return (
      <group position={[sd * 0.22, 1.42, 0]} rotation={sh}>
        {limb(0.28, 0.04)}
        <group position={[0, -0.28, 0]} rotation={[-el, 0, 0]}>
          {limb(0.3, 0.035)}
        </group>
      </group>
    );
  };
  return (
    <group scale={s} position={[0, pose.rootY, 0]} rotation={[pose.lean, 0, 0]}>
      {leg(-1)}
      {leg(1)}
      <group rotation={pose.waist}>
        <mesh position={[0, 1.25, 0]} material={m} scale={[1.1, 1, 0.7]}>
          <capsuleGeometry args={[0.14, 0.32, 4, 10]} />
        </mesh>
        <mesh position={[0, 1.62, 0]} material={m}>
          <sphereGeometry args={[0.11, 14, 10]} />
        </mesh>
        {arm(-1)}
        {arm(1)}
      </group>
    </group>
  );
};

export type SimState = { cells?: number; terrain?: number; highlight?: number; score?: boolean; dissolve?: number };
export const SimZone: React.FC<{ f: number; st: SimState; children?: React.ReactNode }> = ({ f, st, children }) => {
  const grid = useMemo(() => {
    const t = gridGlowTex("#38bdf8", "#020617").clone();
    t.needsUpdate = true;
    t.repeat.set(60, 60);
    return t;
  }, []);
  const N = st.cells ?? 9; // cells per side
  const far = useMemo(() => {
    // thousands of tiny ghosts in the distance (instanced)
    const g = new THREE.CapsuleGeometry(0.12, 0.5, 2, 6);
    const im = new THREE.InstancedMesh(g, ghostMat, 2400);
    const m = new THREE.Matrix4();
    let i = 0;
    for (let x = -24; x < 24; x++)
      for (let z = -50; z < 0; z++) {
        if (i >= 2400 || (Math.abs(x) < 10 && z > -12)) continue;
        m.makeTranslation(x * 2.2 + 1.1, 0.4, z * 2.2 - 4);
        im.setMatrixAt(i++, m);
      }
    im.count = i;
    return im;
  }, []);
  return (
    <group>
      <color attach="background" args={["#020617"]} />
      <fog attach="fog" args={["#020617", 18, 90]} />
      <ambientLight intensity={0.3} />
      <hemisphereLight args={["#7dd3fc", "#020617", 0.5]} />
      <directionalLight position={[5, 12, 6]} intensity={0.8} color="#bae6fd" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} userData={{ noGuard: true }}>
        <planeGeometry args={[260, 260]} />
        <meshStandardMaterial map={grid} emissiveMap={grid} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.6} />
      </mesh>
      {/* near cells: one ghost each, varied terrain */}
      {Array.from({ length: N * N }, (_, k) => {
        const gx = (k % N) - (N - 1) / 2, gz = Math.floor(k / N);
        const x = gx * 2.2, z = -gz * 2.2;
        const kind = (st.terrain ?? 0) > 0 ? (k * 7) % 4 : 0; // 0 flat,1 slope,2 bumps,3 ice
        const fail = random(`fail${k}`) < 0.35 - (st.highlight ?? 0) * 0.3;
        const ph = random(`ph${k}`) * 100;
        const pose = fail ? stumblePose(0.6 + 0.4 * Math.sin((f + ph) * 0.05)) : walkPose(f + ph, 0.8 + random(`sp${k}`) * 0.5);
        return (
          <group key={k} position={[x, 0, z]}>
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2.0, 2.0]} />
              <meshBasicMaterial color={kind === 3 ? "#bae6fd" : "#0c4a6e"} transparent opacity={kind === 3 ? 0.18 : 0.12} />
            </mesh>
            {kind === 1 && (
              <mesh position={[0, 0.15, 0]} rotation={[0.15, 0, 0]}>
                <boxGeometry args={[1.8, 0.04, 1.9]} />
                <meshStandardMaterial color="#0ea5e9" transparent opacity={0.35} />
              </mesh>
            )}
            {kind === 2 &&
              Array.from({ length: 5 }, (_, j) => (
                <mesh key={j} position={[Math.sin(j * 2.1) * 0.6, 0.03, Math.cos(j * 1.7) * 0.6]}>
                  <boxGeometry args={[0.3, 0.06, 0.3]} />
                  <meshStandardMaterial color="#38bdf8" transparent opacity={0.4} />
                </mesh>
              ))}
            <group position={[0, kind === 1 ? 0.15 : 0, 0]} rotation={[0, Math.PI + (gx * 0.05), 0]}>
              <GhostBot pose={pose} fail={fail} />
            </group>
          </group>
        );
      })}
      <primitive object={far} />
      {children}
    </group>
  );
};

// ================================================================= EXPO =========
export type ExpoBot = { look: keyof typeof LOOKS; s?: number; pose?: "idle" | "wave" | "walk"; label?: string };
export const EXPO_ROW: ExpoBot[] = [
  { look: "optimus", label: "TESLA OPTIMUS" },
  { look: "vin", label: "FIGURE" },
  { look: "atlas", label: "BOSTON DYNAMICS ATLAS" },
  { look: "digit", label: "AGILITY DIGIT" },
  { look: "neo", label: "1X NEO", s: 0.95 },
  { look: "unitree", label: "UNITREE G1", s: 0.76 },
  { look: "r01", label: "VINMOTION MOTION 2" },
];
export const expoSlot = (i: number, n: number): { p: V3; ry: number } => {
  if (n === 2) return { p: [(i - 0.5) * 2.8, 0, -3.6], ry: 0 };
  const a = ((i - (n - 1) / 2) / n) * Math.PI * 1.15;
  return { p: [Math.sin(a) * 7, 0, -Math.cos(a) * 7 + 3], ry: -a };
};

export const ExpoZone: React.FC<{ f: number; bots?: ExpoBot[]; focus?: number; map?: number; spin?: number }> = ({ f, bots = EXPO_ROW, focus = -1, map = 0, spin = 0 }) => (
  <group>
    <color attach="background" args={["#04060b"]} />
    <fog attach="fog" args={["#04060b", 12, 40]} />
    <ambientLight intensity={0.12} />
    <hemisphereLight args={["#93c5fd", "#0b0d12", 0.25]} />
    <MirrorFloor r={30} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} userData={{ noGuard: true, receive: true }}>
      <circleGeometry args={[30, 64]} />
      <meshStandardMaterial color="#090c12" metalness={0.4} roughness={0.35} transparent opacity={0.85} />
    </mesh>
    {/* world-map disc in the middle of the floor */}
    {map > 0 && (
      <group position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <circleGeometry args={[3.2, 64]} />
          <meshBasicMaterial color="#0c4a6e" transparent opacity={0.25 * map} toneMapped={false} />
        </mesh>
        <mesh>
          <ringGeometry args={[3.15, 3.22, 96]} />
          <meshBasicMaterial color="#38bdf8" toneMapped={false} transparent opacity={map} />
        </mesh>
      </group>
    )}
    {bots.map((b, i) => {
      const { p, ry } = expoSlot(i, bots.length);
      const on = focus < 0 || focus === i;
      const pose = b.pose === "wave" ? idlePose(f + i * 30, i) : b.pose === "walk" ? walkPose(f, 0.6, 0.5) : idlePose(f + i * 30, i);
      return (
        <group key={i} position={p} rotation={[0, ry, 0]}>
          <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.85, 0.95, 0.24, 48]} />
            {metal("#1a1f29", { m: 0.75 })}
          </mesh>
          <mesh position={[0, 0.245, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.8, 0.84, 64]} />
            <meshBasicMaterial color={LOOKS[b.look].accent} toneMapped={false} transparent opacity={on ? 1 : 0.3} />
          </mesh>
          <group position={[0, 0.24, 0]} rotation={[0, i === focus ? spin : 0, 0]} scale={b.s ?? 1}>
            <R01 pose={pose} f={f + i * 11} v={{ ...LOOKS[b.look], label: "" }} />
          </group>
          {/* spot cone */}
          <mesh position={[0, 3.2, 0]}>
            <coneGeometry args={[0.95, 6, 32, 1, true]} />
            <meshBasicMaterial color="#e0f2fe" transparent opacity={on ? 0.045 : 0.015} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <spotLight position={[0, 6, 1.2]} angle={0.32} penumbra={0.6} intensity={on ? 30 : 6} distance={10} decay={1.6} color="#f1f5f9" />
        </group>
      );
    })}
    {/* ceiling light ring */}
    <mesh position={[0, 7, 3]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[7.5, 0.05, 8, 128]} />
      {neon("#38bdf8", 1.2)}
    </mesh>
  </group>
);

// =============================================================== AI CORE ========
export const CoreZone: React.FC<{ f: number; links?: number; label?: string }> = ({ f, links = 1 }) => {
  const pts = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr: number[] = [];
    for (let k = 0; k < 1400; k++) {
      const u = random(`cu${k}`) * 2 - 1, th = random(`ct${k}`) * Math.PI * 2, r = 1.6 + random(`cr${k}`) * 0.25;
      arr.push(Math.sqrt(1 - u * u) * Math.cos(th) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(th) * r);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return g;
  }, []);
  const clusters: { p: V3; c: string; t: string }[] = [
    { p: [-4.2, 2.2, -1.2], c: "#38bdf8", t: "HÌNH ẢNH" },
    { p: [0, 4.6, -3.2], c: "#facc15", t: "NGÔN NGỮ" },
    { p: [4.2, 2.2, -1.2], c: "#f472b6", t: "HÀNH ĐỘNG" },
  ];
  return (
    <group>
      <color attach="background" args={["#03040a"]} />
      <fog attach="fog" args={["#03040a", 10, 40]} />
      <ambientLight intensity={0.15} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} userData={{ noGuard: true }}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial map={gridGlowTex("#1e3a8a", "#03040a")} roughness={0.5} />
      </mesh>
      <group position={[0, 3, -2]} rotation={[0, f * 0.004, 0]}>
        <points geometry={pts}>
          <pointsMaterial color="#7dd3fc" size={0.035} transparent opacity={0.9} toneMapped={false} />
        </points>
        <mesh>
          <icosahedronGeometry args={[1.35, 2]} />
          <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.25} toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.55, 32, 24]} />
          {neon("#a5f3fc", 1.6 + 0.4 * Math.sin(f * 0.08))}
        </mesh>
        <Glow c="#38bdf8" s={4} o={0.4} />
      </group>
      {clusters.map((c, k) => (
        <group key={k} position={c.p}>
          <mesh rotation={[0, -c.p[0] * 0.15, 0]} geometry={roundedBoxGeo(1.8, 1.1, 0.06, 0.06)}>
            <meshStandardMaterial color="#0b1220" emissive={c.c} emissiveIntensity={0.25} roughness={0.2} />
          </mesh>
          {Array.from({ length: 8 }, (_, j) => {
            const t = ((f * 0.02 + j / 8) % 1) * links;
            const to: V3 = [0 - c.p[0], 3 - c.p[1], -2 - c.p[2]];
            return (
              <mesh key={j} position={[to[0] * t, to[1] * t, to[2] * t]}>
                <sphereGeometry args={[0.05, 8, 6]} />
                {neon(c.c, 3)}
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};

// ============================================================== CITY EXIT =======
export const CITY_MODELS = ["rollershutter_door"];
export const CityZone: React.FC<{ a: Assets; f: number; door?: number; night?: number }> = ({ a, f, door = 1, night = 0 }) => {
  const blocks = useMemo(
    () =>
      Array.from({ length: 70 }, (_, k) => {
        const row = Math.floor(k / 14), col = k % 14;
        return { x: (col - 6.5) * 7 + (random(`bx${k}`) - 0.5) * 2, z: 26 + row * 9, w: 3 + random(`bw${k}`) * 3, d: 3 + random(`bd${k}`) * 3, h: 6 + random(`bh${k}`) * (row > 2 ? 40 : 22) };
      }),
    [],
  );
  const win = useMemo(() => {
    const t = windowsTex().clone();
    t.needsUpdate = true;
    t.repeat.set(1, 3);
    return t;
  }, []);
  return (
    <group>
      <fog attach="fog" args={[night ? "#1e1b4b" : "#f2b27a", 30, 130]} />
      <ambientLight intensity={0.3} />
      <hemisphereLight args={["#ffd6a5", "#3b2a1e", 0.7]} />
      <directionalLight position={[-20, 14, 60]} intensity={2.4} color="#ffc078" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} />
      {/* ground: plaza + road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ noGuard: true }}>
        <planeGeometry args={[300, 300]} />
        <meshStandardMaterial color="#6b6f76" roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 18]}>
        <planeGeometry args={[300, 8]} />
        <meshStandardMaterial color="#2b2e33" roughness={0.8} />
      </mesh>
      {Array.from({ length: 30 }, (_, k) => (
        <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[-90 + k * 6, 0.02, 18]}>
          <planeGeometry args={[2.5, 0.15]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      ))}
      {/* skyline */}
      {blocks.map((b, k) => (
        <mesh key={k} position={[b.x, b.h / 2, b.z]} castShadow>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial map={win} emissiveMap={win} emissive="#ffffff" emissiveIntensity={night ? 0.9 : 0.15} color="#9aa3b5" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}
      {/* street trees + lamps */}
      {Array.from({ length: 16 }, (_, k) => (
        <group key={k} position={[-36 + k * 4.8, 0, 13]}>
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 1.8, 8]} />
            <meshStandardMaterial color="#5b3a1e" />
          </mesh>
          <mesh position={[0, 2.3, 0]} castShadow>
            <icosahedronGeometry args={[1.0, 1]} />
            <meshStandardMaterial color="#3f7d45" roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
      {/* factory facade with a real door opening (the robot walks out through it) */}
      <group position={[0, 0, -2]}>
        {[[-12.1, 6, 15.8, 12], [12.1, 6, 15.8, 12], [0, 9.6, 8.4, 4.8]].map(([x, y, w, h], k) => (
          <mesh key={k} position={[x, y, -0.5]} castShadow>
            <boxGeometry args={[w, h, 1]} />
            <meshStandardMaterial color="#3b4250" roughness={0.6} metalness={0.4} />
          </mesh>
        ))}
        {[-4.25, 4.25].map((x) => (
          <mesh key={x} position={[x, 3.6, 0.05]}>
            <boxGeometry args={[0.3, 7.2, 0.3]} />
            <meshStandardMaterial color="#e5b80b" roughness={0.5} />
          </mesh>
        ))}
        <group position={[0, 7 * door, 0.15]} scale={[2.7, 2.9, 1]}>
          <Model a={a} id="rollershutter_door" />
        </group>
        {/* factory interior floor behind the door */}
        <mesh position={[0, 0.005, -8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8.2, 12]} />
          <meshStandardMaterial color="#3a3f47" roughness={0.5} />
        </mesh>
        <mesh position={[0, 3.6, -14]}>
          <planeGeometry args={[8.4, 7.2]} />
          <meshStandardMaterial color="#1f2530" roughness={0.8} />
        </mesh>
      </group>
      {/* people on the plaza */}
      {Array.from({ length: 8 }, (_, k) => {
        const x = -14 + ((k * 4.3 + f * 0.012 * (k % 2 ? 1 : -1)) % 28 + 28) % 28;
        return <Person key={k} p={[x, 0, 9 + (k % 3) * 1.6]} color={["#ef4444", "#2563eb", "#f59e0b", "#10b981"][k % 4]} seed={k} r={k % 2 ? Math.PI / 2 : -Math.PI / 2} f={f} s={1.6} />;
      })}
    </group>
  );
};

// ================================================================== GLOBE =======
/** Lat/lon → point on three's SphereGeometry with an equirectangular map (u=0 at 180°W). */
const toXYZ = (lat: number, lon: number, r: number): V3 => {
  const la = (lat * Math.PI) / 180, a = ((lon + 180) * Math.PI) / 180;
  return [-r * Math.cos(la) * Math.cos(a), r * Math.sin(la), r * Math.cos(la) * Math.sin(a)];
};
export const GLOBE_PINS: Record<string, [number, number, string]> = {
  vn: [21.0, 105.8, "#ef4444"], lv: [36.2, -115.1, "#facc15"], us: [37.5, -122, "#38bdf8"], cn: [31.2, 121.5, "#f97316"], de: [48, 11, "#a78bfa"],
};
/** Satellite-textured Earth (day map + city lights + clouds + rim glow). */
const RealEarth: React.FC = () => {
  const m = getEarthMaps();
  if (!m) return null;
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1, 128, 96]} />
        <meshStandardMaterial map={m.day} emissiveMap={m.day} emissive="#ffffff" emissiveIntensity={0.45} roughness={0.8} metalness={0.05} />
      </mesh>
      <mesh scale={1.035}>
        <sphereGeometry args={[1, 64, 48]} />
        <meshBasicMaterial color="#60a5fa" transparent opacity={0.12} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
};

export const GlobeZone: React.FC<{ f: number; pins?: string[]; arcs?: [string, string][]; arcT?: number; rot?: number; tiltX?: number }> = ({ f, pins = [], arcs = [], arcT = 1, rot = 0, tiltX = 0.3 }) => {
  const R = 3;
  return (
    <group>
      <color attach="background" args={["#02030a"]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[6, 3, 8]} intensity={2.4} color="#fff7ed" />
      {Array.from({ length: 300 }, (_, k) => (
        <mesh key={k} position={[(random(`sx${k}`) - 0.5) * 120, (random(`sy${k}`) - 0.5) * 70, -40 - random(`sz${k}`) * 30]}>
          <sphereGeometry args={[0.05 + random(`ss${k}`) * 0.08, 4, 4]} />
          <meshBasicMaterial color="#e2e8f0" />
        </mesh>
      ))}
      <group rotation={[tiltX, rot, 0]} scale={R}>
        <RealEarth />
        <group rotation={[0, 0, 0.1]}>
        {pins.map((p) => {
          const [la, lo, c] = GLOBE_PINS[p];
          return (
            <group key={p} position={toXYZ(la, lo, 1.01)}>
              <mesh>
                <sphereGeometry args={[0.02, 12, 10]} />
                {neon(c, 3)}
              </mesh>
              <Glow c={c} s={0.2 + 0.05 * Math.sin(f * 0.2)} o={0.8} />
            </group>
          );
        })}
        {arcs.map(([a, b], k) => {
          const A = new THREE.Vector3(...toXYZ(GLOBE_PINS[a][0], GLOBE_PINS[a][1], 1));
          const B = new THREE.Vector3(...toXYZ(GLOBE_PINS[b][0], GLOBE_PINS[b][1], 1));
          const M = A.clone().add(B).normalize().multiplyScalar(1.45);
          const curve = new THREE.QuadraticBezierCurve3(A, M, B);
          const n = Math.max(2, Math.floor(60 * arcT));
          const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve.getPoints(60).slice(0, n)), 64, 0.006, 6, false);
          return (
            <mesh key={k} geometry={geo}>
              {neon(GLOBE_PINS[b][2], 2.5)}
            </mesh>
          );
        })}
        </group>
      </group>
    </group>
  );
};

export { REST };
export type { Variant };

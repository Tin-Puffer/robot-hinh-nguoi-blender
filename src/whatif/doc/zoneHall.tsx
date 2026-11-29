/**
 * Zone "hall": the robot factory. One big hall that holds
 *   - the R-01 assembly bay at the origin (gantry, 4 arms, parts racks, big screen)
 *   - the car line along z = -16 (car bodies, orange welding arms, a humanoid worker)
 *   - the glass motion-test chamber at x = +13 (mocap poles, tether gantry, stairs)
 *   - a workshop corner at x = -12 (desk, drill press, wheeled robot, stairs)
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import { Glow, neon, roundedBoxGeo, type V3 } from "../techKit";
import { RobotArm, metal } from "../techLabDetail";
import { Model, type Assets } from "../techAssets";
import { Car } from "../techPropsEV";
import { R01, LOOKS, idlePose, reachPose, walkPose, type Pose } from "./R01";
import { claddingTex, concreteTex, gridGlowTex, uiScreenTex, Egg } from "./docKit";

export const HALL_MODELS = [
  "hanging_industrial_lamp", "overhead_crane", "steel_frame_shelves_02", "tool_cart", "metal_tool_chest", "portable_welding_cart",
  "drill_press_01", "metal_office_desk", "industrial_storage_cart", "korean_fire_extinguisher_01", "cardboard_box_01", "plastic_crate_02",
  "wooden_crate_01", "hand_truck", "power_box_01", "modular_industrial_pipes_01", "security_camera_01",
];

export type HallState = {
  lights?: number; // 0..1 (lab_lights shot)
  screen?: string; // big screen title
  carSpeed?: number;
  worker?: boolean; // humanoid worker at the car line
  workerPose?: Pose;
  arms?: number; // assembly arms active 0..1
  gantry?: boolean;
  eggs?: number; // egg test table state 0..3
  tether?: boolean;
  wheeled?: number; // wheeled robot progress 0..1
  noArms?: boolean;
};

const W = 22, ZB = -26, ZF = 12, H = 11;

const HallShell: React.FC<{ lights: number; f: number; a: Assets }> = ({ lights, f, a }) => {
  const floor = useMemo(() => {
    const t = concreteTex().clone();
    t.needsUpdate = true;
    t.repeat.set(11, 10);
    return t;
  }, []);
  const clad = useMemo(() => {
    const t = claddingTex().clone();
    t.needsUpdate = true;
    t.repeat.set(10, 3);
    return t;
  }, []);
  const L = lights;
  return (
    <group>
      <fog attach="fog" args={["#0d1118", 26, 70]} />
      <ambientLight intensity={0.08 + 0.12 * L} />
      <hemisphereLight args={["#cfe3ff", "#2a241c", 0.15 + 0.5 * L]} />
      <directionalLight position={[8, 18, 10]} intensity={0.4 + 1.4 * L} color="#fff2e0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={22} shadow-camera-bottom={-22} shadow-bias={-0.0004} />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (ZB + ZF) / 2]} receiveShadow userData={{ noGuard: true }}>
        <planeGeometry args={[W * 2, ZF - ZB]} />
        <meshStandardMaterial map={floor} roughness={0.42} metalness={0.15} envMapIntensity={0.5} />
      </mesh>
      {/* safety lanes around the bays */}
      {[[0, 0, 7.2, 7.2], [13, -1, 7.8, 7.8], [0, -16, 42, 5.2]].map(([x, z, w, d], k) => (
        <group key={k} position={[x, 0.006, z]}>
          {[[0, d / 2, w, 0.12], [0, -d / 2, w, 0.12], [w / 2, 0, 0.12, d], [-w / 2, 0, 0.12, d]].map(([px, pz, sw, sd], j) => (
            <mesh key={j} position={[px, 0, pz]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[sw, sd]} />
              <meshStandardMaterial color="#e5b80b" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      {/* walls */}
      <mesh position={[0, H / 2, ZB]} userData={{ noGuard: true }}>
        <planeGeometry args={[W * 2, H]} />
        <meshStandardMaterial map={clad} roughness={0.6} metalness={0.5} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * W, H / 2, (ZB + ZF) / 2]} rotation={[0, -s * Math.PI / 2, 0]} userData={{ noGuard: true }}>
          <planeGeometry args={[ZF - ZB, H]} />
          <meshStandardMaterial map={clad} roughness={0.6} metalness={0.5} />
        </mesh>
      ))}
      {/* clerestory windows on the back wall */}
      <mesh position={[0, 8.6, ZB + 0.05]}>
        <planeGeometry args={[W * 2 - 2, 1.6]} />
        <meshStandardMaterial color="#0b1220" emissive="#9cc8ff" emissiveIntensity={0.35 + 0.5 * L} />
      </mesh>
      {Array.from({ length: 22 }, (_, k) => (
        <mesh key={k} position={[-W + 1 + k * 2, 8.6, ZB + 0.08]}>
          <boxGeometry args={[0.08, 1.7, 0.06]} />
          {metal("#2b313c", { m: 0.7 })}
        </mesh>
      ))}
      {/* columns (I-beams) */}
      {[-15, 15].map((x) =>
        [-24, -16, -8, 0, 8].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            {[-0.16, 0.16].map((dz) => (
              <mesh key={dz} position={[0, H / 2, dz]} castShadow>
                <boxGeometry args={[0.42, H, 0.04]} />
                {metal("#3d4655", { m: 0.75 })}
              </mesh>
            ))}
            <mesh position={[0, H / 2, 0]}>
              <boxGeometry args={[0.04, H, 0.32]} />
              {metal("#3d4655", { m: 0.75 })}
            </mesh>
            <mesh position={[0, 0.6, 0.2]}>
              <boxGeometry args={[0.44, 1.2, 0.02]} />
              <meshStandardMaterial color="#e5b80b" roughness={0.6} />
            </mesh>
          </group>
        )),
      )}
      {/* roof trusses + skylights */}
      {Array.from({ length: 7 }, (_, k) => {
        const z = ZB + 3 + k * 6;
        return (
          <group key={k} position={[0, H, z]}>
            <mesh>
              <boxGeometry args={[W * 2, 0.3, 0.25]} />
              {metal("#2f3744", { m: 0.75 })}
            </mesh>
            <mesh position={[0, -1.1, 0]}>
              <boxGeometry args={[W * 2, 0.14, 0.14]} />
              {metal("#2f3744", { m: 0.75 })}
            </mesh>
            {Array.from({ length: 22 }, (_, j) => (
              <mesh key={j} position={[-W + 1 + j * 2, -0.55, 0]} rotation={[0, 0, j % 2 ? 0.7 : -0.7]}>
                <boxGeometry args={[0.08, 1.4, 0.08]} />
                {metal("#2f3744", { m: 0.75 })}
              </mesh>
            ))}
            <mesh position={[0, 0.2, 3]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[W * 2, 2.2]} />
              <meshStandardMaterial color="#0b1220" emissive="#bcd7ff" emissiveIntensity={0.2 + 0.6 * L} side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}
      {/* hanging lamps (switch on in sequence) */}
      {[-10, -4, 4, 10].map((x, i) =>
        [-20, -12, -4, 4].map((z, j) => {
          const on = Math.max(0, Math.min(1, L * 16 - (i + j * 4)));
          return (
            <group key={`${x}${z}`} position={[x, H - 0.4, z]}>
              <Model a={a} id="hanging_industrial_lamp" p={[0, 0, 0]} s={1.3} />
              <mesh position={[0, -1.72, 0]}>
                <sphereGeometry args={[0.13, 14, 10]} />
                {neon("#fff1d6", 0.2 + 2.2 * on)}
              </mesh>
            </group>
          );
        }),
      )}
      {L > 0.05 && [[-4, -4], [4, -4], [-10, -12], [10, -12], [4, 4], [-4, 4]].map(([x, z], k) => <pointLight key={k} position={[x, 8.6, z]} intensity={14 * L} distance={18} decay={1.6} color="#ffe9c7" />)}
      {/* overhead crane */}
      <Model a={a} id="overhead_crane" p={[-8, 9.6, 6 + Math.sin(f * 0.004) * 1.5]} s={1.0} />
      {/* wall dressing */}
      <Model a={a} id="modular_industrial_pipes_01" p={[-21.6, 4, -10]} r={[0, Math.PI / 2, 0]} s={1.6} />
      <Model a={a} id="power_box_01" p={[-21.7, 1.5, -2]} r={[0, Math.PI / 2, 0]} s={1.4} />
      <Model a={a} id="korean_fire_extinguisher_01" p={[-14.6, 0, 1]} s={1} />
      <Model a={a} id="security_camera_01" p={[-21.6, 6.5, 4]} r={[0, Math.PI / 2, 0]} s={1.5} />
      {/* big hall signage */}
      <mesh position={[0, 6.2, ZB + 0.12]}>
        <planeGeometry args={[9, 1.2]} />
        <meshBasicMaterial map={uiScreenTex("R-01 · HUMANOID LAB", "#38bdf8", 3)} toneMapped={false} color="#9a9a9a" />
      </mesh>
    </group>
  );
};

const AssemblyBay: React.FC<{ f: number; a: Assets; st: HallState }> = ({ f, a, st }) => {
  const arms = st.arms ?? 0;
  return (
    <group>
      {/* turntable platform */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.4, 2.5, 0.16, 64]} />
        {metal("#2a303b", { m: 0.7, rep: 2 })}
      </mesh>
      <mesh position={[0, 0.165, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.25, 2.32, 96]} />
        <meshBasicMaterial color="#38bdf8" toneMapped={false} />
      </mesh>
      {Array.from({ length: 24 }, (_, k) => (
        <mesh key={k} position={[Math.cos((k / 24) * Math.PI * 2) * 2.05, 0.17, Math.sin((k / 24) * Math.PI * 2) * 2.05]}>
          <cylinderGeometry args={[0.025, 0.025, 0.02, 8]} />
          {metal("#a7adb7", { m: 1 })}
        </mesh>
      ))}
      {/* gantry with hoist */}
      {st.gantry !== false && (
        <group>
          {[-1.7, 1.7].map((x) => (
            <group key={x} position={[x, 0, -0.9]}>
              <mesh position={[0, 1.9, 0]} geometry={roundedBoxGeo(0.18, 3.8, 0.18, 0.02)} castShadow>
                {metal("#e5b80b", { m: 0.4, r: 0.5 })}
              </mesh>
              <mesh position={[0, 0.03, 0]}>
                <boxGeometry args={[0.5, 0.06, 0.5]} />
                {metal("#2a303b")}
              </mesh>
            </group>
          ))}
          <mesh position={[0, 3.85, -0.9]} geometry={roundedBoxGeo(3.6, 0.22, 0.22, 0.02)} castShadow>
            {metal("#e5b80b", { m: 0.4, r: 0.5 })}
          </mesh>
          <mesh position={[0, 3.62, -0.9]}>
            <boxGeometry args={[0.36, 0.26, 0.3]} />
            {metal("#1f2937")}
          </mesh>
          <mesh position={[0, 2.95, -0.75]} rotation={[0.18, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 1.3, 6]} />
            <meshStandardMaterial color="#111" />
          </mesh>
        </group>
      )}
      {/* four assembly arms */}
      {!st.noArms && [[-2.3, -1.4], [2.3, -1.4], [-2.2, 1.5], [2.2, 1.5]].map(([x, z], k) => {
        const tx = x * 0.12 + Math.sin(f * 0.03 + k) * 0.08 * arms;
        const ty = 0.9 + k * 0.18 + Math.sin(f * 0.025 + k * 2) * 0.12 * arms;
        return <RobotArm key={k} base={[x, 0, z]} target={[tx, ty, z * 0.12]} f={f + k * 40} color={k % 2 ? "#e2e8f0" : "#f97316"} laser={arms > 0.5 && k < 2 ? 0.6 : 0} />;
      })}
      {/* parts racks */}
      {[-4.4, 4.4].map((x, k) => (
        <group key={x} position={[x, 0, -2.6]}>
          <Model a={a} id="steel_frame_shelves_02" p={[0, 0, 0]} s={1} />
          <Model a={a} id="steel_frame_shelves_02" p={[0.62, 0, 0]} s={1} />
          {[0.35, 0.9, 1.45].map((y, j) => (
            <Model key={j} a={a} id={j % 2 ? "plastic_crate_02" : "cardboard_box_01"} p={[0.3, y, 0]} r={[0, 0.2 * j, 0]} s={0.9} />
          ))}
        </group>
      ))}
      <Model a={a} id="tool_cart" p={[-3.2, 0, 1.9]} r={[0, 0.7, 0]} />
      <Model a={a} id="metal_tool_chest" p={[3.4, 0, 1.6]} r={[0, -0.8, 0]} />
      <Model a={a} id="portable_welding_cart" p={[4.6, 0, 0.2]} r={[0, -1.2, 0]} />
      {/* big screen behind the bay */}
      <group position={[0, 3.0, -3.6]}>
        <mesh geometry={roundedBoxGeo(4.3, 2.5, 0.12, 0.05)}>
          {metal("#111827")}
        </mesh>
        <mesh position={[0, 0, 0.065]}>
          <planeGeometry args={[4.1, 2.3]} />
          <meshBasicMaterial map={uiScreenTex(st.screen ?? "PROJECT R-01", "#38bdf8", Math.floor(f / 6) % 40)} toneMapped={false} color="#8a8a8a" />
        </mesh>
        {[-1.6, 1.6].map((x) => (
          <mesh key={x} position={[x, -1.9, -0.1]}>
            <boxGeometry args={[0.1, 1.4, 0.1]} />
            {metal("#2a303b")}
          </mesh>
        ))}
      </group>
    </group>
  );
};

const CarLine: React.FC<{ f: number; a: Assets; st: HallState }> = ({ f, st }) => {
  const sp = st.carSpeed ?? 1;
  return (
    <group position={[0, 0, -16]}>
      {/* conveyor bed */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[44, 0.7, 2.6]} />
        {metal("#262b33", { m: 0.6 })}
      </mesh>
      {[-1.25, 1.25].map((z) => (
        <mesh key={z} position={[0, 0.74, z]}>
          <boxGeometry args={[44, 0.08, 0.14]} />
          <meshStandardMaterial color="#e5b80b" roughness={0.5} />
        </mesh>
      ))}
      {Array.from({ length: 30 }, (_, k) => (
        <mesh key={k} position={[-21.5 + k * 1.5, 0.72, 0]}>
          <boxGeometry args={[0.06, 0.04, 2.3]} />
          {metal("#4b5563")}
        </mesh>
      ))}
      {/* car bodies (primer grey, some painted) */}
      {Array.from({ length: 8 }, (_, k) => {
        const x = ((k * 5.8 + f * 0.012 * sp) % 46) - 23;
        const painted = k % 3 === 0;
        return <Car key={k} p={[x, 0.76, 0]} r={0} s={2.6} c={painted ? "#1e3a8a" : "#9aa3ad"} f={0} noWheels={k % 2 === 0} />;
      })}
      {/* welding arms on both sides */}
      {[-14, -7, 0, 7, 14].map((x, k) =>
        [-1, 1].map((sd) => {
          const tx = x + Math.sin(f * 0.04 + k + sd) * 0.6;
          return (
            <group key={`${x}${sd}`}>
              <RobotArm base={[x, 0, sd * 2.6]} target={[tx, 1.6 + Math.sin(f * 0.05 + k) * 0.25, sd * 0.9]} f={f + k * 13} color="#f97316" laser={0} />
              {(Math.floor(f / 7) + k) % 3 === 0 && (
                <group position={[tx, 1.55, sd * 0.85]}>
                  <Glow c="#fde68a" s={0.6} o={0.8} />
                  {Array.from({ length: 6 }, (_, j) => {
                    const t = ((f * 0.08 + j / 6) % 1);
                    return (
                      <mesh key={j} position={[Math.cos(j * 2.3) * t * 0.5, -t * t * 0.8, Math.sin(j * 2.3) * t * 0.5]}>
                        <sphereGeometry args={[0.012, 6, 4]} />
                        {neon("#fbbf24", 4)}
                      </mesh>
                    );
                  })}
                </group>
              )}
            </group>
          );
        }),
      )}
      {/* humanoid worker station */}
      {st.worker !== false && (
        <group position={[3.2, 0, 2.3]} rotation={[0, Math.PI, 0]}>
          <R01 pose={st.workerPose ?? reachPose(0.55 + 0.45 * Math.sin(f * 0.03), 0.8)} f={f} v={{ ...LOOKS.optimus, label: "" }} />
          <mesh position={[0.25, 0.95, 0.55]} rotation={[0.2, 0, 0]} castShadow>
            <boxGeometry args={[0.7, 0.45, 0.02]} />
            {metal("#9aa3ad", { m: 0.8 })}
          </mesh>
        </group>
      )}
      <pointLight position={[3, 3.5, 2]} intensity={6} distance={9} decay={1.6} color="#ffe2b8" />
    </group>
  );
};

const TestChamber: React.FC<{ f: number; st: HallState }> = ({ f, st }) => {
  const grid = useMemo(() => {
    const t = gridGlowTex("#38bdf8", "#071019").clone();
    t.needsUpdate = true;
    t.repeat.set(7, 7);
    return t;
  }, []);
  return (
    <group position={[13, 0, -1]}>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[7, 7]} />
        <meshStandardMaterial map={grid} emissiveMap={grid} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.35} metalness={0.3} />
      </mesh>
      {/* glass walls + aluminium frame (front open) */}
      {[[0, -3.5, 7, 0], [-3.5, 0, 7, Math.PI / 2], [3.5, 0, 7, Math.PI / 2]].map(([x, z, w, r], k) => (
        <group key={k} position={[x, 1.6, z]} rotation={[0, r, 0]}>
          <mesh>
            <planeGeometry args={[w, 3.2]} />
            <meshPhysicalMaterial color="#bfe3ff" transparent opacity={0.08} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {[-w / 2, -w / 6, w / 6, w / 2].map((px) => (
            <mesh key={px} position={[px, 0, 0]}>
              <boxGeometry args={[0.06, 3.2, 0.06]} />
              {metal("#cbd5e1", { m: 0.9, r: 0.25 })}
            </mesh>
          ))}
          <mesh position={[0, 1.6, 0]}>
            <boxGeometry args={[w, 0.06, 0.06]} />
            {metal("#cbd5e1", { m: 0.9, r: 0.25 })}
          </mesh>
        </group>
      ))}
      {/* mocap cameras on poles */}
      {[[-3.3, -3.3], [3.3, -3.3], [-3.3, 3.2], [3.3, 3.2]].map(([x, z], k) => (
        <group key={k} position={[x, 0, z]}>
          <mesh position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 2.8, 10]} />
            {metal("#1f2937")}
          </mesh>
          <group position={[0, 2.85, 0]} rotation={[0, Math.atan2(-x, -z), 0]}>
            <mesh>
              <boxGeometry args={[0.16, 0.12, 0.2]} />
              {metal("#111827")}
            </mesh>
            <mesh position={[0, 0, 0.105]}>
              <torusGeometry args={[0.045, 0.012, 8, 24]} />
              {neon("#ef4444", 1.5 + Math.sin(f * 0.3 + k))}
            </mesh>
          </group>
        </group>
      ))}
      {/* tether gantry */}
      {st.tether !== false && (
        <group>
          {[-3.1, 3.1].map((x) => (
            <mesh key={x} position={[x, 1.75, -0.4]}>
              <boxGeometry args={[0.12, 3.5, 0.12]} />
              {metal("#e5b80b", { m: 0.4, r: 0.5 })}
            </mesh>
          ))}
          <mesh position={[0, 3.5, -0.4]}>
            <boxGeometry args={[6.3, 0.14, 0.14]} />
            {metal("#e5b80b", { m: 0.4, r: 0.5 })}
          </mesh>
        </group>
      )}
      {/* stairs + ramp */}
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[2.2, 0.08 + k * 0.08, -2.2 + k * 0.32]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.16 + k * 0.16, 0.32]} />
          {metal("#334155", { m: 0.5 })}
        </mesh>
      ))}
      <mesh position={[-2.2, 0.2, -2.0]} rotation={[0.18, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.06, 2.2]} />
        {metal("#334155", { m: 0.5 })}
      </mesh>
      {/* egg test table */}
      <group position={[-1.6, 0, 1.5]}>
        <mesh position={[0, 0.85, 0]} geometry={roundedBoxGeo(1.0, 0.05, 0.6, 0.02)} castShadow>
          {metal("#d1d5db", { m: 0.6 })}
        </mesh>
        {[[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]].map(([x, z], k) => (
          <mesh key={k} position={[x, 0.42, z]}>
            <boxGeometry args={[0.04, 0.84, 0.04]} />
            {metal("#4b5563")}
          </mesh>
        ))}
        {[-0.25, 0, 0.25].map((x, k) => <Egg key={k} p={[x, 0.905, 0.05]} cracked={(st.eggs ?? 0) >= 2 && k === 1} />)}
      </group>
      <pointLight position={[0, 3.2, 1]} intensity={7} distance={9} decay={1.6} color="#e0f2fe" />
    </group>
  );
};

/** Simple wheeled mobile robot (for the "wheels vs legs" shot). */
export const WheelBot: React.FC<{ p: V3; r?: number; f: number }> = ({ p, r = 0, f }) => (
  <group position={p} rotation={[0, r, 0]}>
    <mesh position={[0, 0.22, 0]} geometry={roundedBoxGeo(0.9, 0.3, 0.65, 0.08)} castShadow>
      <meshPhysicalMaterial color="#f1f5f9" roughness={0.3} clearcoat={1} />
    </mesh>
    <mesh position={[0, 0.39, 0]} geometry={roundedBoxGeo(0.7, 0.04, 0.5, 0.02)}>
      {metal("#1f2937")}
    </mesh>
    <mesh position={[0, 0.25, 0.33]}>
      <boxGeometry args={[0.5, 0.04, 0.01]} />
      {neon("#38bdf8", 1.4)}
    </mesh>
    {[[-0.32, 0.3], [0.32, 0.3], [-0.32, -0.3], [0.32, -0.3]].map(([x, z], k) => (
      <mesh key={k} position={[x, 0.09, z]} rotation={[f * 0.2, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.09, 0.09, 0.06, 20]} />
        <meshStandardMaterial color="#0b0d12" roughness={0.9} />
      </mesh>
    ))}
  </group>
);

const Workshop: React.FC<{ f: number; a: Assets; st: HallState }> = ({ f, a, st }) => (
  <group position={[-12, 0, -2]}>
    <Model a={a} id="metal_office_desk" p={[0, 0, -2.4]} />
    <Model a={a} id="drill_press_01" p={[-2.2, 0, -2.4]} />
    <Model a={a} id="industrial_storage_cart" p={[2.6, 0, -2.2]} r={[0, -0.3, 0]} />
    <Model a={a} id="hand_truck" p={[-3.2, 0, 0.5]} r={[0, 0.8, 0]} />
    <Model a={a} id="wooden_crate_01" p={[3.2, 0, 1.4]} r={[0, 0.3, 0]} />
    <Model a={a} id="wooden_crate_01" p={[3.25, 0.35, 1.4]} r={[0, 0.1, 0]} />
    {/* stairs used in "wheels vs legs" */}
    {[0, 1, 2, 3].map((k) => (
      <mesh key={k} position={[1.6, 0.09 + k * 0.09, 1.2 - k * 0.3]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.18 + k * 0.18, 0.3]} />
        {metal("#3f4652", { m: 0.5 })}
      </mesh>
    ))}
    <WheelBot p={[-1.2 + (st.wheeled ?? 0) * 2.2, 0, 1.4]} r={Math.PI / 2} f={f} />
  </group>
);

export const HallZone: React.FC<{ a: Assets; f: number; st: HallState; parts?: ("bay" | "carline" | "test" | "workshop")[] }> = ({ a, f, st, parts = ["bay", "carline", "test", "workshop"] }) => (
  <group>
    <HallShell lights={st.lights ?? 1} f={f} a={a} />
    {parts.includes("bay") && <AssemblyBay f={f} a={a} st={st} />}
    {parts.includes("carline") && <CarLine f={f} a={a} st={st} />}
    {parts.includes("test") && <TestChamber f={f} st={st} />}
    {parts.includes("workshop") && <Workshop f={f} a={a} st={st} />}
  </group>
);

export { idlePose, walkPose };

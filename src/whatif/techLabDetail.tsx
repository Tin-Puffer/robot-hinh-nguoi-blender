/**
 * High-detail add-ons for the `lab` world: a heavier post chain (GTAO ambient
 * occlusion, bloom, depth of field, SMAA), procedural surface maps, a mirror
 * floor, robot arms with IK, drones, cable bundles, catwalk and ceiling truss.
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { Box, Glow, RBox, canvasTex, mat, neon, type V3 } from "./techKit";

// ------------------------------------------------------------- post chain ----
export const LabPostFX: React.FC<{ focus: number; aperture?: number; bloom?: number; threshold?: number; hdr?: THREE.Texture; envIntensity?: number }> = ({ focus, aperture = 0.0005, bloom = 0.6, threshold = 1.4, hdr, envIntensity = 0.35 }) => {
  const { gl, scene, camera, size } = useThree();
  const chain = useMemo(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 0.92;
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = hdr ? pmrem.fromEquirectangular(hdr).texture : pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    (scene as any).environmentIntensity = envIntensity;
    pmrem.dispose();
    const c = new EffectComposer(gl);
    c.setPixelRatio(1);
    c.setSize(size.width, size.height);
    c.addPass(new RenderPass(scene, camera));
    const ao = new GTAOPass(scene, camera, size.width, size.height);
    ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.5, thickness: 1.2, scale: 1.4, samples: 16 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    ao.blendIntensity = 1.0;
    // GTAO's depth/normal prepass must skip see-through things (light cones, glass,
    // halos, wireframes): otherwise they occlude like solid walls and leave black slabs.
    const aoAny = ao as any;
    aoAny.overrideVisibility = function () {
      const cache = this._visibilityCache;
      this.scene.traverse((o: any) => {
        cache.set(o, o.visible);
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (o.isPoints || o.isLine || o.isSprite || (m && (m.transparent || m.depthWrite === false || m.wireframe || m.blending === THREE.AdditiveBlending))) o.visible = false;
      });
    };
    c.addPass(ao);
    c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), bloom, 0.5, threshold));
    const dof = new BokehPass(scene, camera, { focus, aperture, maxblur: 0.007 });
    c.addPass(dof);
    c.addPass(new OutputPass());
    c.addPass(new SMAAPass(size.width, size.height));
    return { c, dof };
  }, [gl, scene, camera, size.width, size.height, hdr]);
  (chain.dof.uniforms as any).focus.value = focus;
  (chain.dof.uniforms as any).aperture.value = aperture;
  useFrame(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.userData.shadow === undefined) {
        const mt = m.material as THREE.Material;
        const solid = !(mt as any).transparent && (mt as THREE.MeshStandardMaterial).isMeshStandardMaterial;
        m.castShadow = solid && !m.userData.noCast;
        m.receiveShadow = solid || !!m.userData.receive;
        m.userData.shadow = true;
      }
    });
    chain.c.render();
  }, 1);
  return null;
};

// ------------------------------------------------------- surface maps --------
/** Grayscale bump map: panel seams, rivets and fine scratches. */
export const panelBump = (rep = 1) => {
  const t = canvasTex(`panelbump`, (g, w, h) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 600; k++) {
      g.strokeStyle = `rgba(${random(`sc${k}`) < 0.5 ? "255,255,255" : "0,0,0"},0.10)`;
      g.lineWidth = 1;
      const x = random(`sx${k}`) * w, y = random(`sy${k}`) * h, a = random(`sa${k}`) * 0.5 - 0.25;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40);
      g.stroke();
    }
    g.fillStyle = "#2a2a2a";
    [0, h / 2].forEach((y) => g.fillRect(0, y, w, 5));
    [0, w / 3, (2 * w) / 3].forEach((x) => g.fillRect(x, 0, 5, h));
    g.fillStyle = "#d8d8d8";
    for (let y = 16; y < h; y += h / 2)
      for (let x = 18; x < w; x += w / 3) {
        [[0, 0], [w / 3 - 36, 0], [0, h / 2 - 32], [w / 3 - 36, h / 2 - 32]].forEach(([dx, dy]) => {
          g.beginPath();
          g.arc(x + dx, y + dy, 5, 0, Math.PI * 2);
          g.fill();
        });
      }
  }, 512, 512, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const c = t.clone();
  c.needsUpdate = true;
  c.repeat.set(rep, rep);
  return c;
};

/** Brushed-metal roughness variation. */
export const brushedRough = () => {
  const t = canvasTex("brushed", (g, w, h) => {
    g.fillStyle = "#6e6e6e";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      g.fillStyle = `rgba(${random(`br${y}`) < 0.5 ? "255,255,255" : "0,0,0"},${0.05 + random(`ba${y}`) * 0.12})`;
      g.fillRect(0, y, w, 1);
    }
  }, 256, 256, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** Detailed metal material: bump seams + brushed roughness. */
export const metal = (color: string, opts: { rep?: number; m?: number; r?: number; bump?: number } = {}) => (
  <meshStandardMaterial color={color} metalness={opts.m ?? 0.8} roughness={opts.r ?? 0.35} roughnessMap={brushedRough()} bumpMap={panelBump(opts.rep ?? 1)} bumpScale={opts.bump ?? 1.2} />
);

export const floorBump = () => {
  const t = canvasTex("labfloorbump", (g, w, h) => {
    g.fillStyle = "#909090";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#202020";
    g.fillRect(0, 0, w, 6);
    g.fillRect(0, 0, 6, h);
    g.fillRect(w / 2, 0, 3, h);
    g.fillRect(0, h / 2, w, 3);
    // grate in one quadrant
    for (let k = 0; k < 10; k++) g.fillRect(w / 2 + 14, h / 2 + 14 + k * 11, w / 2 - 28, 5);
    g.fillStyle = "#e0e0e0";
    [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]].forEach(([x, y]) => {
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
    });
  }, 256, 256, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(24, 24);
  return t;
};

/** Mirror under a semi-transparent floor → crisp but subtle reflections. */
export const MirrorFloor: React.FC<{ r?: number }> = ({ r = 17 }) => {
  const { size } = useThree();
  const refl = useMemo(() => {
    const m = new Reflector(new THREE.CircleGeometry(r, 64), { color: new THREE.Color("#8a8f99"), textureWidth: size.width / 2, textureHeight: size.height / 2, clipBias: 0.003 });
    m.rotation.x = -Math.PI / 2;
    m.position.y = -0.002;
    m.userData.shadow = true;
    return m;
  }, [r, size.width, size.height]);
  return <primitive object={refl} />;
};

// ----------------------------------------------------------- robot arm -------
/**
 * Six-part industrial arm solved with 2-link IK so the emitter head really
 * reaches `target` (world coords); `base` is on the floor.
 */
export const RobotArm: React.FC<{ base: V3; target: V3; f: number; color: string; laser: number; aim?: V3 }> = ({ base, target, f, color, laser, aim }) => {
  const h0 = 0.95, L1 = 1.25, L2 = 1.05, tool = 0.32;
  const dx = target[0] - base[0], dz = target[2] - base[2];
  const yaw = Math.atan2(dx, dz);
  const r = Math.max(0.2, Math.hypot(dx, dz) - tool * 0.2);
  const z = target[1] - base[1] - h0;
  const D = Math.min(L1 + L2 - 0.01, Math.hypot(r, z));
  const a2 = Math.acos(Math.max(-1, Math.min(1, (D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2))));
  const a1 = Math.atan2(r, z) - Math.atan2(L2 * Math.sin(a2), L1 + L2 * Math.cos(a2));
  // world tip for the beam
  const tipR = L1 * Math.sin(a1) + (L2 + tool) * Math.sin(a1 + a2);
  const tipY = base[1] + h0 + L1 * Math.cos(a1) + (L2 + tool) * Math.cos(a1 + a2);
  const tip: V3 = [base[0] + Math.sin(yaw) * tipR, tipY, base[2] + Math.cos(yaw) * tipR];
  const aimP = aim ?? target;
  const bv = new THREE.Vector3(aimP[0] - tip[0], aimP[1] - tip[1], aimP[2] - tip[2]);
  const bl = bv.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), bv.clone().normalize());
  const steel = "#8b94a3";
  return (
    <group>
      <group position={base}>
        {/* base: plinth, turntable, LED ring, bolts */}
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.42, 0.48, 0.16, 24]} />
          {metal("#1f2533")}
        </mesh>
        {Array.from({ length: 8 }, (_, k) => (
          <mesh key={k} position={[Math.cos((k / 8) * Math.PI * 2) * 0.4, 0.165, Math.sin((k / 8) * Math.PI * 2) * 0.4]}>
            <cylinderGeometry args={[0.025, 0.025, 0.02, 6]} />
            {mat("#9ca3af", { metalness: 0.9, roughness: 0.2 })}
          </mesh>
        ))}
        <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.3, 0.012, 6, 40]} />
          {neon(color, 2.4)}
        </mesh>
        <group rotation={[0, yaw, 0]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.24, 0.3, 0.55, 20]} />
            {metal(steel, { m: 0.6, r: 0.3 })}
          </mesh>
          <Box p={[0, 0.45, -0.27]} s={[0.18, 0.3, 0.06]} c="#111827" />
          <mesh position={[0, 0.5, -0.305]}>
            <planeGeometry args={[0.12, 0.05]} />
            {neon(color, 2)}
          </mesh>
          {/* shoulder */}
          <group position={[0, h0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.2, 0.2, 0.46, 20]} />
              {metal("#2b3447")}
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.235, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.13, 0.13, 0.02, 20]} />
                {neon(color, 1.5)}
              </mesh>
            ))}
            <group rotation={[a1, 0, 0]}>
              {/* upper arm */}
              <RBox p={[0, L1 / 2, 0]} s={[0.24, L1, 0.22]} c={steel} rad={0.08} m={0.6} ro={0.42} />
              <Box p={[0.125, L1 / 2, 0]} s={[0.012, L1 * 0.7, 0.08]} c={color} e={color} ei={1.2} />
              <mesh position={[-0.13, L1 / 2, 0.06]}>
                <capsuleGeometry args={[0.02, L1 * 0.75, 4, 8]} />
                {mat("#111827", { roughness: 0.6 })}
              </mesh>
              {/* elbow */}
              <group position={[0, L1, 0]}>
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.16, 0.16, 0.36, 20]} />
                  {metal("#2b3447")}
                </mesh>
                <group rotation={[a2, 0, 0]}>
                  <RBox p={[0, L2 / 2, 0]} s={[0.18, L2, 0.17]} c={steel} rad={0.07} m={0.6} ro={0.42} />
                  <Box p={[0.095, L2 / 2, 0]} s={[0.01, L2 * 0.6, 0.06]} c={color} e={color} ei={1.2} />
                  {/* wrist + emitter head */}
                  <group position={[0, L2, 0]} rotation={[0, f * 0.05, 0]}>
                    <mesh>
                      <cylinderGeometry args={[0.11, 0.13, 0.12, 16]} />
                      {metal("#2b3447")}
                    </mesh>
                    <mesh position={[0, 0.15, 0]}>
                      <cylinderGeometry args={[0.07, 0.1, 0.2, 16]} />
                      {metal("#e5e7eb", { m: 0.9, r: 0.15 })}
                    </mesh>
                    <mesh position={[0, 0.27, 0]}>
                      <sphereGeometry args={[0.05, 14, 14]} />
                      {neon(color, 2 + laser * 4)}
                    </mesh>
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
      {laser > 0.01 && (
        <group position={tip} quaternion={q}>
          <mesh position={[0, bl / 2, 0]}>
            <cylinderGeometry args={[0.008, 0.008, bl, 6]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} transparent opacity={laser} />
          </mesh>
          <mesh position={[0, bl / 2, 0]}>
            <cylinderGeometry args={[0.03, 0.03, bl, 8, 1, true]} />
            <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.35 * laser} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <Glow p={[0, bl, 0]} c={color} s={0.45 * laser} o={0.9} />
          {Array.from({ length: 6 }, (_, k) => {
            const tt = (f * 0.08 + k / 6) % 1;
            return (
              <mesh key={k} position={[Math.sin(k * 2.1) * tt * 0.25, bl - tt * 0.15, Math.cos(k * 2.1) * tt * 0.25]}>
                <sphereGeometry args={[0.012 * (1 - tt) + 0.003, 6, 6]} />
                {neon("#fff7ed", 4)}
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
};

// ---------------------------------------------------------------- drone ------
export const Drone: React.FC<{ p: V3; f: number; color: string; card?: THREE.Texture; yaw?: number }> = ({ p, f, color, card, yaw = 0 }) => (
  <group position={p} rotation={[Math.sin(f * 0.07) * 0.06, yaw, Math.cos(f * 0.05) * 0.06]}>
    <RBox s={[0.26, 0.08, 0.26]} c="#e5e7eb" rad={0.035} m={0.3} ro={0.35} />
    <Box p={[0, 0.045, 0]} s={[0.12, 0.02, 0.12]} c="#111827" />
    <mesh position={[0, -0.02, 0.135]}>
      <sphereGeometry args={[0.025, 10, 10]} />
      {neon(color, 3)}
    </mesh>
    {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz], k) => (
      <group key={k} position={[sx * 0.2, 0.02, sz * 0.2]}>
        <Box p={[-sx * 0.08, -0.01, -sz * 0.08]} s={[0.2, 0.025, 0.03]} r={[0, sx * sz * Math.PI / 4, 0]} c="#374151" />
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.025, 0.03, 0.05, 10]} />
          {mat("#1f2937")}
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[0, f * 1.7 + k, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.004, 24]} />
          <meshBasicMaterial color="#cbd5e1" transparent opacity={0.25} depthWrite={false} />
        </mesh>
      </group>
    ))}
    {card && (
      <group position={[0, -0.3, 0]}>
        <mesh>
          <planeGeometry args={[0.34, 0.4]} />
          <meshStandardMaterial map={card} emissiveMap={card} emissive="#ffffff" emissiveIntensity={0.6} side={THREE.DoubleSide} />
        </mesh>
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} position={[x, 0.22, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.1, 4]} />
            {mat("#9ca3af")}
          </mesh>
        ))}
      </group>
    )}
  </group>
);

// ------------------------------------------------------------- cables --------
/** Sagging cable bundle between two points. */
export const Cable: React.FC<{ a: V3; b: V3; sag?: number; r?: number; c?: string; n?: number }> = ({ a, b, sag = 0.8, r = 0.035, c = "#111827", n = 3 }) => {
  const geos = useMemo(
    () =>
      Array.from({ length: n }, (_, k) => {
        const off = (k - (n - 1) / 2) * r * 2.2;
        const pts = Array.from({ length: 12 }, (_, i) => {
          const t = i / 11;
          return new THREE.Vector3(a[0] + (b[0] - a[0]) * t + off, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * (sag + k * 0.05), a[2] + (b[2] - a[2]) * t + off * 0.5);
        });
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 8, false);
      }),
    [JSON.stringify([a, b, sag, r, n])],
  );
  return (
    <>
      {geos.map((g, k) => (
        <mesh key={k} geometry={g}>
          {mat(k === 1 ? "#7f1d1d" : c, { roughness: 0.55 })}
        </mesh>
      ))}
    </>
  );
};

// ------------------------------------------------------- architecture --------
/** Upper catwalk ring with grated floor, railings and lamps. */
export const Catwalk: React.FC<{ r?: number; y?: number; accent: string }> = ({ r = 12.5, y = 4.6, accent }) => {
  const grate = useMemo(() => {
    const t = canvasTex("grate", (g, w, h) => {
      g.fillStyle = "#1b2130";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#05070d";
      for (let k = 0; k < 16; k++) g.fillRect(k * 16 + 4, 0, 8, h);
    }, 256, 64);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(60, 1);
    return t;
  }, []);
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[r, r + 1.6, 96, 1]} />
        <meshStandardMaterial map={grate} metalness={0.7} roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r, 0.08, 6, 96]} />
        {metal("#2b3447")}
      </mesh>
      <mesh position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r - 0.02, 0.015, 4, 96]} />
        {neon(accent, 1.6)}
      </mesh>
      {[0.55, 1.05].map((h) => (
        <mesh key={h} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r + 0.05, 0.03, 6, 96]} />
          {mat("#94a3b8", { metalness: 0.9, roughness: 0.25 })}
        </mesh>
      ))}
      {Array.from({ length: 48 }, (_, k) => {
        const a = (k / 48) * Math.PI * 2;
        return (
          <group key={k} position={[Math.cos(a) * (r + 0.05), 0, Math.sin(a) * (r + 0.05)]}>
            <mesh position={[0, 0.53, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 1.06, 6]} />
              {mat("#94a3b8", { metalness: 0.9, roughness: 0.25 })}
            </mesh>
            {k % 6 === 0 && (
              <mesh position={[0, -0.6, 0]} rotation={[0, -a, 0]}>
                <boxGeometry args={[0.1, 1.2, 0.1]} />
                {mat("#2b3447", { metalness: 0.8 })}
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};

/** Lattice ceiling truss: two rings joined by diagonal struts, with hanging lamps. */
export const Truss: React.FC<{ r?: number; y?: number }> = ({ r = 7, y = 9 }) => (
  <group position={[0, y, 0]}>
    {[0, -0.6].map((h) =>
      [r - 0.25, r + 0.25].map((rr) => (
        <mesh key={`${h}${rr}`} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[rr, 0.05, 6, 96]} />
          {mat("#3b4458", { metalness: 0.85, roughness: 0.3 })}
        </mesh>
      )),
    )}
    {Array.from({ length: 36 }, (_, k) => {
      const a = (k / 36) * Math.PI * 2;
      const a2 = ((k + 0.5) / 36) * Math.PI * 2;
      const p1 = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
      const p2 = new THREE.Vector3(Math.cos(a2) * r, -0.6, Math.sin(a2) * r);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const dir = p2.clone().sub(p1);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      return (
        <mesh key={k} position={mid} quaternion={q}>
          <cylinderGeometry args={[0.025, 0.025, dir.length(), 5]} />
          {mat("#3b4458", { metalness: 0.85, roughness: 0.3 })}
        </mesh>
      );
    })}
    {Array.from({ length: 12 }, (_, k) => {
      const a = (k / 12) * Math.PI * 2;
      return (
        <group key={k} position={[Math.cos(a) * r, -0.7, Math.sin(a) * r]} rotation={[0, -a, 0]}>
          <mesh position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 0.3, 12]} />
            {metal("#1f2533")}
          </mesh>
          <mesh position={[0, -0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.18, 20]} />
            {neon("#fff7ed", 3.5)}
          </mesh>
        </group>
      );
    })}
  </group>
);

/** Wall pillars with service panels between the light strips. */
export const WallPillars: React.FC<{ r?: number; accent: string; f: number }> = ({ r = 15.6, accent, f }) => (
  <group>
    {Array.from({ length: 24 }, (_, k) => {
      const a = (k / 24) * Math.PI * 2;
      return (
        <group key={k} position={[Math.cos(a) * r, 0, Math.sin(a) * r]} rotation={[0, -a + Math.PI / 2, 0]}>
          <RBox p={[0, 6, 0]} s={[0.7, 12, 0.6]} c="#1a2030" rad={0.05} m={0.7} ro={0.4} />
          <RBox p={[0, 1.4, 0.32]} s={[0.5, 1.6, 0.08]} c="#262e42" rad={0.03} m={0.7} />
          {[0, 1, 2, 3].map((j) => (
            <mesh key={j} position={[-0.12 + (j % 2) * 0.24, 1.8 - Math.floor(j / 2) * 0.12, 0.37]}>
              <boxGeometry args={[0.08, 0.04, 0.01]} />
              {neon(Math.floor(f / 15 + k + j) % 3 === 0 ? "#22c55e" : accent, 1.6)}
            </mesh>
          ))}
          {Array.from({ length: 5 }, (_, j) => <Box key={j} p={[0, 0.9 + j * 0.12, 0.37]} s={[0.4, 0.03, 0.01]} c="#0b0f19" />)}
        </group>
      );
    })}
  </group>
);

/** Small screen texture with a live line graph. */
export const graphTex = (seed: number, step: number, color: string) =>
  canvasTex(`graph-${seed}-${step}-${color}`, (g, w, h) => {
    g.fillStyle = "#020617";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(148,163,184,0.2)";
    for (let k = 1; k < 4; k++) {
      g.beginPath();
      g.moveTo(0, (k * h) / 4);
      g.lineTo(w, (k * h) / 4);
      g.stroke();
    }
    g.strokeStyle = color;
    g.lineWidth = 4;
    g.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const v = Math.sin((x + step * 8) / 30 + seed) * 0.3 + Math.sin((x + step * 8) / 11 + seed * 2) * 0.15;
      g.lineTo(x, h / 2 + v * h);
    }
    g.stroke();
    g.fillStyle = color;
    g.font = "700 28px monospace";
    g.fillText(`${(60 + Math.sin(step / 3 + seed) * 30).toFixed(1)}%`, 12, 34);
  }, 256, 160);

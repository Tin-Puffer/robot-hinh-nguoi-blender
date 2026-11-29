import React, { useEffect, useMemo } from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Earth3DScene, Theme } from "../types";
import { usePop } from "./anim";

const EARTH_R = 1;
const ATMO_R = 1.14;
const SUN_POS = new THREE.Vector3(-1.1, 4.6, -6);
const SPEED = 0.32; // world units per frame
const LIFETIME = 80; // frames a photon lives after launch
const LAUNCH_EVERY = 2; // frames between photons

const PHOTON_TYPES = [
  { color: "#ef476f", scatter: 0.05 }, // red
  { color: "#ffd166", scatter: 0.2 }, // yellow
  { color: "#52b788", scatter: 0.35 }, // green
  { color: "#4cc9f0", scatter: 0.85 }, // blue
  { color: "#9b5de5", scatter: 0.9 }, // violet
];

// --- Procedural Earth texture, drawn on a 2D canvas -------------------------
const makeEarthTexture = () => {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;
  const ocean = g.createLinearGradient(0, 0, 0, 512);
  ocean.addColorStop(0, "#14407f");
  ocean.addColorStop(0.5, "#1e66c2");
  ocean.addColorStop(1, "#14407f");
  g.fillStyle = ocean;
  g.fillRect(0, 0, 1024, 512);
  // Continents: clusters of overlapping blobs.
  for (let k = 0; k < 9; k++) {
    const cx = random(`cx${k}`) * 1024;
    const cy = 110 + random(`cy${k}`) * 290;
    for (let j = 0; j < 40; j++) {
      const x = cx + (random(`x${k}-${j}`) - 0.5) * 220;
      const y = cy + (random(`y${k}-${j}`) - 0.5) * 140;
      const r = 12 + random(`r${k}-${j}`) * 34;
      g.fillStyle = random(`d${k}-${j}`) > 0.8 ? "#c9b26b" : "#3a9d5d";
      for (const dx of [-1024, 0, 1024]) {
        g.beginPath();
        g.arc(x + dx, y, r, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  // Polar caps.
  g.fillStyle = "#eef4ff";
  g.fillRect(0, 0, 1024, 26);
  g.fillRect(0, 486, 1024, 26);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const makeCloudTexture = () => {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;
  for (let j = 0; j < 110; j++) {
    const x = random(`cl-x${j}`) * 1024;
    const y = 40 + random(`cl-y${j}`) * 430;
    const r = 5 + random(`cl-r${j}`) * 14;
    g.fillStyle = `rgba(255,255,255,${0.12 + random(`cl-a${j}`) * 0.22})`;
    for (const dx of [-1024, 0, 1024]) {
      g.beginPath();
      g.ellipse(x + dx, y, r * 3.5, r, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  return new THREE.CanvasTexture(c);
};

const makeGlowTexture = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
};

// --- Atmosphere glow (fresnel halo) -----------------------------------------
const atmoVertex = `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const atmoFragment = `
  varying vec3 vNormal;
  void main() {
    float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.2);
    gl_FragColor = vec4(0.35, 0.68, 1.0, 1.0) * intensity;
  }
`;

// --- Photon paths, computed analytically from the frame number --------------
type Photon = {
  color: string;
  launch: number;
  dir: THREE.Vector3;
  hitT: number | null; // frames until it enters the atmosphere
  scatterDir: THREE.Vector3 | null;
};

const buildPhotons = (count: number): Photon[] => {
  const toEarth = SUN_POS.clone().negate().normalize();
  // Two vectors perpendicular to the sun→earth line, to aim at the limb.
  const u = new THREE.Vector3().crossVectors(toEarth, new THREE.Vector3(0, 0, 1)).normalize();
  const v = new THREE.Vector3().crossVectors(toEarth, u).normalize();

  return Array.from({ length: count }, (_, i) => {
    const type = PHOTON_TYPES[Math.floor(random(`t${i}`) * PHOTON_TYPES.length)];
    const ang = random(`a${i}`) * Math.PI * 2;
    const b = EARTH_R * 1.02 + random(`b${i}`) * (ATMO_R - EARTH_R * 1.02);
    const target = u.clone().multiplyScalar(Math.cos(ang) * b).add(v.clone().multiplyScalar(Math.sin(ang) * b));
    const dir = target.clone().sub(SUN_POS).normalize();

    // Ray-sphere intersection with the atmosphere.
    const oc = SUN_POS.clone();
    const bq = oc.dot(dir);
    const disc = bq * bq - (oc.lengthSq() - ATMO_R * ATMO_R);
    const dist = disc > 0 ? -bq - Math.sqrt(disc) : null;
    const scatters = dist !== null && random(`s${i}`) < type.scatter;

    let scatterDir: THREE.Vector3 | null = null;
    if (scatters) {
      scatterDir = new THREE.Vector3(
        random(`sx${i}`) - 0.5,
        random(`sy${i}`) - 0.5,
        random(`sz${i}`) - 0.5,
      ).normalize();
      // Push it outward so it never dives into the planet.
      const hit = SUN_POS.clone().add(dir.clone().multiplyScalar(dist!));
      if (scatterDir.dot(hit) < 0) scatterDir.reflect(hit.clone().normalize());
    }

    return {
      color: type.color,
      launch: i * LAUNCH_EVERY,
      dir,
      hitT: scatters ? dist! / SPEED : null,
      scatterDir,
    };
  });
};

const photonPos = (p: Photon, age: number) => {
  if (p.hitT === null || age < p.hitT) {
    return SUN_POS.clone().add(p.dir.clone().multiplyScalar(age * SPEED));
  }
  const hit = SUN_POS.clone().add(p.dir.clone().multiplyScalar(p.hitT * SPEED));
  return hit.add(p.scatterDir!.clone().multiplyScalar((age - p.hitT) * SPEED * 0.8));
};

const Photons: React.FC<{ photons: Photon[]; glowTex: THREE.Texture }> = ({ photons, glowTex }) => {
  const frame = useCurrentFrame();
  const TRAIL = 12;
  return (
    <>
      {photons.map((p, i) => {
        const age = frame - p.launch;
        if (age < 0 || age > LIFETIME) return null;
        const fade = interpolate(age, [0, 6, LIFETIME - 15, LIFETIME], [0, 1, 1, 0]);
        return (
          <group key={i}>
            {p.hitT !== null && age >= p.hitT && age < p.hitT + 14 && (
              <sprite position={photonPos(p, p.hitT)} scale={0.25 + (age - p.hitT) * 0.05}>
                <spriteMaterial
                  map={glowTex}
                  color={p.color}
                  transparent
                  opacity={1 - (age - p.hitT) / 14}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </sprite>
            )}
            {Array.from({ length: TRAIL }, (_, k) => {
              const a = age - k * 0.3;
              if (a < 0) return null;
              const pos = photonPos(p, a);
              return (
                <mesh key={k} position={pos} scale={1 - k / TRAIL}>
                  <sphereGeometry args={[0.045, 8, 8]} />
                  <meshBasicMaterial
                    color={p.color}
                    transparent
                    opacity={fade * (1 - k / TRAIL)}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    toneMapped={false}
                  />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </>
  );
};

// --- Camera: slow dolly-in with a gentle orbit -------------------------------
const CameraRig: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const t = frame / duration;
  const dist = interpolate(t, [0, 1], [10.5, 6.2]);
  const orbit = interpolate(t, [0, 1], [-0.35, 0.25]);
  useEffect(() => {
    camera.position.set(Math.sin(orbit) * dist, 1.2 + t * 0.6, Math.cos(orbit) * dist);
    camera.lookAt(0, 1.4 - t * 0.9, 0);
  }, [camera, dist, orbit, t]);
  return null;
};

const Stars: React.FC = () => {
  const geom = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < 1500; i++) {
      const v = new THREE.Vector3(
        random(`st-x${i}`) - 0.5,
        random(`st-y${i}`) - 0.5,
        random(`st-z${i}`) - 0.5,
      ).normalize().multiplyScalar(60);
      pts.push(v.x, v.y, v.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <points geometry={geom}>
      <pointsMaterial color="#ffffff" size={0.18} sizeAttenuation transparent opacity={0.8} />
    </points>
  );
};

const World: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const earthTex = useMemo(makeEarthTexture, []);
  const cloudTex = useMemo(makeCloudTexture, []);
  const glowTex = useMemo(makeGlowTexture, []);
  const photons = useMemo(
    () => buildPhotons(Math.ceil((duration - 20) / LAUNCH_EVERY)),
    [duration],
  );
  const grow = interpolate(frame, [0, 25], [0.6, 1], {
    extrapolateRight: "clamp",
    easing: (x) => 1 - Math.pow(1 - x, 3),
  });

  return (
    <>
      <CameraRig duration={duration} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[2, 1, 8]} intensity={0.9} />
      <directionalLight position={SUN_POS} intensity={2.6} />
      <Stars />

      {/* Sun: bright core + soft glow sprites */}
      <mesh position={SUN_POS}>
        <sphereGeometry args={[0.45, 32, 32]} />
        <meshBasicMaterial color="#fff8dc" toneMapped={false} />
      </mesh>
      {[2.6, 5.5].map((size, i) => (
        <sprite key={i} position={SUN_POS} scale={size * (1 + Math.sin(frame * 0.15 + i) * 0.04)}>
          <spriteMaterial
            map={glowTex}
            color={i === 0 ? "#fff1b8" : "#ffb703"}
            transparent
            opacity={i === 0 ? 0.95 : 0.55}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      ))}

      {/* Earth */}
      <group scale={grow} rotation={[0.35, 0, 0.1]}>
        <mesh rotation={[0, frame * 0.006, 0]}>
          <sphereGeometry args={[EARTH_R, 96, 96]} />
          <meshStandardMaterial map={earthTex} roughness={0.85} metalness={0} />
        </mesh>
        <mesh rotation={[0, frame * 0.008, 0]}>
          <sphereGeometry args={[EARTH_R * 1.012, 96, 96]} />
          <meshStandardMaterial map={cloudTex} transparent depthWrite={false} />
        </mesh>
        <mesh scale={ATMO_R / EARTH_R}>
          <sphereGeometry args={[EARTH_R, 96, 96]} />
          <shaderMaterial
            vertexShader={atmoVertex}
            fragmentShader={atmoFragment}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            transparent
            depthWrite={false}
          />
        </mesh>
      </group>

      <Photons photons={photons} glowTex={glowTex} />
    </>
  );
};

// --- Scene: 3D canvas + text overlay -----------------------------------------
export const Earth3DView: React.FC<{
  scene: Earth3DScene;
  theme: Theme;
  duration: number;
}> = ({ scene, theme, duration }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const head = usePop(5);
  const t = frame / fps;
  const captionIndex = scene.captions.reduce((acc, c, i) => (t >= c.at ? i : acc), 0);
  const capStart = scene.captions[captionIndex].at * fps;
  const capIn = interpolate(frame, [capStart, capStart + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #0d1b3d 0%, #03060f 75%)" }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 50, near: 0.1, far: 200 }}>
        <World duration={duration} />
      </ThreeCanvas>

      <div
        style={{
          position: "absolute",
          top: 330,
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: 68,
          fontWeight: 800,
          opacity: head,
          transform: `translateY(${(1 - head) * -40}px)`,
          textShadow: "0 4px 30px rgba(0,0,0,0.6)",
        }}
      >
        {scene.heading}
      </div>

      <div style={{ position: "absolute", bottom: 210, left: 80, right: 80, textAlign: "center" }}>
        <div
          style={{
            display: "inline-block",
            padding: "28px 44px",
            borderRadius: 32,
            background: "rgba(5,10,25,0.65)",
            border: "2px solid rgba(255,255,255,0.15)",
            fontSize: 48,
            fontWeight: 600,
            lineHeight: 1.35,
            opacity: capIn,
            transform: `translateY(${(1 - capIn) * 30}px)`,
          }}
        >
          {scene.captions[captionIndex].text}
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 26, marginTop: 30 }}>
          {scene.legend.map((l, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                fontSize: 36,
                color: theme.muted,
                opacity: interpolate(frame, [30 + i * 8, 45 + i * 8], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            >
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: "50%",
                  background: l.color,
                  boxShadow: `0 0 16px ${l.color}`,
                }}
              />
              {l.label}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

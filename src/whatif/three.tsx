import React, { useEffect, useMemo } from "react";
import { random, staticFile } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

const W = 1024;
const H = 512;

const canvas = () => {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  return [c, c.getContext("2d")!] as const;
};

const wrapCircle = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  for (const dx of [-W, 0, W]) {
    g.beginPath();
    g.arc(x + dx, y, r, 0, Math.PI * 2);
    g.fill();
  }
};

// Periodic 1D noise (wraps around the globe).
const ridge = (x: number, seed: string) => {
  let v = 0;
  for (let k = 1; k <= 5; k++) {
    v += Math.sin((x / W) * Math.PI * 2 * k + random(`${seed}${k}`) * 10) / k;
  }
  return v;
};

export const makeEarthTexture = () => {
  const [c, g] = canvas();
  const ocean = g.createLinearGradient(0, 0, 0, H);
  ocean.addColorStop(0, "#0f3a78");
  ocean.addColorStop(0.5, "#1d63c0");
  ocean.addColorStop(1, "#0f3a78");
  g.fillStyle = ocean;
  g.fillRect(0, 0, W, H);
  for (let k = 0; k < 9; k++) {
    const cx = random(`cx${k}`) * W;
    const cy = 110 + random(`cy${k}`) * 290;
    for (let j = 0; j < 40; j++) {
      g.fillStyle = random(`d${k}-${j}`) > 0.8 ? "#c9b26b" : "#3a9d5d";
      wrapCircle(
        g,
        cx + (random(`x${k}-${j}`) - 0.5) * 220,
        cy + (random(`y${k}-${j}`) - 0.5) * 140,
        12 + random(`r${k}-${j}`) * 34,
      );
    }
  }
  g.fillStyle = "#eef4ff";
  g.fillRect(0, 0, W, 24);
  g.fillRect(0, H - 24, W, 24);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** Oceans pooled at the poles, one supercontinent around the equator. */
export const makePolesTexture = () => {
  const [c, g] = canvas();
  g.fillStyle = "#0f3a78";
  g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x++) {
    const top = H / 2 - (H / 2) * ((38 + ridge(x, "n") * 7) / 90);
    const bot = H / 2 + (H / 2) * ((38 + ridge(x, "s") * 7) / 90);
    const grad = g.createLinearGradient(0, top, 0, bot);
    grad.addColorStop(0, "#3a9d5d");
    grad.addColorStop(0.35, "#c9a85a");
    grad.addColorStop(0.5, "#d9b56b");
    grad.addColorStop(0.65, "#c9a85a");
    grad.addColorStop(1, "#3a9d5d");
    g.fillStyle = grad;
    g.fillRect(x, top, 1, bot - top);
  }
  for (let j = 0; j < 2500; j++) {
    const x = random(`pt${j}`) * W;
    const y = H * 0.22 + random(`pu${j}`) * H * 0.56;
    g.fillStyle = random(`pv${j}`) > 0.5 ? "rgba(120,80,40,0.08)" : "rgba(40,110,60,0.08)";
    g.beginPath();
    g.arc(x, y, 1 + random(`pw${j}`) * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#eef4ff";
  g.fillRect(0, 0, W, 16);
  g.fillRect(0, H - 16, W, 16);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export const makeCloudTexture = () => {
  const [c, g] = canvas();
  for (let j = 0; j < 110; j++) {
    const x = random(`cl-x${j}`) * W;
    const y = 40 + random(`cl-y${j}`) * 430;
    const r = 5 + random(`cl-r${j}`) * 14;
    g.fillStyle = `rgba(255,255,255,${0.12 + random(`cl-a${j}`) * 0.22})`;
    for (const dx of [-W, 0, W]) {
      g.beginPath();
      g.ellipse(x + dx, y, r * 3.5, r, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  return new THREE.CanvasTexture(c);
};

export const makeGlowTexture = () => {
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

const atmoVertex = `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const atmoFragment = `
  uniform vec3 color;
  varying vec3 vNormal;
  void main() {
    float i = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.2);
    gl_FragColor = vec4(color, 1.0) * i;
  }
`;

// ---- Real Earth (NASA imagery) -------------------------------------------
// Preloaded once by <WhatIf/> before any frame renders, so every render tab
// mounts the globe with textures already in memory (no flicker).
const EARTH_URLS = [
  "earth_atmos_2048.jpg",
  "earth_lights_2048.png",
  "earth_specular_2048.jpg",
  "earth_clouds_1024.png",
].map((n) => staticFile(`textures/${n}`));

let earthMaps: { day: THREE.Texture; night: THREE.Texture; spec: THREE.Texture; clouds: THREE.Texture } | null = null;
let preload: Promise<void> | null = null;

export const getEarthMaps = () => earthMaps;

export const preloadEarth = () => {
  preload ??= Promise.all(
    EARTH_URLS.map(
      (u) => new Promise<THREE.Texture>((res, rej) => new THREE.TextureLoader().load(u, res, undefined, rej)),
    ),
  ).then(([day, night, spec, clouds]) => {
    day.colorSpace = THREE.SRGBColorSpace;
    night.colorSpace = THREE.SRGBColorSpace;
    for (const t of [day, night, spec, clouds]) t.anisotropy = 8;
    earthMaps = { day, night, spec, clouds };
  });
  return preload;
};

const earthVertex = `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vPosW = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const earthFragment = `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D specMap;
  uniform sampler2D polesMap;
  uniform float polesMix;
  uniform vec3 sunDir;
  uniform float ambient;
  uniform float sunPower;
  uniform float freeze;
  uniform float iceMelt;
  uniform float flood;
  uniform float lightsOff;
  uniform float molten;
  uniform float alpha;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 N = normalize(vNormalW);
    vec3 L = normalize(sunDir);
    vec3 V = normalize(cameraPosition - vPosW);
    float d = dot(N, L);
    float dayAmt = smoothstep(-0.12, 0.28, d) * sunPower;

    vec3 day = mix(texture2D(dayMap, vUv).rgb, texture2D(polesMap, vUv).rgb, polesMix);
    float ocean = texture2D(specMap, vUv).r * (1.0 - polesMix);
    float lat = abs(vUv.y - 0.5) * 180.0;
    float lum = dot(day, vec3(0.299, 0.587, 0.114));

    // melting ice: bright polar ice turns into dark open water
    float ice = smoothstep(0.35, 0.6, lum) * smoothstep(52.0, 64.0, lat);
    day = mix(day, vec3(0.02, 0.06, 0.16), ice * iceMelt * 0.9);

    // sea-level rise: grow the ocean mask outward into the land
    if (flood > 0.0) {
      float nearSea = ocean;
      for (int ring = 1; ring <= 3; ring++) {
        float r = flood * 0.006 * float(ring);
        for (int i = 0; i < 10; i++) {
          float a = float(i) * 0.6283;
          nearSea = max(nearSea, texture2D(specMap, vUv + vec2(cos(a) * r, sin(a) * r * 2.0)).r);
        }
      }
      float drowned = clamp(nearSea - ocean, 0.0, 1.0);
      day = mix(day, vec3(0.03, 0.09, 0.22), drowned);
      ocean = max(ocean, drowned);
    }

    // global freeze: everything turns to ice and snow
    day = mix(day, vec3(0.72, 0.8, 0.9), freeze * 0.92);
    vec3 night = texture2D(nightMap, vUv).rgb * (1.0 - polesMix) * (1.0 - max(freeze, lightsOff));

    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 90.0) * ocean * 0.45 * sunPower;

    vec3 lit = day * (max(d, 0.0) * 1.35 * sunPower + ambient) + spec * vec3(1.0, 0.92, 0.8);
    vec3 dark = day * ambient + night * vec3(1.0, 0.75, 0.45) * 2.2;
    vec3 col = mix(dark, lit, dayAmt);

    col += vec3(1.0, 0.45, 0.15) * exp(-pow(d * 7.0, 2.0)) * 0.18 * sunPower;
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    col += mix(vec3(0.3, 0.6, 1.0), vec3(1.0, 0.4, 0.1), molten) * rim * (0.15 + dayAmt * 0.9);

    // molten surface glows by itself
    vec3 lava = vec3(1.3, 0.32, 0.04) * (0.25 + 1.6 * lum) + vec3(0.25, 0.02, 0.0);
    col = mix(col, lava, molten);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const Globe: React.FC<{
  spin: number;
  polesMix?: number;
  tilt?: number;
  atmoColor?: string;
  sunDir?: [number, number, number];
  ambient?: number;
  sunPower?: number;
  freeze?: number;
  iceMelt?: number;
  flood?: number;
  lightsOff?: number;
  molten?: number;
  alpha?: number;
}> = ({
  spin,
  polesMix = 0,
  tilt = 0.4,
  atmoColor = "#59adff",
  sunDir = [4, 3, 5],
  ambient = 0.12,
  sunPower = 1,
  freeze = 0,
  iceMelt = 0,
  flood = 0,
  lightsOff = 0,
  molten = 0,
  alpha = 1,
}) => {
  const maps = earthMaps;
  const poles = useMemo(makePolesTexture, []);
  const atmoUniforms = useMemo(() => ({ color: { value: new THREE.Color(atmoColor) } }), [atmoColor]);
  const earthUniforms = useMemo(
    () => ({
      dayMap: { value: null as THREE.Texture | null },
      nightMap: { value: null as THREE.Texture | null },
      specMap: { value: null as THREE.Texture | null },
      polesMap: { value: poles },
      polesMix: { value: 0 },
      sunDir: { value: new THREE.Vector3() },
      ambient: { value: 0.12 },
      sunPower: { value: 1 },
      freeze: { value: 0 },
      iceMelt: { value: 0 },
      flood: { value: 0 },
      lightsOff: { value: 0 },
      molten: { value: 0 },
      alpha: { value: 1 },
    }),
    [poles],
  );
  if (!maps) return null;
  earthUniforms.dayMap.value = maps.day;
  earthUniforms.nightMap.value = maps.night;
  earthUniforms.specMap.value = maps.spec;
  earthUniforms.polesMix.value = polesMix;
  earthUniforms.sunDir.value.set(...sunDir);
  earthUniforms.ambient.value = ambient;
  earthUniforms.sunPower.value = sunPower;
  earthUniforms.freeze.value = freeze;
  earthUniforms.iceMelt.value = iceMelt;
  earthUniforms.flood.value = flood;
  earthUniforms.lightsOff.value = lightsOff;
  earthUniforms.molten.value = molten;
  earthUniforms.alpha.value = alpha;
  atmoUniforms.color.value.set(molten > 0.3 ? "#ff7a3a" : freeze > 0.5 ? "#cfe8ff" : atmoColor);

  return (
    <group rotation={[tilt, 0, 0.1]}>
      <mesh rotation={[0, spin, 0]}>
        <sphereGeometry args={[1, 128, 128]} />
        <shaderMaterial
          uniforms={earthUniforms}
          vertexShader={earthVertex}
          fragmentShader={earthFragment}
          transparent={alpha < 1}
          depthWrite={alpha >= 1}
        />
      </mesh>
      <mesh rotation={[0, spin * 1.15 + 0.5, 0]} scale={1.01}>
        <sphereGeometry args={[1, 128, 128]} />
        <meshStandardMaterial
          color="#ffffff"
          alphaMap={maps.clouds}
          transparent
          opacity={0.6 * (1 - polesMix * 0.6) * (1 - molten) * alpha * (0.25 + 0.75 * sunPower)}
          depthWrite={false}
        />
      </mesh>
      <mesh scale={1.15}>
        <sphereGeometry args={[1, 96, 96]} />
        <shaderMaterial
          uniforms={atmoUniforms}
          vertexShader={atmoVertex}
          fragmentShader={atmoFragment}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

export const Stars: React.FC<{ count?: number }> = ({ count = 1500 }) => {
  const geom = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3(
        random(`st-x${i}`) - 0.5,
        random(`st-y${i}`) - 0.5,
        random(`st-z${i}`) - 0.5,
      )
        .normalize()
        .multiplyScalar(60);
      pts.push(v.x, v.y, v.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [count]);
  return (
    <points geometry={geom}>
      <pointsMaterial color="#ffffff" size={0.18} sizeAttenuation transparent opacity={0.8} />
    </points>
  );
};

export const Camera: React.FC<{
  pos: [number, number, number];
  look: [number, number, number];
}> = ({ pos, look }) => {
  const camera = useThree((s) => s.camera);
  // Set synchronously during render so the very first GL frame is correct.
  camera.position.set(...pos);
  camera.lookAt(...look);
  camera.updateMatrixWorld();
  return null;
};

export const SunGlow: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1,
}) => {
  const glow = useMemo(makeGlowTexture, []);
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[0.45 * scale, 32, 32]} />
        <meshBasicMaterial color="#fff8dc" toneMapped={false} />
      </mesh>
      {[2.6, 5.5].map((s, i) => (
        <sprite key={i} scale={s * scale}>
          <spriteMaterial
            map={glow}
            color={i === 0 ? "#fff1b8" : "#ffb703"}
            transparent
            opacity={i === 0 ? 0.95 : 0.55}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      ))}
    </group>
  );
};

// ---- Extra 3D pieces for the generic globe scene ---------------------------

/** Procedural rocky planet texture (Mars / Moon). */
const makeRockTexture = (kind: "mars" | "moon") => {
  const [c, g] = canvas();
  const base = kind === "mars" ? ["#b5532a", "#8f3b1c", "#d27a46"] : ["#9a9a9a", "#6f6f6f", "#c4c4c4"];
  g.fillStyle = base[0];
  g.fillRect(0, 0, W, H);
  for (let j = 0; j < 900; j++) {
    const x = random(`${kind}x${j}`) * W;
    const y = random(`${kind}y${j}`) * H;
    const r = 4 + random(`${kind}r${j}`) ** 3 * 60;
    g.fillStyle = random(`${kind}c${j}`) > 0.5 ? base[1] : base[2];
    g.globalAlpha = 0.25 + random(`${kind}a${j}`) * 0.35;
    wrapCircle(g, x, y, r);
  }
  g.globalAlpha = 1;
  if (kind === "mars") {
    g.fillStyle = "#f3e9e0";
    g.fillRect(0, 0, W, 14);
    g.fillRect(0, H - 10, W, 10);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export const RockPlanet: React.FC<{ kind: "mars" | "moon"; spin: number; radius?: number; atmo?: boolean }> = ({
  kind,
  spin,
  radius = 1,
  atmo = false,
}) => {
  const tex = useMemo(() => makeRockTexture(kind), [kind]);
  const uniforms = useMemo(() => ({ color: { value: new THREE.Color("#ff9a6a") } }), []);
  return (
    <group rotation={[0.3, 0, 0.1]}>
      <mesh rotation={[0, spin, 0]}>
        <sphereGeometry args={[radius, 96, 96]} />
        <meshStandardMaterial map={tex} roughness={1} />
      </mesh>
      {atmo && (
        <mesh scale={radius * 1.08}>
          <sphereGeometry args={[1, 64, 64]} />
          <shaderMaterial
            uniforms={uniforms}
            vertexShader={atmoVertex}
            fragmentShader={atmoFragment}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            transparent
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
};

/** Glowing ring on the equator; lives inside the globe's tilt. */
export const EquatorRing: React.FC<{ tilt: number; progress: number }> = ({ tilt, progress }) => (
  <group rotation={[tilt, 0, 0.1]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[1.03, 0.012, 16, 200, Math.PI * 2 * progress]} />
      <meshBasicMaterial color="#ffd166" toneMapped={false} />
    </mesh>
  </group>
);

/** Dipole magnetic field lines around the planet, as glowing tubes. */
export const FieldLines: React.FC<{ tilt: number; opacity: number }> = ({ tilt, opacity }) => {
  const geoms = useMemo(() => {
    const out: THREE.TubeGeometry[] = [];
    for (const L of [1.5, 2.0, 2.6]) {
      for (const deg of [0, 35, 145, 180, 215, 325]) {
        const phi = ((deg + L * 10) * Math.PI) / 180;
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 140; i++) {
          const th = (i / 140) * Math.PI;
          const r = L * Math.sin(th) ** 2;
          if (r < 1.02) continue;
          pts.push(new THREE.Vector3(r * Math.sin(th) * Math.cos(phi), r * Math.cos(th), r * Math.sin(th) * Math.sin(phi)));
        }
        out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.012, 6, false));
      }
    }
    return out;
  }, []);
  return (
    <group rotation={[tilt, 0, 0.1]}>
      {geoms.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial color="#8fc6ff" transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/** Solar-wind particles streaming diagonally from the upper left; stopped by the shield. */
export const SolarWind: React.FC<{ frame: number; shield: number }> = ({ frame, shield }) => {
  const dir = new THREE.Vector3(1, -1.3, 0).normalize();
  const perp = new THREE.Vector3(1.3, 1, 0).normalize();
  const stopR = 1.15 + shield * 1.6;
  return (
    <>
      {Array.from({ length: 90 }, (_, i) => {
        const off = (random(`swo${i}`) - 0.5) * 3.2;
        const z = (random(`swz${i}`) - 0.5) * 1.5;
        const t = ((random(`swt${i}`) * 10 + frame * 0.11) % 10) - 9; // travel along dir
        const pos = dir.clone().multiplyScalar(t).add(perp.clone().multiplyScalar(off));
        pos.z = z;
        const r = pos.length();
        const blocked = r < stopR && t > -stopR;
        if (blocked && r < stopR - 0.25) return null;
        return (
          <mesh key={i} position={pos}>
            <sphereGeometry args={[blocked ? 0.05 : 0.025, 8, 8]} />
            <meshBasicMaterial color={blocked ? "#ffffff" : "#ffcf66"} toneMapped={false} />
          </mesh>
        );
      })}
    </>
  );
};

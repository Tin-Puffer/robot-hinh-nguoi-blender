/** Shared helpers for the 16:9 robot documentary (scene `doc`). */
import React, { useMemo } from "react";
import { random } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { canvasTex, type V3 } from "../techKit";

// ----------------------------------------------------------------- camera ------
export type CamKey = { pos: V3; look: V3; fov?: number };
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Camera along keyframes spread evenly over t∈[0,1] (eased between keys). */
export const camPath = (keys: CamKey[], t: number, smooth = true): CamKey => {
  if (keys.length === 1) return keys[0];
  const x = Math.max(0, Math.min(0.9999, t)) * (keys.length - 1);
  const i = Math.floor(x);
  const k = smooth ? ease(x - i) : x - i;
  const a = keys[i], b = keys[i + 1];
  return { pos: lerp3(a.pos, b.pos, k), look: lerp3(a.look, b.look, k), fov: (a.fov ?? 35) + ((b.fov ?? 35) - (a.fov ?? 35)) * k };
};
/** Orbit around a target. */
export const orbit = (c: V3, r: number, h: number, a: number, lookY = c[1]): CamKey => ({ pos: [c[0] + Math.sin(a) * r, c[1] + h, c[2] + Math.cos(a) * r], look: [c[0], lookY, c[2]] });

export const FovSync: React.FC<{ fov: number }> = ({ fov }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  return null;
};

// --------------------------------------------------------------- textures ------
/** Polished concrete with faint stains + painted safety lanes. */
export const concreteTex = (lanes = true) => {
  const t = canvasTex(`concrete-${lanes}`, (g, w, h) => {
    g.fillStyle = "#5b6068";
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++) {
      const x = random(`cx${k}`) * w, y = random(`cy${k}`) * h, r = 4 + random(`cr${k}`) * 40;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      const d = random(`cd${k}`) < 0.5 ? "0,0,0" : "255,255,255";
      gr.addColorStop(0, `rgba(${d},${0.03 + random(`ca${k}`) * 0.05})`);
      gr.addColorStop(1, `rgba(${d},0)`);
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.strokeStyle = "rgba(20,22,26,0.5)";
    g.lineWidth = 2;
    for (let x = 0; x <= w; x += w / 4) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
      g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke();
    }
    if (lanes) {
      g.fillStyle = "#e5b80b";
      g.fillRect(0, h * 0.06, w, 10);
      g.fillRect(0, h * 0.94 - 10, w, 10);
    }
  }, 1024, 1024);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export const woodFloorTex = () => {
  const t = canvasTex("woodfloor", (g, w, h) => {
    const plankH = 64;
    for (let y = 0; y < h; y += plankH) {
      let x = -random(`wo${y}`) * 300;
      while (x < w) {
        const len = 260 + random(`wl${x}${y}`) * 200;
        const l = 36 + random(`wc${x}${y}`) * 12;
        g.fillStyle = `hsl(30, 38%, ${l}%)`;
        g.fillRect(x, y, len, plankH);
        for (let k = 0; k < 14; k++) {
          g.strokeStyle = `rgba(60,30,10,${0.05 + random(`wg${x}${y}${k}`) * 0.08})`;
          g.lineWidth = 1 + random(`ww${x}${y}${k}`) * 2;
          const yy = y + random(`wy${x}${y}${k}`) * plankH;
          g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + len * 0.3, yy + 4, x + len * 0.6, yy - 4, x + len, yy); g.stroke();
        }
        g.fillStyle = "rgba(20,10,4,0.55)";
        g.fillRect(x, y, 2, plankH);
        x += len;
      }
      g.fillStyle = "rgba(20,10,4,0.5)";
      g.fillRect(0, y, w, 2);
    }
  }, 1024, 1024);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export const plasterTex = (base = "#d9d3c7") => {
  const t = canvasTex(`plaster-${base}`, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 600; k++) {
      g.fillStyle = `rgba(${random(`pl${k}`) < 0.5 ? "0,0,0" : "255,255,255"},0.025)`;
      g.beginPath();
      g.arc(random(`px${k}`) * w, random(`py${k}`) * h, 3 + random(`pr${k}`) * 18, 0, 7);
      g.fill();
    }
  }, 512, 512);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** Corrugated metal wall cladding (factory walls). */
export const claddingTex = () => {
  const t = canvasTex("cladding", (g, w, h) => {
    for (let x = 0; x < w; x += 16) {
      const gr = g.createLinearGradient(x, 0, x + 16, 0);
      gr.addColorStop(0, "#3b4250");
      gr.addColorStop(0.5, "#596273");
      gr.addColorStop(1, "#3b4250");
      g.fillStyle = gr;
      g.fillRect(x, 0, 16, h);
    }
    for (let k = 0; k < 60; k++) {
      g.fillStyle = `rgba(0,0,0,${random(`cl${k}`) * 0.12})`;
      g.fillRect(random(`clx${k}`) * w, random(`cly${k}`) * h, 3 + random(`clw${k}`) * 30, 40 + random(`clh${k}`) * 200);
    }
  }, 512, 512);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** Glowing grid for the test chamber / simulation floors. */
export const gridGlowTex = (c = "#38bdf8", base = "#05090f") => {
  const t = canvasTex(`gridglow-${c}-${base}`, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = c;
    g.globalAlpha = 0.9;
    g.lineWidth = 3;
    g.strokeRect(1, 1, w - 2, h - 2);
    g.globalAlpha = 0.25;
    g.lineWidth = 1;
    for (let k = 1; k < 8; k++) {
      g.beginPath(); g.moveTo((k * w) / 8, 0); g.lineTo((k * w) / 8, h); g.stroke();
      g.beginPath(); g.moveTo(0, (k * h) / 8); g.lineTo(w, (k * h) / 8); g.stroke();
    }
  }, 256, 256);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** Screen UI with a title and scrolling bars (for monitors / big displays). */
export const uiScreenTex = (title: string, accent: string, step: number) =>
  canvasTex(`ui-${title}-${accent}-${step}`, (g, w, h) => {
    g.fillStyle = "#050a12";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = accent;
    g.globalAlpha = 0.25;
    for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.globalAlpha = 1;
    g.fillStyle = accent;
    g.font = "800 58px Arial";
    g.fillText(title, 40, 90);
    g.font = "600 24px monospace";
    for (let k = 0; k < 8; k++) {
      const v = 0.3 + 0.6 * Math.abs(Math.sin(step * 0.3 + k * 1.7));
      g.globalAlpha = 0.85;
      g.fillStyle = k % 3 ? accent : "#f8fafc";
      g.fillRect(40, 140 + k * 36, (w - 300) * v, 18);
      g.fillStyle = "#94a3b8";
      g.fillText(`${(v * 100).toFixed(1)}%`, w - 220, 157 + k * 36);
    }
    g.globalAlpha = 1;
    g.strokeStyle = accent;
    g.lineWidth = 4;
    g.beginPath();
    for (let x = 0; x < w - 80; x += 8) g.lineTo(40 + x, h - 70 - 40 * Math.sin(x * 0.03 + step * 0.4) * Math.sin(x * 0.007));
    g.stroke();
  }, 1024, 576);

// ------------------------------------------------------------- render modes -----
/** Replace every material by a depth ramp (robot depth-camera view). */
export const DepthView: React.FC<{ on: number; near?: number; far?: number }> = ({ on, near = 0.6, far = 6.5 }) => {
  const { scene } = useThree();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { n: { value: near }, fa: { value: far } },
        vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform float n; uniform float fa; varying float vD;
          vec3 ramp(float t){ return mix(mix(vec3(0.85,0.5,0.02), vec3(0.55,0.03,0.3), smoothstep(0.0,0.45,t)), vec3(0.02,0.02,0.22), smoothstep(0.45,1.0,t)); }
          void main(){ float t = clamp((vD-n)/(fa-n),0.0,1.0); float band = 0.92 + 0.08*step(0.5, fract(vD*4.0)); gl_FragColor = vec4(ramp(t)*band, 1.0); }`,
      }),
    [near, far],
  );
  useFrame(() => {
    scene.overrideMaterial = on > 0.5 ? mat : null;
  }, 0.5);
  React.useEffect(() => () => { scene.overrideMaterial = null; }, [scene]);
  return null;
};

// ------------------------------------------------------------- small props ------
export const Cup: React.FC<{ p: V3; c: string; s?: number }> = ({ p, c, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh castShadow position={[0, 0.05, 0]}>
      <cylinderGeometry args={[0.042, 0.035, 0.1, 28, 1, true]} />
      <meshPhysicalMaterial color={c} roughness={0.25} clearcoat={1} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.002, 0]}>
      <cylinderGeometry args={[0.035, 0.035, 0.004, 24]} />
      <meshPhysicalMaterial color={c} roughness={0.25} clearcoat={1} />
    </mesh>
    <mesh position={[0.045, 0.055, 0]} rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[0.022, 0.006, 8, 20, Math.PI]} />
      <meshPhysicalMaterial color={c} roughness={0.25} clearcoat={1} />
    </mesh>
  </group>
);

export const Tray: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh castShadow>
      <boxGeometry args={[0.34, 0.012, 0.24]} />
      <meshStandardMaterial color="#8b5a2b" roughness={0.6} />
    </mesh>
    {[[-0.17, 0, 0, 0.012, 0.03, 0.24], [0.17, 0, 0, 0.012, 0.03, 0.24], [0, 0, -0.12, 0.34, 0.03, 0.012], [0, 0, 0.12, 0.34, 0.03, 0.012]].map(([x, y, z, w, h, d], k) => (
      <mesh key={k} position={[x, 0.015, z]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#6b4423" roughness={0.6} />
      </mesh>
    ))}
  </group>
);

export const Egg: React.FC<{ p: V3; cracked?: boolean }> = ({ p, cracked }) => (
  <group position={p}>
    <mesh scale={[1, 1.3, 1]} castShadow>
      <sphereGeometry args={[0.022, 20, 16]} />
      <meshStandardMaterial color={cracked ? "#f5d0a9" : "#f3e5d0"} roughness={0.55} />
    </mesh>
    {cracked && (
      <mesh position={[0, 0.01, 0.02]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={[0.03, 0.002, 0.002]} />
        <meshBasicMaterial color="#3f2a14" />
      </mesh>
    )}
  </group>
);

/** Plastic tote for warehouse shots. */
export const Tote: React.FC<{ p?: V3; c?: string; r?: number }> = ({ p = [0, 0, 0], c = "#2563eb", r = 0 }) => (
  <group position={p} rotation={[0, r, 0]}>
    <mesh castShadow position={[0, 0.13, 0]}>
      <boxGeometry args={[0.6, 0.26, 0.4]} />
      <meshStandardMaterial color={c} roughness={0.55} />
    </mesh>
    <mesh position={[0, 0.262, 0]}>
      <boxGeometry args={[0.56, 0.004, 0.36]} />
      <meshStandardMaterial color="#0f172a" roughness={0.9} />
    </mesh>
  </group>
);

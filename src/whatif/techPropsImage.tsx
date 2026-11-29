/** Station props for "AI tạo ảnh hoạt động ra sao?" (diffusion models). */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Box, Glow, Label3D, Person, RBox, canvasTex, mat, neon, type PropArgs, type V3 } from "./techKit";

const N = 16;
/** Target pixel art: sunset over mountains with a cat silhouette. */
const target = (x: number, y: number): THREE.Color => {
  const sun = Math.hypot(x - 11, y - 11) < 2.6;
  const mount = y < 6 + Math.abs(((x * 1.3) % 8) - 4) * 0.9;
  const catBody = x >= 3 && x <= 6 && y >= 2 && y <= 4;
  const catHead = x >= 5 && x <= 7 && y >= 4 && y <= 6;
  const ear = (x === 5 || x === 7) && y === 7;
  if (catBody || catHead || ear) return new THREE.Color("#111827");
  if (sun) return new THREE.Color("#fde047");
  if (mount) return new THREE.Color(y < 3 ? "#4c1d95" : "#6d28d9");
  return new THREE.Color().lerpColors(new THREE.Color("#fb923c"), new THREE.Color("#ec4899"), y / N);
};
const noise = (x: number, y: number, k: number) => new THREE.Color().setHSL(random(`n${x}-${y}-${k}`), 0.7, 0.3 + random(`l${x}-${y}-${k}`) * 0.5);

/** Grid of pixel blocks that blend from noise (t=0) to the picture (t=1). */
const PixelGrid: React.FC<{ t: number; f: number; size?: number; p?: V3; jitter?: boolean }> = ({ t, f, size = 1.5, p = [0, 1.15, 0], jitter = true }) => {
  const mesh = useMemo(() => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1, emissive: "#ffffff", emissiveIntensity: 0.0 }), N * N);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * N * 3), 3);
    return m;
  }, []);
  const s = size / N;
  const dummy = new THREE.Object3D();
  const frameKey = Math.floor(f / 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const k = y * N + x;
      const c = noise(x, y, jitter ? frameKey : 0).lerp(target(x, y), t);
      const z = (1 - t) * (random(`z${x}-${y}-${frameKey}`) - 0.5) * 0.25;
      dummy.position.set((x - N / 2 + 0.5) * s, (y - N / 2 + 0.5) * s, z);
      dummy.scale.set(s * 0.92, s * 0.92, s * (0.5 + (1 - t) * 1.5));
      dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);
      mesh.setColorAt(k, c);
    }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return (
    <group position={p}>
      <RBox p={[0, 0, -0.08]} s={[size + 0.12, size + 0.12, 0.06]} c="#0b1020" rad={0.03} m={0.6} />
      <primitive object={mesh} />
    </group>
  );
};

const photoTex = (k: number) =>
  canvasTex(`trainphoto${k}`, (g, w, h) => {
    const hues = ["#f97316", "#22c55e", "#3b82f6", "#ec4899", "#eab308", "#14b8a6"];
    g.fillStyle = hues[k % 6];
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.8)";
    g.beginPath();
    g.arc(w * (0.3 + (k % 3) * 0.2), h * 0.4, 30 + (k % 2) * 20, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.fillRect(0, h * 0.7, w, h * 0.3);
    g.fillStyle = "#fff";
    g.font = "700 26px Arial";
    g.fillText(["mèo", "biển", "núi", "hoa", "xe", "phố"][k % 6], 14, h - 18);
  }, 256, 256);

/** 1. Training: billions of captioned images stream into the model. */
const Data: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group position={[0.7, 1.1, -0.1]}>
      <mesh rotation={[f * 0.01, f * 0.015, 0]}>
        <icosahedronGeometry args={[0.35, 1]} />
        {neon(color, 2, { wireframe: true })}
      </mesh>
      <mesh>
        <sphereGeometry args={[0.14, 16, 16]} />
        {neon("#ffffff", 3)}
      </mesh>
      <Glow c={color} s={1.6} o={0.4} />
    </group>
    {Array.from({ length: 12 }, (_, i) => {
      const t = (f * 0.012 + i / 12) % 1;
      const sx = -1.5 + random(`ix${i}`) * 0.5;
      const sy = 0.6 + random(`iy${i}`) * 1.6;
      const sz = -0.6 + random(`iz${i}`) * 1.2;
      const e = t * t;
      return (
        <mesh key={i} position={[sx + (0.7 - sx) * e, sy + (1.1 - sy) * e, sz * (1 - e)]} rotation={[0, 0.5 - t * 0.5, 0]} scale={1 - e * 0.8}>
          <planeGeometry args={[0.38, 0.38]} />
          <meshBasicMaterial map={photoTex(i)} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      );
    })}
    <Label3D p={[-0.4, 2.1, 0]} text="5,85 tỷ ảnh + chú thích" color={color} w={1.6} h={0.2} size={90} />
  </group>
);

/** 2. Understanding the prompt: words become glowing vectors. */
const Prompt: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group position={[0, 1.6, 0]}>
      <RBox s={[2.0, 0.32, 0.06]} c="#f8fafc" rad={0.08} />
      <Label3D p={[0, 0, 0.04]} text="“Con mèo ngắm hoàng hôn trên núi”" color="#0f172a" w={1.9} h={0.24} size={80} />
    </group>
    {["mèo", "hoàng hôn", "núi"].map((w, k) => {
      const t = ((f * 0.01 + k * 0.2) % 1);
      return (
        <group key={k} position={[-0.7 + k * 0.7, 1.3 - t * 0.6, 0.1]}>
          <RBox s={[0.55, 0.2, 0.08]} c={["#facc15", "#fb923c", "#a78bfa"][k]} e={["#facc15", "#fb923c", "#a78bfa"][k]} ei={0.6} rad={0.05} />
          <Label3D p={[0, 0, 0.05]} text={w} color="#0b1020" w={0.5} h={0.15} size={100} />
        </group>
      );
    })}
    {/* vector bars */}
    <group position={[0, 0.35, 0.2]}>
      {Array.from({ length: 16 }, (_, k) => {
        const h = 0.05 + Math.abs(Math.sin(k * 1.3 + f * 0.05)) * 0.35;
        return (
          <mesh key={k} position={[-0.75 + k * 0.1, h / 2, 0]}>
            <boxGeometry args={[0.06, h, 0.06]} />
            {neon(color, 1.6)}
          </mesh>
        );
      })}
    </group>
  </group>
);

/** 3. Start from pure noise. */
const Noise: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <PixelGrid t={0} f={f} />
    <Label3D p={[0, 2.1, 0]} text="Bước 0: nhiễu ngẫu nhiên" color={color} w={1.5} h={0.2} size={90} />
  </group>
);

/** 4. Denoise step by step until the picture appears. */
const Denoise: React.FC<PropArgs> = ({ f, color }) => {
  const cyc = (f % 180) / 180;
  const t = Math.min(1, cyc * 1.3);
  const step = Math.round(t * 30);
  return (
    <group>
      <PixelGrid t={t} f={f} />
      <Label3D p={[0, 2.1, 0]} text={`Bước ${step}/30`} color={color} w={1.0} h={0.2} size={100} />
      {/* scanning bar */}
      <mesh position={[0, 0.4 + ((f * 0.03) % 1) * 1.5, 0.12]}>
        <boxGeometry args={[1.7, 0.015, 0.02]} />
        {neon(color, 3)}
      </mesh>
    </group>
  );
};

/** 5. Finished art on an easel, admired by a person. */
const Final: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group rotation={[-0.08, 0, 0]}>
      <PixelGrid t={1} f={f} size={1.3} p={[0, 1.25, 0]} jitter={false} />
    </group>
    {[-0.5, 0.5].map((x) => <Box key={x} p={[x, 0.6, 0.15]} s={[0.05, 1.2, 0.05]} c="#92400e" r={[0.1, 0, x * -0.15]} />)}
    <Box p={[0, 0.55, 0.12]} s={[1.3, 0.05, 0.12]} c="#92400e" />
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + f * 0.02;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.95, 1.25 + Math.sin(a) * 0.8, 0.2]}>
          <octahedronGeometry args={[0.04, 0]} />
          {neon(i % 2 ? color : "#ffffff", 3)}
        </mesh>
      );
    })}
    <Person p={[1.0, 0, 0.6]} color="#0ea5e9" seed={3} r={-0.8} f={f} wave={1} />
  </group>
);

/** 6. AI flaws: a hand with six fingers. */
const Flaws: React.FC<PropArgs> = ({ f, color }) => (
  <group>
    <group position={[0, 1.0, 0.1]} rotation={[0, Math.sin(f * 0.02) * 0.3, 0]}>
      <RBox s={[0.6, 0.6, 0.18]} c="#f1c27d" rad={0.08} ro={0.6} />
      {Array.from({ length: 6 }, (_, k) => {
        const x = -0.26 + k * 0.105;
        const h = [0.3, 0.42, 0.46, 0.44, 0.38, 0.32][k];
        return (
          <mesh key={k} position={[x, 0.3 + h / 2, 0]}>
            <capsuleGeometry args={[0.042, h, 4, 10]} />
            {mat(k === 5 ? "#fca5a5" : "#f1c27d", { roughness: 0.6, ...(k === 5 ? { emissive: "#ef4444", emissiveIntensity: 0.4 } : {}) })}
          </mesh>
        );
      })}
      <mesh position={[-0.38, -0.05, 0]} rotation={[0, 0, 0.9]}>
        <capsuleGeometry args={[0.05, 0.25, 4, 10]} />
        {mat("#f1c27d", { roughness: 0.6 })}
      </mesh>
    </group>
    <group position={[0.85, 1.75, 0.1]}>
      <mesh>
        <torusGeometry args={[0.15, 0.025, 8, 24]} />
        {neon("#ef4444", 2.5)}
      </mesh>
      <Label3D p={[0, 0, 0]} text="6" color="#fecaca" w={0.2} h={0.2} size={200} />
    </group>
    <Label3D p={[0, 0.3, 0.5]} text="Đếm ngón tay!" color={color} w={1.0} h={0.2} size={100} />
  </group>
);

export const IMAGE_PROPS: Record<string, React.FC<PropArgs>> = {
  "img-data": Data,
  "img-prompt": Prompt,
  "img-noise": Noise,
  "img-denoise": Denoise,
  "img-final": Final,
  "img-flaws": Flaws,
};

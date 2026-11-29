/**
 * Procedural Earth: continents from seamless 3D fractal noise (sampled on the
 * sphere, so no seam), coloured by latitude/height (forest, savanna, desert,
 * mountains, ice), shallow-water shelves, night-side city lights, a separate
 * cloud layer and a fresnel atmosphere rim.
 */
import React from "react";
import * as THREE from "three";

// ---------------------------------------------------------------- noise -------
const hash = (x: number, y: number, z: number) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = (t: number) => t * t * (3 - 2 * t);
const vnoise = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf),
    l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf,
  );
};
const fbm = (x: number, y: number, z: number, oct: number) => {
  let a = 0.5, f = 1, s = 0;
  for (let k = 0; k < oct; k++) {
    s += a * vnoise(x * f, y * f, z * f);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
};

type EarthTex = { map: THREE.CanvasTexture; lights: THREE.CanvasTexture; clouds: THREE.CanvasTexture };
let cache: EarthTex | null = null;

export const earthTextures = (): EarthTex => {
  if (cache) return cache;
  const W = 1024, H = 512;
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  };
  const cMap = mk(), cLit = mk(), cCld = mk();
  const gMap = cMap.getContext("2d")!, gLit = cLit.getContext("2d")!, gCld = cCld.getContext("2d")!;
  const dMap = gMap.createImageData(W, H), dLit = gLit.createImageData(W, H), dCld = gCld.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const lat = (0.5 - y / H) * Math.PI;
    const cl = Math.cos(lat), sl = Math.sin(lat);
    for (let x = 0; x < W; x++) {
      const lon = (x / W) * Math.PI * 2;
      const px = cl * Math.cos(lon), py = sl, pz = cl * Math.sin(lon);
      const e = fbm(px * 1.6 + 3.1, py * 1.6 + 1.7, pz * 1.6 + 0.3, 6) + 0.12 * fbm(px * 6, py * 6, pz * 6, 3) - 0.5;
      const i = (y * W + x) * 4;
      const alat = Math.abs(lat) / (Math.PI / 2);
      let r: number, g: number, b: number;
      const sea = 0.04;
      if (e < sea) {
        // ocean: deep → shelf
        const d = Math.min(1, (sea - e) / 0.18);
        r = 8 + 30 * (1 - d);
        g = 40 + 70 * (1 - d);
        b = 92 + 70 * (1 - d);
      } else {
        const h = (e - sea) / 0.3;
        const dry = fbm(px * 3 + 9, py * 3, pz * 3 + 4, 3);
        const desert = alat > 0.12 && alat < 0.45 && dry > 0.52;
        if (h > 0.75) [r, g, b] = [150, 140, 130];
        else if (desert) [r, g, b] = [196 - h * 40, 168 - h * 40, 110 - h * 30];
        else if (alat < 0.25) [r, g, b] = [40 + h * 40, 104 - h * 10, 44];
        else [r, g, b] = [70 + h * 60, 112 + h * 10, 58 + h * 20];
        // city lights on land, clustered
        const city = fbm(px * 14 + 2, py * 14, pz * 14 + 7, 2);
        const lit = city > 0.68 && alat < 0.75 ? Math.min(1, (city - 0.68) * 9) : 0;
        dLit.data[i] = 255;
        dLit.data[i + 1] = 196;
        dLit.data[i + 2] = 110;
        dLit.data[i + 3] = lit * 255;
      }
      // polar ice with a ragged edge
      const ice = alat + 0.08 * fbm(px * 5, py * 5, pz * 5, 3);
      if (ice > 0.86) {
        const k = Math.min(1, (ice - 0.86) * 12);
        r = r + (236 - r) * k;
        g = g + (242 - g) * k;
        b = b + (248 - b) * k;
      }
      dMap.data[i] = r;
      dMap.data[i + 1] = g;
      dMap.data[i + 2] = b;
      dMap.data[i + 3] = 255;
      // clouds: streaky (stretched along longitude) fbm
      const cn = fbm(px * 2.2 + 11, py * 4.5, pz * 2.2 + 5, 5);
      const ca = Math.max(0, Math.min(1, (cn - 0.56) * 3.6));
      dCld.data[i] = dCld.data[i + 1] = dCld.data[i + 2] = 255;
      dCld.data[i + 3] = ca * 225;
    }
  }
  gMap.putImageData(dMap, 0, 0);
  gLit.putImageData(dLit, 0, 0);
  gCld.putImageData(dCld, 0, 0);
  const tex = (c: HTMLCanvasElement, srgb = true) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  cache = { map: tex(cMap), lights: tex(cLit), clouds: tex(cCld) };
  return cache;
};

// --------------------------------------------------------- atmosphere ---------
const atmoMat = (color: string, power: number, strength: number) =>
  new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, p: { value: power }, s: { value: strength } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 c; uniform float p; uniform float s; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - abs(dot(vN, vV)), p); gl_FragColor = vec4(c * f * s, f * s); }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
const atmoCache = new Map<string, THREE.ShaderMaterial>();

/** The Earth at radius r, spinning slowly with frame f. */
export const Earth: React.FC<{ r: number; f: number; tilt?: number; spin?: number; glow?: string }> = ({ r, f, tilt = 0.41, spin = 0.004, glow = "#60a5fa" }) => {
  const t = earthTextures();
  const key = glow;
  if (!atmoCache.has(key)) atmoCache.set(key, atmoMat(glow, 2.6, 1.1));
  return (
    <group rotation={[0, 0, tilt]}>
      <mesh rotation={[0, f * spin, 0]}>
        <sphereGeometry args={[r, 96, 64]} />
        <meshStandardMaterial map={t.map} emissiveMap={t.lights} emissive="#ffcf87" emissiveIntensity={0.9} roughness={0.75} metalness={0.05} />
      </mesh>
      <mesh rotation={[0, f * spin * 1.35 + 1, 0]} scale={1.012}>
        <sphereGeometry args={[r, 72, 48]} />
        <meshStandardMaterial map={t.clouds} transparent depthWrite={false} roughness={1} color="#ffffff" opacity={0.7} />
      </mesh>
      <mesh scale={1.06} material={atmoCache.get(key)!}>
        <sphereGeometry args={[r, 64, 48]} />
      </mesh>
    </group>
  );
};

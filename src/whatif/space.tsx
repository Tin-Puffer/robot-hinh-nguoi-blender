/**
 * Data-driven 3D stage. A segment with `scene: "space"` describes a camera move
 * and a list of actors (earth, moon, sun, black hole, astronaut, ...) whose
 * properties can animate on spoken cue words. See episodes/*\/script.json.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Camera, FieldLines, Globe, RockPlanet, SolarWind, Stars, makeGlowTexture } from "./three";
import { Pills } from "./scenesGeneric";
import { Sfx } from "./Sfx";
import { C, clamp, pop, ramp, shake, wordFrame, type SceneProps, type Word } from "./helpers";

type V3 = [number, number, number];
type Anim = number | { from?: number; to: number; at?: string; dur?: number };
type Ctx = { frame: number; fps: number; dur: number; words: Word[] };
type Actor = Record<string, any> & { type: string };

const cue = (ctx: Ctx, word: string | undefined, fallback: number) =>
  word ? wordFrame(ctx.words, word, ctx.fps, fallback) : fallback;

const anim = (ctx: Ctx, spec: Anim | undefined, def: number) => {
  if (spec === undefined) return def;
  if (typeof spec === "number") return spec;
  const start = cue(ctx, spec.at, 0);
  const d = spec.dur ?? (spec.at ? 30 : ctx.dur);
  return interpolate(ctx.frame, [start, start + d], [spec.from ?? def, spec.to], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
};

const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const actorPos = (ctx: Ctx, a: Actor): V3 => {
  if (a.move) {
    const start = cue(ctx, a.move.at, 0);
    const d = a.move.dur ?? ctx.dur - start;
    const t = interpolate(ctx.frame, [start, start + d], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
    return lerp3(a.move.from, a.move.to, t);
  }
  return a.pos ?? [0, 0, 0];
};

let glowTex: THREE.Texture | null = null;
const glow = () => (glowTex ??= makeGlowTexture());

const Glow: React.FC<{ color: string; scale: number; opacity?: number; position?: V3 }> = ({ color, scale, opacity = 1, position }) => (
  <sprite scale={scale} position={position}>
    <spriteMaterial map={glow()} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
  </sprite>
);

// ---------------------------------------------------------------- EARTH ----
const auroraVertex = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const auroraFragment = `
  uniform float time; uniform float strength; varying vec2 vUv;
  void main(){
    float wave = 0.5 + 0.5 * sin(vUv.x * 60.0 + time * 0.15) * sin(vUv.x * 23.0 - time * 0.09);
    float fade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
    vec3 col = mix(vec3(0.1, 1.0, 0.45), vec3(0.85, 0.25, 0.9), smoothstep(0.35, 0.9, vUv.y));
    gl_FragColor = vec4(col * (0.5 + wave) * fade * strength, 1.0);
  }`;

const AuroraRing: React.FC<{ lat: number; north: boolean; time: number }> = ({ lat, north, time }) => {
  const uniforms = useMemo(() => ({ time: { value: 0 }, strength: { value: 1.6 } }), []);
  uniforms.time.value = time;
  const r = Math.cos(lat) * 1.02;
  const y = Math.sin(lat) * 1.02 * (north ? 1 : -1);
  return (
    <mesh position={[0, y, 0]} rotation={[north ? 0 : Math.PI, 0, 0]}>
      <cylinderGeometry args={[r * 1.07, r, 0.16, 128, 1, true]} />
      <shaderMaterial uniforms={uniforms} vertexShader={auroraVertex} fragmentShader={auroraFragment} transparent blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};

const Bulge: React.FC<{ toward: V3; amp: number }> = ({ toward, amp }) => {
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...toward).normalize()), [toward]);
  return (
    <mesh quaternion={q} scale={[1.03, 1.03 + amp, 1.03]}>
      <sphereGeometry args={[1, 64, 64]} />
      <meshStandardMaterial color="#3a8dde" emissive="#0d3b66" transparent opacity={0.38} depthWrite={false} />
    </mesh>
  );
};

const EarthActor: React.FC<{ a: Actor; ctx: Ctx; sun: V3 }> = ({ a, ctx, sun }) => {
  const { frame } = ctx;
  const spin = frame * (a.spin ?? 0.01) + (a.spinOffset ?? 0);
  const tilt = a.tilt ?? 0.4;
  let z = 0;
  if (a.axis) {
    const w = a.wobble ? cue(ctx, a.wobble, ctx.dur / 3) : Infinity;
    const amp = a.wobble ? ramp(frame, w, w + 50) * 0.55 : 0;
    z = 0.41 + Math.sin(frame * 0.09) * amp + Math.sin(frame * 0.037 + 1) * amp * 0.7;
  }
  const field = anim(ctx, a.field, 0);
  const auroraLat = a.aurora !== undefined ? anim(ctx, a.aurora, 1.15) : null;
  const inner = a.axis ? 0 : tilt;
  return (
    <group position={actorPos(ctx, a)} scale={a.scale ?? 1}>
      {a.bulge && <Bulge toward={a.bulge.toward} amp={anim(ctx, a.bulge.amp, 0.15)} />}
      <group rotation={[0, 0, -z]}>
        <Globe
          spin={spin}
          tilt={inner}
          sunDir={a.sun ?? sun}
          ambient={a.ambient ?? 0.1}
          sunPower={anim(ctx, a.sunPower, 1)}
          freeze={anim(ctx, a.freeze, 0)}
          iceMelt={anim(ctx, a.iceMelt, 0)}
          flood={anim(ctx, a.flood, 0)}
          lightsOff={a.lightsOff ? ramp(frame, cue(ctx, a.lightsOff.at, ctx.dur / 2), cue(ctx, a.lightsOff.at, ctx.dur / 2) + (a.lightsOff.dur ?? 20)) : 0}
          molten={anim(ctx, a.molten, 0)}
          alpha={anim(ctx, a.xray, 1)}
        />
        {a.axis && (
          <mesh>
            <cylinderGeometry args={[0.018, 0.018, 3.1, 12]} />
            <meshBasicMaterial color="#ffd166" toneMapped={false} />
          </mesh>
        )}
        {field > 0.01 && <FieldLines tilt={inner} opacity={field} />}
        {auroraLat !== null && (
          <group rotation={[inner, 0, 0.1]}>
            <AuroraRing lat={auroraLat} north time={frame} />
            <AuroraRing lat={auroraLat} north={false} time={frame + 40} />
          </group>
        )}
      </group>
    </group>
  );
};

const CoreActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const p = pop(ctx.frame, cue(ctx, a.at, 10), ctx.fps, 14);
  const pulse = 1 + Math.sin(ctx.frame * 0.2) * 0.03;
  return (
    <group position={actorPos(ctx, a)} scale={p * pulse}>
      <mesh rotation={[0, ctx.frame * 0.03, 0]}>
        <sphereGeometry args={[0.55, 48, 48]} />
        <meshBasicMaterial color="#ff6a00" transparent opacity={0.85} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.26, 32, 32]} />
        <meshBasicMaterial color="#fff1a8" toneMapped={false} />
      </mesh>
      <Glow color="#ff8c1a" scale={2.2} opacity={0.8} />
      {/* convection swirls */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} rotation={[i * 0.5, ctx.frame * 0.05 + i, i * 0.9]}>
          <torusGeometry args={[0.42, 0.012, 8, 64, Math.PI * 1.2]} />
          <meshBasicMaterial color="#ffd166" transparent opacity={0.7} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

// ----------------------------------------------------------------- MOON ----
const Burst: React.FC<{ age: number; color: string; count?: number; speed?: number }> = ({ age, color, count = 24, speed = 0.06 }) => (
  <>
    {Array.from({ length: count }, (_, i) => {
      const d = new THREE.Vector3(random(`bx${i}`) - 0.5, random(`by${i}`) - 0.5, random(`bz${i}`) - 0.5).normalize();
      const r = age * speed * (0.6 + random(`bs${i}`));
      return (
        <mesh key={i} position={[d.x * r, d.y * r, d.z * r]}>
          <sphereGeometry args={[0.035, 6, 6]} />
          <meshBasicMaterial color={color} transparent opacity={Math.max(0, 1 - age / 40)} toneMapped={false} />
        </mesh>
      );
    })}
  </>
);

const MoonActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const { frame } = ctx;
  let pos = actorPos(ctx, a);
  if (a.orbit) {
    const o = a.orbit;
    const ang = (o.phase ?? 0) + frame * (o.speed ?? 0.02);
    pos = [Math.cos(ang) * o.r * 0.7, (o.y ?? 0) + Math.sin(ang) * 0.15, Math.sin(ang) * o.r];
  }
  const v = a.vanish ? cue(ctx, a.vanish, ctx.dur / 2) : Infinity;
  const s = (a.scale ?? 0.3) * (1 - ramp(frame, v, v + 8));
  const age = frame - v;
  return (
    <group position={pos}>
      {s > 0.001 &&
        (a.dark ? (
          <mesh scale={s}>
            <sphereGeometry args={[1, 64, 64]} />
            <meshBasicMaterial color="#000000" />
          </mesh>
        ) : (
          <RockPlanet kind="moon" spin={frame * 0.004} radius={s} />
        ))}
      {age >= 0 && age < 40 && (
        <>
          <Glow color="#ffffff" scale={(a.scale ?? 0.3) * 8 * (1 - age / 40)} opacity={1 - age / 40} />
          <Burst age={age} color="#d9d9d9" />
        </>
      )}
    </group>
  );
};

// ------------------------------------------------------------------ SUN ----
const sunVertex = `varying vec3 vPos; varying vec3 vN; varying vec3 vV;
  void main(){ vPos = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const sunFragment = `
  uniform float time; uniform float power; uniform float red;
  varying vec3 vPos; varying vec3 vN; varying vec3 vV;
  float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.1; a *= 0.5; } return v; }
  void main(){
    float n = fbm(vPos * 3.0 + vec3(time * 0.01, time * 0.013, -time * 0.008));
    float n2 = fbm(vPos * 9.0 - vec3(time * 0.02));
    vec3 hot = mix(vec3(1.0, 0.55, 0.12), vec3(1.0, 0.95, 0.75), n);
    hot = mix(hot, vec3(1.0, 0.35, 0.05), smoothstep(0.55, 0.75, n2) * 0.5);
    vec3 giant = mix(vec3(0.75, 0.1, 0.02), vec3(1.0, 0.45, 0.15), n);
    vec3 col = mix(hot, giant, red);
    float limb = 0.55 + 0.45 * max(dot(vN, vV), 0.0);
    gl_FragColor = vec4(col * limb * (0.08 + 1.6 * power), 1.0);
  }`;

const SunActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const { frame } = ctx;
  const off = a.off ? cue(ctx, a.off, ctx.dur / 2) : Infinity;
  const power = 1 - ramp(frame, off, off + 5);
  let grow = 1;
  let red = 0;
  if (a.giant) {
    const g = cue(ctx, a.giant.at, 20);
    const t = interpolate(frame, [g, g + (a.giant.dur ?? 120)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    grow = 1 + ((a.giant.to ?? 3) - 1) * t;
    red = t;
  }
  const uniforms = useMemo(() => ({ time: { value: 0 }, power: { value: 1 }, red: { value: 0 } }), []);
  uniforms.time.value = frame;
  uniforms.power.value = power;
  uniforms.red.value = red;
  const col = a.collapse ? cue(ctx, a.collapse, ctx.dur / 2) : Infinity;
  const shrink = 1 - ramp(frame, col - 20, col);
  if (a.collapse && frame >= col) {
    const ca = frame - col;
    return ca < 40 ? (
      <group position={actorPos(ctx, a)}>
        <Glow color="#ffffff" scale={14 * (1 - ca / 40) + 1} opacity={1 - ca / 40} />
        <Burst age={ca} color="#9ad7ff" count={60} speed={0.12} />
      </group>
    ) : null;
  }
  const glowCol = a.blue ? "#7cc6ff" : red > 0.5 ? "#ff4d1a" : "#ffb703";
  const age = frame - off;
  return (
    <group position={actorPos(ctx, a)} scale={(a.scale ?? 1) * grow * shrink}>
      <mesh>
        <sphereGeometry args={[1, 96, 96]} />
        <shaderMaterial uniforms={uniforms} vertexShader={sunVertex} fragmentShader={sunFragment} toneMapped={false} />
      </mesh>
      {a.blue && <Glow color="#bde0ff" scale={2.4} opacity={0.9} />}
      {a.flare && (
        <mesh position={[0, -0.95, 0.2]} rotation={[0, 0, Math.sin(frame * 0.05) * 0.2]} scale={[0.5, 1 + Math.sin(frame * 0.12) * 0.25, 0.5]}>
          <torusGeometry args={[0.45, 0.07, 12, 48, Math.PI]} />
          <meshBasicMaterial color="#ffcf66" transparent opacity={0.85} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      )}
      <Glow color="#fff1b8" scale={3.0} opacity={0.9 * power} />
      <Glow color={glowCol} scale={6.5} opacity={0.55 * power} />
      {/* rotating corona streamers */}
      {power > 0.01 &&
        Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} rotation={[0, 0, (i / 10) * Math.PI * 2 + frame * 0.003]}>
            <planeGeometry args={[0.08, 2.6 + Math.sin(frame * 0.05 + i) * 0.4]} />
            <meshBasicMaterial color={glowCol} transparent opacity={0.12 * power} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
      {age >= 0 && age < 30 && <Glow color="#ffffff" scale={12 * (1 - age / 30) + 2} opacity={1 - age / 30} />}
    </group>
  );
};

// ------------------------------------------------------------ BLACK HOLE ----
const diskVertex = `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const diskFragment = `
  uniform float time; uniform float inner; uniform float outer; uniform float boost;
  varying vec3 vP;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  void main(){
    float r = length(vP.xy);
    float ang = atan(vP.y, vP.x);
    float t = (r - inner) / (outer - inner);
    float swirl = noise(vec2(ang * 6.0 + time * 0.12 / (r * 0.5), r * 7.0)) * 0.6 + noise(vec2(ang * 18.0 + time * 0.25 / r, r * 20.0)) * 0.4;
    float bright = pow(1.0 - clamp(t, 0.0, 1.0), 1.7) * smoothstep(0.0, 0.06, t);
    float doppler = 1.0 + 0.6 * sin(ang);
    vec3 col = mix(vec3(1.0, 0.97, 0.88), vec3(1.0, 0.6, 0.2), smoothstep(0.0, 0.35, t));
    col = mix(col, vec3(0.75, 0.18, 0.05), smoothstep(0.35, 1.0, t));
    gl_FragColor = vec4(col * bright * (0.45 + 0.9 * swirl) * doppler * boost, 1.0);
  }`;

const Disk: React.FC<{ inner: number; outer: number; time: number; boost?: number }> = ({ inner, outer, time, boost = 1.6 }) => {
  const uniforms = useMemo(() => ({ time: { value: 0 }, inner: { value: inner }, outer: { value: outer }, boost: { value: boost } }), [inner, outer, boost]);
  uniforms.time.value = time;
  return (
    <mesh>
      <ringGeometry args={[inner, outer, 192, 4]} />
      <shaderMaterial uniforms={uniforms} vertexShader={diskVertex} fragmentShader={diskFragment} transparent blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

const BlackHoleActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const camera = useThree((s) => s.camera);
  const { frame } = ctx;
  const tilt = a.tilt ?? 0.25;
  const pos = actorPos(ctx, a);
  const appear = a.appear ? pop(frame, cue(ctx, a.appear, ctx.dur / 2) + 6, ctx.fps, 14) : 1;
  if (appear <= 0.001) return null;
  return (
    <group position={pos} scale={(a.scale ?? 1) * appear}>
      <Glow color="#ff7b2e" scale={a.blur ? 11 : 9} opacity={a.blur ? 0.45 : 0.25} />
      {/* accretion disk, seen almost edge-on */}
      <group rotation={[-Math.PI / 2 + tilt, 0, 0]}>
        <Disk inner={1.5} outer={4.4} time={frame} boost={a.blur ? 1.2 : 1.6} />
      </group>
      {/* lensed image of the far side + photon ring, always facing camera */}
      <group quaternion={camera.quaternion.clone()}>
        <Disk inner={1.02} outer={2.1} time={frame + 100} boost={a.blur ? 1.4 : 1.0} />
        <mesh>
          <ringGeometry args={[1.0, 1.06, 128]} />
          <meshBasicMaterial color="#fff4d6" transparent opacity={0.9} toneMapped={false} />
        </mesh>
      </group>
      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
    </group>
  );
};

/** Light streaks spiralling into the black hole. */
const RaysActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const start = cue(ctx, a.at, 0);
  if (ctx.frame < start) return null;
  const n = a.dense ? 26 : 14;
  return (
    <group position={actorPos(ctx, a)}>
      {Array.from({ length: n }, (_, i) => {
        const a0 = random(`ra${i}`) * Math.PI * 2;
        const yOff = (random(`ry${i}`) - 0.5) * 1.6;
        const head = ((ctx.frame - start) * 0.012 + random(`rt${i}`)) % 1;
        return (
          <group key={i}>
            {Array.from({ length: 10 }, (_, k) => {
              const t = head - k * 0.012;
              if (t < 0) return null;
              const r = 1.05 + 4.5 * Math.pow(1 - t, 1.4);
              const ang = a0 + t * 4.2;
              return (
                <mesh key={k} position={[Math.cos(ang) * r, yOff * (1 - t), Math.sin(ang) * r]}>
                  <sphereGeometry args={[0.035 * (1 - k / 10), 6, 6]} />
                  <meshBasicMaterial color={k === 0 ? "#ffffff" : "#ffd166"} transparent opacity={(1 - k / 10) * Math.min(1, (1 - t) * 6)} toneMapped={false} />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------ ASTRONAUT ----
const AstronautActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const s = anim(ctx, a.stretch, 1);
  const thin = 1 / Math.sqrt(s);
  const white = <meshStandardMaterial color="#f1f3f5" roughness={0.6} />;
  const limb = (pos: V3, rot: V3, len = 0.26) => (
    <mesh position={pos} rotation={rot}>
      <capsuleGeometry args={[0.055, len, 6, 12]} />
      {white}
    </mesh>
  );
  return (
    <group position={actorPos(ctx, a)} scale={(a.scale ?? 1) * 0.8}>
      <group scale={[thin, s, thin]} rotation={[0.2, ctx.frame * 0.02, Math.sin(ctx.frame * 0.03) * 0.15]}>
        {/* helmet */}
        <mesh position={[0, 0.42, 0]}>
          <sphereGeometry args={[0.15, 32, 32]} />
          {white}
        </mesh>
        <mesh position={[0, 0.42, 0.075]} scale={[1, 0.75, 0.6]}>
          <sphereGeometry args={[0.11, 32, 32]} />
          <meshStandardMaterial color="#1b263b" metalness={0.9} roughness={0.15} emissive="#ff9f1c" emissiveIntensity={0.15} />
        </mesh>
        {/* torso + backpack */}
        <mesh position={[0, 0.15, 0]}>
          <capsuleGeometry args={[0.13, 0.2, 8, 16]} />
          {white}
        </mesh>
        <mesh position={[0, 0.17, -0.13]}>
          <boxGeometry args={[0.22, 0.28, 0.1]} />
          <meshStandardMaterial color="#adb5bd" />
        </mesh>
        <mesh position={[0, 0.2, 0.12]}>
          <boxGeometry args={[0.1, 0.06, 0.02]} />
          <meshStandardMaterial color="#ff5a1f" emissive="#ff5a1f" emissiveIntensity={0.4} />
        </mesh>
        {limb([-0.19, 0.17, 0], [0, 0, 0.5])}
        {limb([0.19, 0.17, 0], [0, 0, -0.5])}
        {limb([-0.07, -0.16, 0], [0, 0, 0.08], 0.3)}
        {limb([0.07, -0.16, 0], [0, 0, -0.08], 0.3)}
      </group>
    </group>
  );
};

// --------------------------------------------------------- THEIA / DEBRIS ----
const TheiaActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const hit = cue(ctx, a.at, ctx.dur / 2);
  const t = interpolate(ctx.frame, [hit - 35, hit], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const age = ctx.frame - hit;
  const p = lerp3(a.from, a.to, t);
  return (
    <>
      {age < 0 && (
        <group position={p}>
          <RockPlanet kind="mars" spin={ctx.frame * 0.03} radius={a.scale ?? 0.5} />
          <Glow color="#ff7b2e" scale={(a.scale ?? 0.5) * 3} opacity={0.35} />
        </group>
      )}
      {age >= 0 && age < 70 && (
        <group position={a.to}>
          <Glow color="#fff1b8" scale={6 * (1 - age / 70) + 0.5} opacity={1 - age / 70} />
          <Burst age={age} color="#ff8c42" count={50} speed={0.05} />
        </group>
      )}
    </>
  );
};

const DebrisActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const c = cue(ctx, a.coalesce, ctx.dur * 0.55);
  const k = interpolate(ctx.frame, [c, c + 70], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const R = a.r ?? 1.9;
  const moonAng = ctx.frame * 0.02 + 0.8;
  const moonPos: V3 = [Math.cos(moonAng) * R, 0.1, Math.sin(moonAng) * R];
  return (
    <group position={actorPos(ctx, a)} rotation={[0.25, 0, 0]}>
      {Array.from({ length: 150 }, (_, i) => {
        const ang = random(`da${i}`) * Math.PI * 2 + ctx.frame * (0.03 / (0.8 + random(`dr${i}`)));
        const r = R * (0.75 + random(`dr${i}`) * 0.5);
        const ring: V3 = [Math.cos(ang) * r, (random(`dy${i}`) - 0.5) * 0.12, Math.sin(ang) * r];
        const pp = lerp3(ring, moonPos, k);
        return (
          <mesh key={i} position={pp}>
            <icosahedronGeometry args={[0.02 + random(`ds${i}`) * 0.03, 0]} />
            <meshStandardMaterial color={random(`dc${i}`) > 0.5 ? "#c9a27a" : "#8d8d8d"} emissive="#ff6a00" emissiveIntensity={0.6 * (1 - k)} />
          </mesh>
        );
      })}
      {k > 0.6 && (
        <group position={moonPos}>
          <RockPlanet kind="moon" spin={ctx.frame * 0.01} radius={0.26 * ramp(k, 0.6, 1)} />
        </group>
      )}
    </group>
  );
};

// ------------------------------------------------------ ORBITS / PULSES ----
const OrbitRing: React.FC<{ a: Actor }> = ({ a }) => (
  <mesh rotation={[Math.PI / 2, 0, 0]} position={a.center ?? [0, 0, 0]}>
    <torusGeometry args={[a.r, 0.006, 8, 200]} />
    <meshBasicMaterial color="#ffffff" transparent opacity={0.3} />
  </mesh>
);

const EarthOrbitActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const rel = a.release ? cue(ctx, a.release, ctx.dur / 2) : Infinity;
  const speed = a.speed ?? 0.03;
  const r = a.r ?? 1.5;
  const fa = Math.min(ctx.frame, rel);
  const ang = (a.phase ?? 0) + speed * fa;
  const base: V3 = [Math.cos(ang) * r, 0, Math.sin(ang) * r];
  const after = Math.max(0, ctx.frame - rel);
  const tan: V3 = [-Math.sin(ang), 0, Math.cos(ang)];
  const v = speed * r * (a.driftScale ?? 0.25); // slowed on screen so it stays in frame
  const pos: V3 = [base[0] + tan[0] * v * after, 0, base[2] + tan[2] * v * after];
  return (
    <>
      <group position={pos} scale={a.scale ?? 0.18}>
        <Globe spin={ctx.frame * 0.03} tilt={0.4} sunDir={[-pos[0], 1, -pos[2]]} sunPower={rel < ctx.frame ? a.dimAfter ?? 0.08 : a.sunPower ?? 1} ambient={0.15} />
      </group>
      {after > 0 &&
        Array.from({ length: 12 }, (_, i) => {
          const back = after - i * 3;
          if (back < 0) return null;
          return (
            <mesh key={i} position={[base[0] + tan[0] * v * back, 0, base[2] + tan[2] * v * back]}>
              <sphereGeometry args={[0.02, 6, 6]} />
              <meshBasicMaterial color="#4cc9f0" transparent opacity={0.6 - i * 0.045} />
            </mesh>
          );
        })}
    </>
  );
};

const PulseActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const every = a.every ?? 40;
  const t = (ctx.frame % every) / (every * 0.8);
  if (t > 1) return null;
  return (
    <>
      {Array.from({ length: 8 }, (_, k) => {
        const tt = t - k * 0.03;
        if (tt < 0) return null;
        return <Glow key={k} color="#fff1b8" scale={0.5 * (1 - k / 8)} opacity={1 - k / 8} position={lerp3(a.from, a.to, tt)} />;
      })}
    </>
  );
};

// --------------------------------------------------------------- COMPASS ----
const CompassActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const f = ctx.frame;
  const s = cue(ctx, a.spin, ctx.dur / 3);
  const k = ramp(f, s, s + 25);
  const chaos = (f - s) * 0.25 * k + Math.sin(f * 0.21) * 2.4 * k + Math.sin(f * 0.47) * 1.2 * k;
  const needle = Math.sin(f * 0.12) * 0.06 * (1 - k) + chaos;
  return (
    <group position={actorPos(ctx, a)} rotation={[0, 0.3, 0]}>
      <mesh position={[0, -0.08, 0]}>
        <cylinderGeometry args={[1.25, 1.3, 0.18, 96]} />
        <meshStandardMaterial color="#b08d57" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.1, 96]} />
        <meshStandardMaterial color="#f4ecd8" roughness={0.9} />
      </mesh>
      {Array.from({ length: 36 }, (_, i) => {
        const big = i % 9 === 0;
        const ang = (i / 36) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(ang) * 0.98, 0.03, -Math.cos(ang) * 0.98]} rotation={[0, -ang, 0]}>
            <boxGeometry args={[big ? 0.05 : 0.02, 0.01, big ? 0.16 : 0.08]} />
            <meshStandardMaterial color={i === 0 ? "#d00000" : "#333"} />
          </mesh>
        );
      })}
      <group position={[0, 0.09, 0]} rotation={[0, -needle, 0]}>
        <mesh position={[0, 0, -0.42]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.09, 0.84, 4]} />
          <meshStandardMaterial color="#d00000" metalness={0.3} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.09, 0.84, 4]} />
          <meshStandardMaterial color="#e9ecef" metalness={0.3} roughness={0.4} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.06, 0.06, 0.06, 24]} />
          <meshStandardMaterial color="#b08d57" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
      <mesh position={[0, 0.02, 0]} scale={[1, 0.25, 1]}>
        <sphereGeometry args={[1.12, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.12} roughness={0} metalness={0} />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------ SATELLITES ----
const SatellitesActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const fail = cue(ctx, a.fail, ctx.dur / 2);
  const k = ramp(ctx.frame, fail, fail + 30);
  return (
    <group position={actorPos(ctx, a)}>
      {Array.from({ length: 10 }, (_, i) => {
        const r = 1.4 + random(`sr${i}`) * 0.5 + k * random(`sd${i}`) * 0.4;
        const inc = (random(`si${i}`) - 0.5) * 2.2;
        const ang = random(`sa${i}`) * 6.28 + ctx.frame * (0.012 + random(`ss${i}`) * 0.01);
        const tumble = k * (ctx.frame - fail) * (0.05 + random(`st${i}`) * 0.1);
        const broken = k > 0.5 && random(`sb${i}`) > 0.3;
        const blink = Math.floor(ctx.frame / 8) % 2 === 0;
        return (
          <group key={i} rotation={[inc, 0, inc * 0.5]}>
            <group position={[Math.cos(ang) * r, 0, Math.sin(ang) * r]} rotation={[tumble, tumble * 0.7, 0]} scale={0.9}>
              <mesh>
                <boxGeometry args={[0.07, 0.07, 0.09]} />
                <meshStandardMaterial color="#d4a017" metalness={0.8} roughness={0.3} />
              </mesh>
              {[-1, 1].map((sd) => (
                <mesh key={sd} position={[sd * 0.13, 0, 0]}>
                  <boxGeometry args={[0.17, 0.005, 0.07]} />
                  <meshStandardMaterial color={broken ? "#7a0010" : "#1d3557"} emissive={broken ? "#ff0033" : "#0d3b66"} emissiveIntensity={broken && blink ? 1.2 : 0.3} metalness={0.4} />
                </mesh>
              ))}
              <Glow color={broken ? "#ff2a2a" : "#4cff8a"} scale={0.12} opacity={blink ? 1 : 0.2} />
            </group>
          </group>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------- WATER / ICE / LAND ----
const IcebergActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const m = anim(ctx, a.melt, 0);
  const s = 1 - m * 0.85;
  return (
    <group position={actorPos(ctx, a)}>
      <mesh position={[0, -0.25 * s, 0]} scale={[1.3 * s, 1.15 * s, 1.1 * s]} rotation={[0.2, ctx.frame * 0.002, 0.1]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#e3f4ff" flatShading roughness={0.35} emissive="#7cc6ff" emissiveIntensity={0.08} />
      </mesh>
      {/* drips */}
      {m > 0.02 &&
        Array.from({ length: 12 }, (_, i) => {
          const t = (ctx.frame * 0.04 + random(`dp${i}`)) % 1;
          const ang = random(`dq${i}`) * 6.28;
          return (
            <mesh key={i} position={[Math.cos(ang) * 0.9 * s, 0.6 * s - t * 0.7, Math.sin(ang) * 0.9 * s]}>
              <sphereGeometry args={[0.02, 6, 6]} />
              <meshStandardMaterial color="#9ad7ff" />
            </mesh>
          );
        })}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 20, 1, 1]} />
        <meshStandardMaterial color="#0b5c8a" transparent opacity={0.82} metalness={0.35} roughness={0.15} />
      </mesh>
      {/* fixed water-level line */}
      <mesh position={[0, 0.005, 1.6]}>
        <boxGeometry args={[4, 0.02, 0.02]} />
        <meshBasicMaterial color="#ffd166" toneMapped={false} />
      </mesh>
    </group>
  );
};

const terrainHeight = (x: number, z: number) => {
  const base = (x + 3.2) * 0.32;
  const hills = 0.35 * Math.sin(x * 1.1 + 0.5) * Math.cos(z * 0.8) + 0.18 * Math.sin(z * 2.1 + x);
  const mountains = 2.2 * Math.max(0, (x - 1.8) / 3.2) ** 1.5 * (0.6 + 0.4 * Math.sin(z * 1.3 + 1));
  return Math.max(-0.8, base + hills * Math.min(1, Math.max(0, x + 2) / 3) + mountains);
};

const TerrainActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(11, 11, 140, 140);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = terrainHeight(x, z);
      pos.setY(i, h);
      if (h < 0.05) c.set("#c2b280");
      else if (h < 0.9) c.set(a.rice ? ((Math.floor(x * 3) + Math.floor(z * 3)) % 2 ? "#8ac926" : "#6a994e") : "#6a994e");
      else if (h < 1.8) c.set("#3a5a40");
      else if (h < 2.6) c.set("#7f5539");
      else c.set("#e9ecef");
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [a.rice]);
  const level = anim(ctx, a.level, 0);
  return (
    <group position={actorPos(ctx, a)}>
      <mesh geometry={geom}>
        <meshStandardMaterial vertexColors roughness={0.9} flatShading />
      </mesh>
      {a.city &&
        Array.from({ length: 70 }, (_, i) => {
          const x = -2.9 + random(`bx${i}`) * 2.6;
          const z = -3.5 + random(`bz${i}`) * 7;
          const h = 0.15 + random(`bh${i}`) ** 2 * 1.3;
          const y = terrainHeight(x, z);
          return (
            <mesh key={i} position={[x, y + h / 2, z]}>
              <boxGeometry args={[0.16, h, 0.16]} />
              <meshStandardMaterial color={random(`bc${i}`) > 0.5 ? "#adb5bd" : "#6c757d"} emissive="#ffd166" emissiveIntensity={0.05} />
            </mesh>
          );
        })}
      {a.rice &&
        Array.from({ length: 24 }, (_, i) => {
          const x = -2.6 + random(`hx${i}`) * 2.4;
          const z = -3.5 + random(`hz${i}`) * 7;
          const y = terrainHeight(x, z);
          return (
            <group key={i} position={[x, y, z]}>
              <mesh position={[0, 0.06, 0]}>
                <boxGeometry args={[0.12, 0.12, 0.12]} />
                <meshStandardMaterial color="#f4ecd8" />
              </mesh>
              <mesh position={[0, 0.15, 0]} rotation={[0, Math.PI / 4, 0]}>
                <coneGeometry args={[0.11, 0.1, 4]} />
                <meshStandardMaterial color="#9c2c13" />
              </mesh>
            </group>
          );
        })}
      <mesh position={[0, level, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#1b6ca8" transparent opacity={0.88} metalness={0.3} roughness={0.2} />
      </mesh>
    </group>
  );
};

const OceanIceActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => {
  const th = anim(ctx, a.thick, 0.3);
  return (
    <group position={actorPos(ctx, a)} scale={a.scale ?? 0.7}>
      <mesh position={[0, -0.6, 0]}>
        <boxGeometry args={[4.4, 2.2, 2.2]} />
        <meshStandardMaterial color="#0a4f7a" transparent opacity={0.75} emissive="#06304d" emissiveIntensity={0.5} roughness={0.1} />
      </mesh>
      <mesh position={[0, 0.5 + th / 2 - 0.02, 0]}>
        <boxGeometry args={[4.42, th, 2.22]} />
        <meshStandardMaterial color="#e8f6ff" roughness={0.3} emissive="#9ad7ff" emissiveIntensity={0.12} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const x = Math.sin(ctx.frame * 0.03 + i * 1.7) * 1.8;
        const y = -1.3 + random(`fy${i}`) * 1.2;
        return (
          <mesh key={i} position={[x, y, (random(`fz${i}`) - 0.5) * 1.6]} rotation={[0, Math.cos(ctx.frame * 0.03 + i * 1.7) > 0 ? 0 : Math.PI, 0]} scale={[0.12, 0.05, 0.05]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#ff9f1c" emissive="#ff6a00" emissiveIntensity={0.3} />
          </mesh>
        );
      })}
      {/* snow falling above */}
      {Array.from({ length: 50 }, (_, i) => {
        const y = 3 - ((ctx.frame * 0.02 + random(`sy${i}`) * 3) % 3);
        return (
          <mesh key={`s${i}`} position={[(random(`sx${i}`) - 0.5) * 6, y, (random(`sz${i}`) - 0.5) * 3]}>
            <sphereGeometry args={[0.02, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        );
      })}
    </group>
  );
};

const WindActor: React.FC<{ a: Actor; ctx: Ctx }> = ({ a, ctx }) => (
  <group position={actorPos(ctx, a)}>
    <SolarWind frame={ctx.frame} shield={anim(ctx, a.shield, 1)} />
  </group>
);

// ---------------------------------------------------------------- SCENE ----
const renderActor = (a: Actor, i: number, ctx: Ctx, sun: V3) => {
  switch (a.type) {
    case "earth": return <EarthActor key={i} a={a} ctx={ctx} sun={sun} />;
    case "core": return <CoreActor key={i} a={a} ctx={ctx} />;
    case "moon": return <MoonActor key={i} a={a} ctx={ctx} />;
    case "mars": return <group key={i} position={actorPos(ctx, a)}><RockPlanet kind="mars" spin={ctx.frame * 0.01} radius={a.scale ?? 1} atmo /></group>;
    case "sun": return <SunActor key={i} a={a} ctx={ctx} />;
    case "blackhole": return <BlackHoleActor key={i} a={a} ctx={ctx} />;
    case "rays": return <RaysActor key={i} a={a} ctx={ctx} />;
    case "astronaut": return <AstronautActor key={i} a={a} ctx={ctx} />;
    case "theia": return <TheiaActor key={i} a={a} ctx={ctx} />;
    case "debris": return <DebrisActor key={i} a={a} ctx={ctx} />;
    case "orbit": return <OrbitRing key={i} a={a} />;
    case "earthOrbit": return <EarthOrbitActor key={i} a={a} ctx={ctx} />;
    case "pulse": return <PulseActor key={i} a={a} ctx={ctx} />;
    case "compass": return <CompassActor key={i} a={a} ctx={ctx} />;
    case "satellites": return <SatellitesActor key={i} a={a} ctx={ctx} />;
    case "iceberg": return <IcebergActor key={i} a={a} ctx={ctx} />;
    case "terrain": return <TerrainActor key={i} a={a} ctx={ctx} />;
    case "oceanIce": return <OceanIceActor key={i} a={a} ctx={ctx} />;
    case "wind": return <WindActor key={i} a={a} ctx={ctx} />;
    default: return null;
  }
};

const SKY: Record<string, string> = {
  space: C.bg,
  day: "linear-gradient(180deg, #4a90c9 0%, #9cc8e8 55%, #e8d8c0 100%)",
  night: "linear-gradient(180deg, #050a1a 0%, #0d1b33 60%, #1b2b48 100%)",
  desk: "radial-gradient(circle at 50% 45%, #5a3a22 0%, #2a1a0e 70%)",
};

const titleText = (color: string): React.CSSProperties => ({
  fontSize: 110,
  fontWeight: 800,
  lineHeight: 1.05,
  color,
  textShadow: "0 8px 40px rgba(0,0,0,0.85)",
});

export const SpaceScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sp = seg.space ?? {};
  const ctx: Ctx = { frame, fps, dur, words: seg.words };
  const actors: Actor[] = sp.actors ?? [];
  const sun: V3 = sp.sun ?? [4, 2, 5];

  const cam = sp.cam ?? {};
  const t = interpolate(frame, [0, dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const camPos = lerp3(cam.from ?? [0, 0, 5.2], cam.to ?? cam.from ?? [0, 0, 5.2], t);
  const look: V3 = cam.look ?? [0, -0.6, 0];

  const types = new Set(actors.map((a) => a.type));
  const sky = sp.sky ?? (types.has("terrain") || types.has("iceberg") ? "day" : types.has("oceanIce") ? "night" : types.has("compass") ? "desk" : "space");

  // scene light follows a sun that switches off
  const offSun = actors.find((a) => a.type === "sun" && a.off);
  const lightPower = offSun ? 1 - ramp(frame, cue(ctx, offSun.off, dur / 2), cue(ctx, offSun.off, dur / 2) + 6) : 1;

  const flashAt = sp.flash ? cue(ctx, sp.flash, -100) : -100;
  const flash = frame >= flashAt ? interpolate(frame, [flashAt, flashAt + 10], [0.85, 0], clamp) : 0;
  const shakeAt = sp.shake ? cue(ctx, sp.shake, -100) : -100;
  const s = sp.shake ? shake(frame, shakeAt, 38, 16) : { x: 0, y: 0, r: 0 };
  const boomAt = sp.boom ? cue(ctx, sp.boom, -100) : -100;

  const l1 = pop(frame, 2, fps);
  const l2 = pop(frame, 8, fps);

  return (
    <AbsoluteFill style={{ background: SKY[sky] ?? C.bg }}>
      <AbsoluteFill style={{ transform: `translate(${s.x}px,${s.y}px) rotate(${s.r}deg)` }}>
        <ThreeCanvas width={width} height={height} camera={{ fov: 45, near: 0.05, far: 300 }}>
          <Camera pos={camPos} look={look} />
          <ambientLight intensity={(sp.ambient ?? (sky === "space" ? 0.3 : 0.65)) * Math.max(0.15, lightPower)} />
          <directionalLight position={sun} intensity={(sky === "space" ? 2.2 : 1.8) * lightPower} />
          {sky !== "space" && <hemisphereLight args={["#bfe3ff", "#3a2e1f", 0.5]} />}
          {(sky === "space" || sky === "night") && <Stars />}
          {actors.map((a, i) => renderActor(a, i, ctx, sun))}
        </ThreeCanvas>
      </AbsoluteFill>

      {sp.title && (
        <div style={{ position: "absolute", top: 170, width: "100%", textAlign: "center", transform: `translate(${s.x * 0.5}px, ${s.y * 0.5}px)` }}>
          <div style={{ ...titleText(C.white), transform: `scale(${l1})` }}>{sp.title[0]}</div>
          <div style={{ ...titleText(frame >= shakeAt && shakeAt > 0 ? C.red : C.hot), transform: `scale(${l2})` }}>{sp.title[1]}</div>
        </div>
      )}
      {sp.countdown && (
        <div style={{ position: "absolute", top: 180, width: "100%", textAlign: "center" }}>
          {(() => {
            const left = Math.max(0, sp.countdown.from * (1 - frame / (dur * 0.92)));
            const m = Math.floor(left / 60);
            const sec = Math.floor(left % 60);
            return (
              <span style={{ fontSize: 130, fontWeight: 800, color: left < 30 ? C.red : C.yellow, fontVariantNumeric: "tabular-nums", textShadow: "0 6px 30px rgba(0,0,0,0.8)" }}>
                {String(m).padStart(2, "0")}:{String(sec).padStart(2, "0")}
              </span>
            );
          })()}
        </div>
      )}
      {sp.heading && (
        <div style={{ position: "absolute", top: 170, width: "100%", textAlign: "center", fontSize: 68, fontWeight: 800, opacity: l1, textShadow: "0 6px 30px rgba(0,0,0,0.7)" }}>{sp.heading}</div>
      )}
      <Pills pills={sp.pills ?? []} seg={seg} dur={dur} />
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      {sp.boom && <Sfx at={boomAt} name="boom" volume={0.8} />}
      {sp.title && sp.boom && <Sfx at={boomAt - 54} name="riser" volume={0.45} />}
    </AbsoluteFill>
  );
};

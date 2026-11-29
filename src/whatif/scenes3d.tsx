import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Camera, Globe, Stars } from "./three";
import { Sfx } from "./Sfx";
import { C, clamp, pop, ramp, shake, wordFrame, type SceneProps } from "./helpers";

const Canvas3D: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 45, near: 0.1, far: 200 }}>
      {children}
    </ThreeCanvas>
  );
};

const bigText = (color: string): React.CSSProperties => ({
  fontSize: 120,
  fontWeight: 800,
  lineHeight: 1.05,
  color,
  textShadow: "0 8px 40px rgba(0,0,0,0.8)",
});

const Pill: React.FC<{ p: number; bg: string; children: React.ReactNode; style?: React.CSSProperties }> = ({
  p,
  bg,
  children,
  style,
}) => (
  <div
    style={{
      position: "absolute",
      padding: "18px 34px",
      borderRadius: 28,
      background: bg,
      fontSize: 50,
      fontWeight: 800,
      lineHeight: 1.15,
      textAlign: "center",
      boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
      transform: `scale(${p})`,
      opacity: Math.min(1, p * 2),
      ...style,
    }}
  >
    {children}
  </div>
);

// ---------------------------------------------------------------- HOOK ----
export const HookScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stop = wordFrame(seg.words, "ngừng", fps, Math.round(dur * 0.4));
  const spin = Math.min(frame, stop) * 0.09;
  const s = shake(frame, stop, 45, 14);
  const flash = frame >= stop ? interpolate(frame, [stop, stop + 10], [0.9, 0], clamp) : 0;
  const red = ramp(frame, stop, stop + 15);
  const line1 = pop(frame, 2, fps);
  const line2 = pop(frame, 8, fps);
  const camZ = interpolate(frame, [0, dur], [5.4, 4.6]);
  const arcs = 1 - ramp(frame, stop, stop + 4);

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{ transform: `translate(${s.x}px,${s.y}px) rotate(${s.r}deg)` }}>
        <Canvas3D>
          <Camera pos={[0, 0, camZ]} look={[0, -0.6, 0]} />
          <ambientLight intensity={0.15} />
          <directionalLight position={[5, 2, 2.5]} intensity={2.6} />
          <Stars />
          <Globe spin={spin} sunDir={[5, 2, 2.5]} ambient={0.06} />
        </Canvas3D>
        {/* spinning motion arcs around the globe until it stops */}
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: arcs }}>
          <g transform={`translate(540 720) rotate(${frame * 9})`}>
            {[0, 120, 240].map((a) => (
              <path
                key={a}
                d="M 0 -500 A 500 500 0 0 1 433 -250"
                transform={`rotate(${a})`}
                stroke={C.cyan}
                strokeWidth={10}
                strokeLinecap="round"
                fill="none"
                opacity={0.7}
              />
            ))}
          </g>
        </svg>
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background: "radial-gradient(circle at 50% 40%, transparent 35%, rgba(239,35,60,0.6) 100%)",
          opacity: red,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 170,
          width: "100%",
          textAlign: "center",
          transform: `translate(${s.x * 0.5}px, ${s.y * 0.5}px)`,
        }}
      >
        <div style={{ ...bigText(C.white), transform: `scale(${line1})` }}>NẾU TRÁI ĐẤT</div>
        <div style={{ ...bigText(frame >= stop ? C.red : C.hot), transform: `scale(${line2})` }}>
          NGỪNG QUAY?
        </div>
      </div>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <Sfx at={stop - 54} name="riser" volume={0.5} />
      <Sfx at={stop} name="boom" volume={0.9} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------ DAY/NIGHT ----
export const DayNightScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const SLOW = 75;
  const f = Math.min(frame, SLOW);
  const spin = 0.05 * (f - (f * f) / (2 * SLOW)) + 2;
  const yearAt = wordFrame(seg.words, "dài", fps, Math.round(dur * 0.4));
  const dayAt = wordFrame(seg.words, "sáu", fps, Math.round(dur * 0.6), 0);
  const nightAt = wordFrame(seg.words, "sáu", fps, Math.round(dur * 0.8), 1);
  const top = pop(frame, 3, fps);
  const year = pop(frame, yearAt, fps);
  const day = pop(frame, dayAt, fps);
  const night = pop(frame, nightAt, fps);
  const camZ = interpolate(frame, [0, dur], [5.2, 4.7]);

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Canvas3D>
        <Camera pos={[0, 0, camZ]} look={[0, -0.6, 0]} />
        <ambientLight intensity={0.04} />
        <directionalLight position={[6, 0.6, 1.5]} intensity={3.2} />
        <Stars />
        <Globe spin={spin} tilt={0.2} sunDir={[6, 0.6, 1.5]} ambient={0.03} />
      </Canvas3D>
      {/* sun glow at the right edge, frost tint at the left */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(circle at 115% 38%, rgba(255,190,80,0.95) 0%, rgba(255,120,30,0.35) 25%, transparent 55%)",
        }}
      />
      <AbsoluteFill
        style={{
          background: "linear-gradient(90deg, rgba(76,201,240,0.28) 0%, transparent 40%)",
          opacity: night,
        }}
      />
      <AbsoluteFill
        style={{
          background: "linear-gradient(270deg, rgba(255,90,31,0.3) 0%, transparent 45%)",
          opacity: day,
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 170,
          width: "100%",
          textAlign: "center",
          fontSize: 76,
          fontWeight: 800,
          opacity: top,
          transform: `translateY(${(1 - top) * -40}px)`,
          textShadow: "0 6px 30px rgba(0,0,0,0.8)",
        }}
      >
        NGÀY & ĐÊM <span style={{ color: C.yellow }}>KÉO DÀI</span>
      </div>
      <Pill p={year} bg={C.yellow} style={{ top: 300, left: 190, right: 190, color: "#111" }}>
        1 NGÀY = 1 NĂM
      </Pill>
      <Pill p={day} bg="rgba(255,90,31,0.92)" style={{ top: 760, right: 50 }}>
        ☀️ 6 tháng
        <br />
        ban ngày
      </Pill>
      <Pill p={night} bg="rgba(30,80,160,0.92)" style={{ top: 760, left: 50 }}>
        🌙 6 tháng
        <br />
        ban đêm
      </Pill>
      <Sfx at={yearAt} name="pop" volume={0.6} />
      <Sfx at={dayAt} name="whoosh" volume={0.5} />
      <Sfx at={nightAt} name="whoosh" volume={0.5} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- POLES ----
export const PolesScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const mixAt = wordFrame(seg.words, "dồn", fps, 20);
  const poleAt = wordFrame(seg.words, "hai", fps, mixAt + 15);
  const landAt = wordFrame(seg.words, "siêu", fps, Math.round(dur * 0.6));
  const mix = ramp(frame, mixAt, mixAt + 45);
  const pole = pop(frame, poleAt + 10, fps);
  const land = pop(frame, landAt, fps);
  const camZ = interpolate(frame, [0, dur], [4.9, 4.4]);

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Canvas3D>
        <Camera pos={[0, 0, camZ]} look={[0, -0.55, 0]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[3, 2, 5]} intensity={2} />
        <Stars />
        <Globe spin={frame * 0.012} polesMix={mix} tilt={0.35} sunDir={[3, 2, 5]} ambient={0.15} />
      </Canvas3D>
      <Pill p={pole} bg="rgba(20,70,160,0.92)" style={{ top: 190, left: 170, right: 170 }}>
        🌊 Đại dương cực Bắc
      </Pill>
      <Pill p={land} bg="rgba(201,140,50,0.95)" style={{ top: 680, left: 230, right: 230 }}>
        SIÊU LỤC ĐỊA
      </Pill>
      <Pill p={pole} bg="rgba(20,70,160,0.92)" style={{ top: 1100, left: 170, right: 170 }}>
        🌊 Đại dương cực Nam
      </Pill>
      <Sfx at={mixAt} name="riser" volume={0.4} />
      <Sfx at={landAt} name="pop" volume={0.6} />
    </AbsoluteFill>
  );
};

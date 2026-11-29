import React, { useContext } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { Sfx } from "./Sfx";
import { C, TimelineCtx, clamp, pop, ramp, shake, wordFrame, type SceneProps } from "./helpers";

const heading = (p: number): React.CSSProperties => ({
  position: "absolute",
  top: 170,
  width: "100%",
  textAlign: "center",
  fontSize: 64,
  fontWeight: 800,
  letterSpacing: 2,
  opacity: p,
  transform: `translateY(${(1 - p) * -40}px)`,
  textShadow: "0 6px 30px rgba(0,0,0,0.7)",
});

const fmt = (n: number) => Math.round(n).toLocaleString("de-DE"); // 1.600

// ---------------------------------------------------------------- SPEED ----
export const SpeedScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const end = wordFrame(seg.words, "sáu", fps, Math.round(dur * 0.8)) + 12;
  const k = interpolate(frame, [6, end], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const value = 1600 * k;
  const s = shake(frame, end, 14, 20);
  const head = pop(frame, 2, fps);
  const MAX = 2000;
  const A0 = -210;
  const SWEEP = 240;
  const ang = A0 + (SWEEP * value) / MAX;
  const R = 380;
  const polar = (a: number, r: number) => [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r];
  const arc = (a1: number, a2: number, r: number) => {
    const [x1, y1] = polar(a1, r);
    const [x2, y2] = polar(a2, r);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${x2} ${y2}`;
  };

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, #24123a 0%, #05060b 70%)" }}>
      {/* warp lines */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 80 }, (_, i) => {
          const a = random(`w${i}`) * Math.PI * 2;
          const t = (random(`o${i}`) + frame * (0.006 + k * 0.03)) % 1;
          const r1 = 120 + t * t * 1300;
          const r2 = r1 + 40 + t * 260 * (0.3 + k);
          return (
            <line
              key={i}
              x1={540 + Math.cos(a) * r1}
              y1={720 + Math.sin(a) * r1}
              x2={540 + Math.cos(a) * r2}
              y2={720 + Math.sin(a) * r2}
              stroke={i % 3 ? "#ffffff" : C.hot}
              strokeWidth={3 + t * 5}
              opacity={0.15 + t * 0.5}
            />
          );
        })}
      </svg>
      <div style={heading(head)}>TỐC ĐỘ CỦA BẠN LÚC NÀY</div>
      <div style={{ position: "absolute", inset: 0, transform: `translate(${s.x}px,${s.y}px)` }}>
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          <defs>
            <linearGradient id="g" x1="0" x2="1">
              <stop offset="0" stopColor={C.yellow} />
              <stop offset="1" stopColor={C.red} />
            </linearGradient>
          </defs>
          <g transform="translate(540 690)">
            <path d={arc(A0, A0 + SWEEP, R)} stroke="rgba(255,255,255,0.12)" strokeWidth={44} fill="none" strokeLinecap="round" />
            {value > 1 && (
              <path d={arc(A0, ang, R)} stroke="url(#g)" strokeWidth={44} fill="none" strokeLinecap="round" />
            )}
            {Array.from({ length: 11 }, (_, i) => {
              const a = A0 + (SWEEP * i) / 10;
              const [x1, y1] = polar(a, R - 50);
              const [x2, y2] = polar(a, R - 80);
              const [tx, ty] = polar(a, R - 125);
              return (
                <g key={i}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth={6} opacity={0.6} />
                  {i % 2 === 0 && (
                    <text x={tx} y={ty + 12} fill={C.muted} fontSize={34} fontWeight={600} textAnchor="middle">
                      {i * 200}
                    </text>
                  )}
                </g>
              );
            })}
            <g transform={`rotate(${ang})`}>
              <path d="M 0 -14 L 300 0 L 0 14 Z" fill={C.yellow} />
            </g>
            <circle r={34} fill={C.yellow} />
          </g>
        </svg>
        <div style={{ position: "absolute", top: 915, width: "100%", textAlign: "center" }}>
          <div style={{ fontSize: 200, fontWeight: 800, lineHeight: 1, color: k >= 1 ? C.yellow : C.white }}>
            {fmt(value)}
          </div>
          <div style={{ fontSize: 60, fontWeight: 800, color: C.hot }}>km/h</div>
        </div>
      </div>
      <Sfx at={4} name="riser" volume={0.35} />
      <Sfx at={end} name="boom" volume={0.45} />
    </AbsoluteFill>
  );
};

// -------------------------------------------------------------- COMPARE ----
const ROWS = [
  { icon: "🚶", label: "Đi bộ", v: 5 },
  { icon: "🚗", label: "Ô tô", v: 120 },
  { icon: "🚄", label: "Tàu cao tốc", v: 350 },
  { icon: "✈️", label: "Máy bay", v: 900 },
  { icon: "🌏", label: "BẠN", v: 1600 },
];

export const CompareScene: React.FC<SceneProps> = ({ seg }) => {
  const rows: typeof ROWS = seg.rows ?? ROWS;
  const max = Math.max(...rows.map((r) => r.v));
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = pop(frame, 0, fps);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0b1026 0%, #05060b 100%)" }}>
      <div style={heading(head)}>{seg.heading ?? "SO VỚI..."}</div>
      {rows.map((r, i) => {
        const start = 4 + i * 7;
        const p = pop(frame, start, fps, 16);
        const you = i === rows.length - 1;
        const pulse = you ? 1 + Math.sin(frame * 0.4) * 0.03 : 1;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              top: 320 + i * (rows.length > 4 ? 170 : 200),
              left: 70,
              right: 70,
              opacity: Math.min(1, p * 2),
              transform: `translateX(${(1 - p) * -200}px) scale(${pulse})`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: you ? 54 : 44,
                fontWeight: 800,
                color: you ? C.red : C.white,
                marginBottom: 12,
              }}
            >
              <span>
                {r.icon} {r.label}
              </span>
              <span>{seg.decimals ? (r.v * Math.min(1, p)).toFixed(seg.decimals).replace(".", ",") : fmt(r.v * Math.min(1, p))}{seg.unit ?? " km/h"}</span>
            </div>
            <div style={{ height: you ? 70 : 52, borderRadius: 40, background: "rgba(255,255,255,0.1)" }}>
              <div
                style={{
                  width: `${Math.max(2, (r.v / max) * 100) * Math.min(1, p)}%`,
                  height: "100%",
                  borderRadius: 40,
                  background: you ? `linear-gradient(90deg, ${C.hot}, ${C.red})` : C.cyan,
                  boxShadow: you ? `0 0 40px ${C.red}` : "none",
                }}
              />
            </div>
            <Sfx at={start} name="pop" volume={0.35} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- FLING ----
const THINGS = ["🧍", "🚗", "🏠", "🌳", "🚌", "🐄", "🚲", "🧍‍♀️", "🛵", "📦", "🌴", "🚙"];

const Skyline: React.FC<{ color: string; seed: string; base: number; maxH: number }> = ({ color, seed, base, maxH }) => (
  <>
    {Array.from({ length: 14 }, (_, i) => {
      const w = 70 + random(`${seed}w${i}`) * 60;
      const h = 150 + random(`${seed}h${i}`) * maxH;
      return (
        <rect key={i} x={i * 80 - 20} y={base - h} width={w} height={h} fill={color} />
      );
    })}
  </>
);

export const FlingScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stopAt = wordFrame(seg.words, "dừng", fps, 10);
  const trig = wordFrame(seg.words, "không", fps, Math.round(dur * 0.3));
  const eastAt = wordFrame(seg.words, "đông", fps, Math.round(dur * 0.85));
  const s = shake(frame, trig, 40, 25);
  const stamp = pop(frame, stopAt, fps, 9) * (1 - ramp(frame, trig - 4, trig + 4));
  const east = pop(frame, eastAt, fps, 10);
  const age = frame - trig;
  const GROUND = 1560;

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #1b0f2e 0%, #6b2a4a 55%, #ff7b3a 100%)", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${s.x}px,${s.y}px) rotate(${s.r}deg)` }}>
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          <Skyline color="#3a1d3f" seed="a" base={GROUND} maxH={450} />
          <Skyline color="#24122b" seed="b" base={GROUND} maxH={260} />
          <rect x={-100} y={GROUND} width={1300} height={400} fill="#120a16" />
          {/* dust burst kicked up when everything is flung */}
          {age > 0 &&
            Array.from({ length: 45 }, (_, i) => {
              const a = age - random(`ud${i}`) * 8;
              if (a < 0) return null;
              const x = random(`ux${i}`) * 1100 + a * (10 + random(`uv${i}`) * 18);
              const y = GROUND - 20 - a * (1 + random(`uy${i}`) * 4);
              const r = 30 + a * (2 + random(`ur${i}`) * 3);
              return <circle key={`u${i}`} cx={x} cy={y} r={r} fill="#c9a27a" opacity={Math.max(0, 0.35 - a * 0.008)} />;
            })}
          {/* speed streaks after the stop */}
          {age > 0 &&
            Array.from({ length: 40 }, (_, i) => {
              const y = random(`sy${i}`) * 1500 + 200;
              const len = 150 + random(`sl${i}`) * 300;
              const x = ((random(`sx${i}`) * 1400 + age * (50 + random(`sv${i}`) * 40)) % 1600) - 300;
              return <rect key={i} x={x} y={y} width={len} height={4} fill="#fff" opacity={0.35} rx={2} />;
            })}
        </svg>

        {/* things on the ground, then flung east */}
        {THINGS.map((e, i) => {
          const size = 90 + random(`fs${i}`) * 70;
          const x0 = 40 + (i / THINGS.length) * 1000;
          const y0 = GROUND - size + 10;
          const delay = random(`fd${i}`) * 6;
          const a = Math.max(0, age - delay);
          const vx = 18 + random(`fv${i}`) * 14;
          const vy = 14 + random(`fy${i}`) * 16;
          const x = x0 + vx * a + 0.5 * a * a;
          const y = y0 - (vy * a - 0.35 * a * a * 0.5);
          const rot = a * (6 + random(`fr${i}`) * 14);
          return (
            <div
              key={i}
              style={{ position: "absolute", left: x, top: y, fontSize: size, transform: `rotate(${rot}deg)` }}
            >
              {e}
            </div>
          );
        })}
        {/* debris stream from the left */}
        {age > 0 &&
          Array.from({ length: 26 }, (_, i) => {
            const born = i * 4;
            const a = age - born;
            if (a < 0) return null;
            const x = -150 + a * (45 + random(`dx${i}`) * 25);
            if (x > 1200) return null;
            const y = 350 + random(`dy${i}`) * 1100 - a * 2;
            return (
              <div
                key={`d${i}`}
                style={{
                  position: "absolute",
                  left: x,
                  top: y,
                  fontSize: 60 + random(`dz${i}`) * 70,
                  transform: `rotate(${a * 15}deg)`,
                }}
              >
                {THINGS[i % THINGS.length]}
              </div>
            );
          })}
      </AbsoluteFill>

      <div
        style={{
          position: "absolute",
          top: 330,
          width: "100%",
          textAlign: "center",
          fontSize: 150,
          fontWeight: 800,
          color: C.red,
          transform: `scale(${stamp}) rotate(-6deg)`,
          opacity: stamp,
          textShadow: "0 0 40px rgba(0,0,0,0.6)",
        }}
      >
        🛑 DỪNG!
      </div>
      <div
        style={{
          position: "absolute",
          top: 250,
          width: "100%",
          textAlign: "center",
          fontSize: 110,
          fontWeight: 800,
          color: C.yellow,
          transform: `scale(${east}) translateX(${Math.sin(frame * 0.5) * 10}px)`,
          opacity: east,
          textShadow: "0 8px 30px rgba(0,0,0,0.7)",
        }}
      >
        PHÍA ĐÔNG ➜
      </div>
      <Sfx at={stopAt} name="pop" volume={0.5} />
      <Sfx at={trig} name="boom" volume={0.9} />
      <Sfx at={trig + 2} name="whoosh" volume={0.7} />
      <Sfx at={eastAt} name="whoosh" volume={0.6} />
    </AbsoluteFill>
  );
};

// ----------------------------------------------------------------- WIND ----
export const WindScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const windAt = wordFrame(seg.words, "gió", fps, Math.round(dur * 0.3));
  const fiveAt = wordFrame(seg.words, "năm", fps, Math.round(dur * 0.55));
  const stormAt = wordFrame(seg.words, "siêu", fps, Math.round(dur * 0.7));
  const wind = pop(frame, windAt, fps, 15);
  const storm = pop(frame, stormAt, fps, 15);
  const five = pop(frame, fiveAt, fps, 8);
  const s = shake(frame, fiveAt, 22, 16);
  const jitter = Math.sin(frame * 3.1) * 4;

  const Row: React.FC<{ p: number; icon: string; label: string; v: number; color: string }> = ({ p, icon, label, v, color }) => (
    <div style={{ marginBottom: 46, opacity: Math.min(1, p * 2), transform: `translateX(${(1 - p) * -150}px)` }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 44, fontWeight: 800, marginBottom: 12 }}>
        <span>
          {icon} {label}
        </span>
        <span style={{ color }}>{fmt(v * Math.min(1, p))} km/h</span>
      </div>
      <div style={{ height: 60, borderRadius: 30, background: "rgba(255,255,255,0.12)" }}>
        <div style={{ width: `${(v / 1600) * 100 * p}%`, height: "100%", borderRadius: 30, background: color, boxShadow: `0 0 30px ${color}` }} />
      </div>
    </div>
  );

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0d1b2a 0%, #2c3e57 60%, #415a77 100%)", overflow: "hidden" }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 140 }, (_, i) => {
          const y = random(`wy${i}`) * 1920;
          const len = 100 + random(`wl${i}`) * 350;
          const x = ((random(`wx${i}`) * 1600 + frame * (60 + random(`wv${i}`) * 70)) % 1700) - 400;
          return (
            <rect key={i} x={x} y={y + Math.sin(frame * 0.2 + i) * 6} width={len} height={3 + random(`wh${i}`) * 4} rx={3} fill="#fff" opacity={0.12 + random(`wo${i}`) * 0.35} />
          );
        })}
      </svg>
      {Array.from({ length: 10 }, (_, i) => {
        const x = ((random(`ex${i}`) * 1500 + frame * (35 + random(`ev${i}`) * 30)) % 1600) - 250;
        const y = 200 + random(`ey${i}`) * 1500 + Math.sin(frame * 0.15 + i) * 60;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, fontSize: 70 + random(`es${i}`) * 50, transform: `rotate(${frame * (10 + i * 3)}deg)` }}>
            {["🌳", "🏠", "🚗", "📦", "🪑", "🐄", "🛵", "🌴", "🚲", "🪵"][i]}
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 330,
          left: 60,
          right: 60,
          padding: "50px 50px 10px",
          borderRadius: 40,
          background: "rgba(5,8,20,0.75)",
          border: "2px solid rgba(255,255,255,0.15)",
          transform: `translate(${s.x + jitter}px, ${s.y}px)`,
        }}
      >
        <Row p={wind} icon="💨" label="Gió khi Trái Đất dừng" v={1600} color={C.red} />
        <Row p={storm} icon="🌀" label="Siêu bão mạnh nhất" v={345} color={C.cyan} />
        <div style={{ fontSize: 30, color: C.muted, marginBottom: 30, opacity: storm }}>
          Bão Patricia (2015): ~345 km/h
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 930,
          width: "100%",
          textAlign: "center",
          fontSize: 220,
          fontWeight: 800,
          color: C.yellow,
          transform: `scale(${five}) rotate(-8deg) translate(${s.x}px, ${s.y}px)`,
          opacity: five,
          textShadow: "0 10px 50px rgba(0,0,0,0.7)",
        }}
      >
        ≈ 5×
      </div>
      <Sfx at={0} name="whoosh" volume={0.6} />
      <Sfx at={windAt} name="whoosh" volume={0.6} />
      <Sfx at={fiveAt} name="boom" volume={0.6} />
    </AbsoluteFill>
  );
};

// -------------------------------------------------------------- TSUNAMI ----
export const TsunamiScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hitAt = wordFrame(seg.words, "sóng", fps, Math.round(dur * 0.4));
  const front = interpolate(frame, [0, dur * 0.9], [-250, 1500], { ...clamp, easing: Easing.in(Easing.quad) });
  const crest = interpolate(frame, [0, dur], [1150, 520], clamp);
  const s1 = shake(frame, hitAt, 30, 30);
  const rumble = Math.sin(frame * 2.7) * 5;
  const flash = [18, 22, 95].some((f) => frame >= f && frame < f + 3) ? 0.6 : 0;
  const GROUND = 1700;

  const topY = (x: number) => {
    const behind = Math.max(0, front - x);
    return crest + Math.min(260, behind * 0.25) + Math.sin(x / 80 - frame / 3) * 24;
  };
  const pts: string[] = [];
  for (let x = -20; x <= Math.min(front, 1100); x += 20) pts.push(`${x},${topY(x)}`);
  const body =
    front < -20
      ? ""
      : `M -20 1920 L ${pts.join(" L ")} ` +
        `Q ${front + 170} ${crest - 40} ${front + 130} ${crest + 230} ` +
        `Q ${front + 270} ${crest + 500} ${front + 320} 1920 Z`;

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0b0f1a 0%, #1b263b 60%, #33415c 100%)", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${s1.x + rumble}px, ${s1.y}px)` }}>
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          <defs>
            <filter id="soft"><feGaussianBlur stdDeviation="30" /></filter>
          </defs>
          {/* heavy storm clouds */}
          {Array.from({ length: 10 }, (_, i) => (
            <ellipse
              key={`c${i}`}
              cx={((random(`cx${i}`) * 1400 + frame * (1 + i * 0.3)) % 1500) - 200}
              cy={120 + random(`cy${i}`) * 350}
              rx={260 + random(`cr${i}`) * 200}
              ry={90 + random(`cq${i}`) * 60}
              fill={i % 2 ? "#2b3a55" : "#1a2438"}
              filter="url(#soft)"
              opacity={0.9}
            />
          ))}
          {/* lightning bolt during flashes */}
          {flash > 0 && (
            <polyline
              points="640,0 600,260 680,300 560,620 640,650 520,980"
              stroke="#eaf2ff"
              strokeWidth={10}
              fill="none"
              strokeLinejoin="round"
              style={{ filter: "drop-shadow(0 0 25px #9ecbff)" }}
            />
          )}
          {Array.from({ length: 13 }, (_, i) => {
            const w = 70 + random(`tw${i}`) * 50;
            const h = 250 + random(`th${i}`) * 520;
            const x = i * 85 - 10;
            return (
              <g key={i}>
                <rect x={x} y={GROUND - h} width={w} height={h} fill="#0f1726" />
                {Array.from({ length: Math.floor(h / 50) * 3 }, (_, j) => {
                  const col = j % 3;
                  const row = Math.floor(j / 3);
                  return random(`win${i}-${j}`) > 0.45 ? (
                    <rect key={j} x={x + 12 + col * (w - 24) / 3} y={GROUND - h + 20 + row * 50} width={14} height={22} fill="#ffd166" opacity={0.75} />
                  ) : null;
                })}
              </g>
            );
          })}
          <rect x={-50} y={GROUND} width={1200} height={300} fill="#0a0f1a" />
          {body && (
            <>
              <path d={body} fill="#0b6e8a" opacity={0.96} />
              <path d={body} fill="url(#wave)" />
              <polyline points={pts.join(" ")} stroke="#e8fbff" strokeWidth={14} fill="none" strokeLinecap="round" opacity={0.9} />
            </>
          )}
          <defs>
            <linearGradient id="wave" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#5fd3f3" stopOpacity={0.6} />
              <stop offset="1" stopColor="#023047" stopOpacity={0.9} />
            </linearGradient>
          </defs>
          {/* spray at the crest */}
          {front > 0 &&
            Array.from({ length: 30 }, (_, i) => {
              const a = (frame * 0.6 + random(`sp${i}`) * 20) % 20;
              return (
                <circle
                  key={i}
                  cx={front + 60 + random(`spx${i}`) * 140 + a * 6}
                  cy={crest - 20 + random(`spy${i}`) * 120 - a * 8 + a * a * 0.4}
                  r={4 + random(`spr${i}`) * 10}
                  fill="#e8fbff"
                  opacity={1 - a / 20}
                />
              );
            })}
        </svg>
      </AbsoluteFill>
      {/* slanted rain */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 160 }, (_, i) => {
          const x = ((random(`rx${i}`) * 1300 + frame * 12) % 1300) - 150;
          const y = ((random(`ry${i}`) * 2100 + frame * (55 + random(`rv${i}`) * 25)) % 2100) - 150;
          return <line key={i} x1={x} y1={y} x2={x - 18} y2={y + 70} stroke="#b9d6ff" strokeWidth={2.5} opacity={0.35} />;
        })}
      </svg>
      <AbsoluteFill style={{ background: "#dfe9ff", opacity: flash * 0.6 }} />
      <Sfx at={0} name="riser" volume={0.4} />
      <Sfx at={hitAt} name="boom" volume={0.9} />
    </AbsoluteFill>
  );
};

// --------------------------------------------------------------- RELIEF ----
export const ReliefScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const noAt = wordFrame(seg.words, "không", fps, 30);
  const statAt = wordFrame(seg.words, "chậm", fps, Math.round(dur * 0.55));
  const face = pop(frame, 3, fps);
  const stampP = pop(frame, noAt, fps, 9);
  const out = 1 - ramp(frame, statAt - 6, statAt + 4);
  const stat = pop(frame, statAt, fps);
  const k = interpolate(frame, [statAt, statAt + 30], [0, 0.002], clamp);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 35%, #0f5a43 0%, #06141b 75%)" }}>
      <div style={{ position: "absolute", top: 260, width: "100%", textAlign: "center", opacity: out }}>
        <div style={{ fontSize: 260, transform: `scale(${face})` }}>😮‍💨</div>
        <div
          style={{
            display: "inline-block",
            marginTop: 40,
            padding: "24px 44px",
            border: `8px solid ${C.yellow}`,
            borderRadius: 26,
            fontSize: 74,
            fontWeight: 800,
            color: C.yellow,
            lineHeight: 1.1,
            transform: `scale(${stampP}) rotate(-5deg)`,
            opacity: stampP,
          }}
        >
          GẦN NHƯ
          <br />
          KHÔNG THỂ
        </div>
      </div>
      <div style={{ position: "absolute", top: 260, width: "100%", textAlign: "center", opacity: stat, transform: `scale(${0.8 + stat * 0.2})` }}>
        <svg width={360} height={360} viewBox="-180 -180 360 360">
          <circle r={160} fill="none" stroke="#fff" strokeWidth={14} opacity={0.85} />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={0} y1={-140} x2={0} y2={-120} stroke="#fff" strokeWidth={8} transform={`rotate(${i * 30})`} />
          ))}
          <line x1={0} y1={0} x2={0} y2={-90} stroke="#fff" strokeWidth={12} strokeLinecap="round" transform={`rotate(${frame * 0.5})`} />
          <line x1={0} y1={0} x2={0} y2={-130} stroke={C.yellow} strokeWidth={6} strokeLinecap="round" transform={`rotate(${frame * 6})`} />
          <circle r={12} fill={C.yellow} />
        </svg>
        <div style={{ fontSize: 46, fontWeight: 600, color: C.muted, marginTop: 30 }}>Mỗi ngày dài thêm</div>
        <div style={{ fontSize: 150, fontWeight: 800, color: C.yellow, lineHeight: 1.1 }}>
          +{k.toFixed(3).replace(".", ",")} giây
        </div>
        <div style={{ fontSize: 52, fontWeight: 800 }}>sau mỗi 100 năm</div>
      </div>
      <Sfx at={noAt} name="pop" volume={0.6} />
      <Sfx at={statAt} name="whoosh" volume={0.5} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- OUTRO ----
const IDEAS = ["Nếu Mặt Trăng biến mất?", "Nếu không còn Internet?", "Nếu con người bất tử?", "Nếu Mặt Trời tắt?"];

export const OutroScene: React.FC<SceneProps> = ({ seg }) => {
  const ideas: string[] = seg.ideas ?? IDEAS;
  const tl = useContext(TimelineCtx);
  const accent = tl?.theme?.accent ?? C.hot;
  const lines: string[] = seg.lines ?? ["BẠN MUỐN XEM", "NẾU... GÌ TIẾP?"];
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t1 = pop(frame, 0, fps);
  const t2 = pop(frame, 6, fps);
  const cta = pop(frame, 50, fps, 9);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 30%, ${accent}44 0%, #05060b 70%)` }}>
      <div style={{ position: "absolute", top: 180, width: "100%", textAlign: "center", fontWeight: 800 }}>
        <div style={{ fontSize: 76, transform: `scale(${t1})` }}>{lines[0]}</div>
        <div style={{ fontSize: 100, color: accent, transform: `scale(${t2})` }}>{lines[1]}</div>
      </div>
      {ideas.map((idea, i) => {
        const at = 14 + i * 9;
        const p = pop(frame, at, fps, 10);
        const left = i % 2 === 0;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              top: 520 + i * 165,
              [left ? "left" : "right"]: 70,
              padding: "26px 40px",
              borderRadius: 40,
              borderBottomLeftRadius: left ? 6 : 40,
              borderBottomRightRadius: left ? 40 : 6,
              background: "#fff",
              color: "#111",
              fontSize: 46,
              fontWeight: 800,
              transform: `scale(${p}) translateY(${Math.sin(frame * 0.1 + i) * 6}px)`,
              transformOrigin: left ? "left bottom" : "right bottom",
              boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
            }}
          >
            💬 {idea}
            <Sfx at={at} name="pop" volume={0.45} />
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 1560,
          left: 200,
          right: 200,
          padding: "30px 0",
          borderRadius: 999,
          textAlign: "center",
          background: accent,
          color: accent === C.hot ? "#fff" : "#0b1020",
          fontSize: 54,
          fontWeight: 800,
          transform: `scale(${cta * (1 + Math.sin(frame * 0.25) * 0.04)})`,
        }}
      >
        👇 BÌNH LUẬN NGAY
      </div>
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Camera, EquatorRing, FieldLines, Globe, RockPlanet, SolarWind, Stars } from "./three";
import { Sfx } from "./Sfx";
import { C, clamp, pop, ramp, wordFrame, type SceneProps } from "./helpers";

const headingStyle = (p: number): React.CSSProperties => ({
  position: "absolute",
  top: 170,
  width: "100%",
  textAlign: "center",
  fontSize: 68,
  fontWeight: 800,
  letterSpacing: 2,
  opacity: p,
  transform: `translateY(${(1 - p) * -40}px)`,
  textShadow: "0 6px 30px rgba(0,0,0,0.7)",
});

type Pill = { text: string; at?: string; top: number; color?: string };

export const Pills: React.FC<{ pills: Pill[]; seg: SceneProps["seg"]; dur: number }> = ({ pills, seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      {pills.map((p, i) => {
        const at = p.at ? wordFrame(seg.words, p.at, fps, Math.round((dur * (i + 1)) / (pills.length + 1))) : 8;
        const s = pop(frame, at, fps, 11);
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", top: p.top, left: 0, right: 0, textAlign: "center" }}>
              <span
                style={{
                  display: "inline-block",
                  padding: "18px 36px",
                  borderRadius: 28,
                  background: p.color ?? C.hot,
                  fontSize: 50,
                  fontWeight: 800,
                  boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                  transform: `scale(${s})`,
                  opacity: Math.min(1, s * 2),
                }}
              >
                {p.text}
              </span>
            </div>
            <Sfx at={at} name="pop" volume={0.45} />
          </React.Fragment>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- GLOBE ----
export const GlobeScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const g = seg.globe ?? {};
  const tilt = g.tilt ?? 0.4;
  const spin = frame * (g.spin ?? 0.01) + (g.spinOffset ?? 0);
  const camZ = interpolate(frame, [0, dur], [5.1, 4.5]);
  const sun: [number, number, number] = g.sunDir ?? [4, 2, 5];

  const tintAt = g.tintAt ? wordFrame(seg.words, g.tintAt, fps, 20) : 0;
  const tint = g.tint ? ramp(frame, tintAt, tintAt + 30) : 0;

  const fadeAt = g.fieldFadeAt ? wordFrame(seg.words, g.fieldFadeAt, fps, Math.round(dur / 2)) : Infinity;
  const field = g.field ? 0.9 - 0.7 * ramp(frame, fadeAt + 15, fadeAt + 75) + Math.sin(frame * 0.4) * 0.05 * (frame > fadeAt ? 1 : 0) : 0;

  const swapAt = g.swapTo ? wordFrame(seg.words, g.swapAt ?? "", fps, Math.round(dur * 0.6)) : Infinity;
  const swap = g.swapTo ? interpolate(frame, [swapAt, swapAt + 14], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 0;
  const moonA = frame * 0.025 + 1;

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 45, near: 0.1, far: 200 }}>
        <Camera pos={[0, 0, camZ + (g.zoomOut ?? (g.moon ? 1.6 : 0))]} look={[0, -0.6, 0]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={sun} intensity={2.2} />
        <Stars />
        {swap < 1 && (
          <group scale={1 - swap}>
            <Globe spin={spin} tilt={tilt} sunDir={sun} ambient={0.1} atmoColor={g.atmo ?? "#59adff"} />
            {g.equator && <EquatorRing tilt={tilt} progress={ramp(frame, 10, 60)} />}
            {g.field && <FieldLines tilt={tilt} opacity={field} />}
          </group>
        )}
        {swap > 0 && (
          <group scale={swap}>
            <RockPlanet kind="mars" spin={spin} atmo />
          </group>
        )}
        {g.wind && <SolarWind frame={frame} shield={0.15 * (1 - swap)} />}
        {g.moon && (
          <group position={[Math.cos(moonA) * 1.25, 1.35 + Math.sin(moonA) * 0.25, Math.sin(moonA) * 2.2]}>
            <RockPlanet kind="moon" spin={frame * 0.01} radius={0.3} />
          </group>
        )}
      </ThreeCanvas>
      {g.tint && <AbsoluteFill style={{ background: g.tint, opacity: tint, mixBlendMode: "multiply" }} />}
      {g.heading && <div style={headingStyle(pop(frame, 2, fps))}>{g.heading}</div>}
      <Pills pills={g.pills ?? []} seg={seg} dur={dur} />
      {g.swapTo && <Sfx at={swapAt} name="whoosh" volume={0.6} />}
      {g.field && <Sfx at={fadeAt} name="riser" volume={0.35} />}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- CARDS ----
export const CardsScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items: { icon: string; text: string; at?: string }[] = seg.items ?? [];
  const head = pop(frame, 0, fps);
  const starts = items.map((it, i) =>
    it.at ? wordFrame(seg.words, it.at, fps, 10 + i * Math.round(dur / (items.length + 1))) : 10 + i * 12,
  );
  const active = starts.reduce((acc, s, i) => (frame >= s ? i : acc), -1);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 30%, #1a1f4a 0%, #05060b 75%)" }}>
      {/* drifting dots */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 40 }, (_, i) => (
          <circle
            key={i}
            cx={(random(`cd${i}`) * 1080 + frame * (0.3 + random(`cv${i}`))) % 1080}
            cy={random(`ce${i}`) * 1920}
            r={2 + random(`cr${i}`) * 4}
            fill="#fff"
            opacity={0.15}
          />
        ))}
      </svg>
      {seg.heading && <div style={headingStyle(head)}>{seg.heading}</div>}
      {items.map((it, i) => {
        const p = pop(frame, starts[i], fps, 13);
        const on = i === active;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              top: 330 + i * 200,
              left: 90,
              right: 90,
              display: "flex",
              alignItems: "center",
              gap: 34,
              padding: "30px 40px",
              borderRadius: 34,
              background: on ? "rgba(255,90,31,0.22)" : "rgba(255,255,255,0.07)",
              border: `3px solid ${on ? C.hot : "rgba(255,255,255,0.1)"}`,
              opacity: Math.min(1, p * 2),
              transform: `translateX(${(1 - p) * 160}px) scale(${on ? 1.03 : 1})`,
            }}
          >
            <span style={{ fontSize: 80 }}>{it.icon}</span>
            <span style={{ fontSize: 58, fontWeight: 800 }}>{it.text}</span>
            <Sfx at={starts[i]} name="pop" volume={0.4} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// -------------------------------------------------------------- CHAPTER ----
export const ChapterScene: React.FC<SceneProps> = ({ seg }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const num = pop(frame, 0, fps, 9);
  const title = pop(frame, 6, fps, 12);
  const line = ramp(frame, 4, 22);
  const glitch = frame < 10 && frame % 3 === 0 ? 12 : 0;
  return (
    <AbsoluteFill style={{ background: "#05060b", justifyContent: "center", alignItems: "center" }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, rgba(255,90,31,${0.35 * num}) 0%, transparent 55%)` }} />
      <div style={{ textAlign: "center", marginTop: -200 }}>
        <div
          style={{
            fontSize: 360,
            fontWeight: 800,
            lineHeight: 1,
            color: "transparent",
            WebkitTextStroke: `6px ${C.hot}`,
            transform: `scale(${num}) translateX(${glitch}px)`,
            textShadow: glitch ? `-14px 0 rgba(76,201,240,0.7), 14px 0 rgba(239,35,60,0.7)` : "none",
          }}
        >
          {seg.num}
        </div>
        <div style={{ height: 8, width: 600 * line, background: C.hot, margin: "30px auto", borderRadius: 4 }} />
        <div
          style={{
            fontSize: 96,
            fontWeight: 800,
            opacity: title,
            transform: `translateY(${(1 - title) * 40}px)`,
            letterSpacing: 3,
          }}
        >
          {seg.title}
        </div>
      </div>
      <Sfx at={0} name="boom" volume={0.5} />
    </AbsoluteFill>
  );
};

// -------------------------------------------------------------- BIGSTAT ----
export const BigStatScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = seg.at ? wordFrame(seg.words, seg.at, fps, 10) : 10;
  const k = interpolate(frame, [start, start + 35], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const icon = pop(frame, 2, fps, 10);
  const label = pop(frame, start + 20, fps);
  const sub = pop(frame, Math.min(dur - 40, start + 45), fps);
  const raw = seg.value * k;
  const v = seg.decimals ? raw.toFixed(seg.decimals).replace(".", ",") : Math.round(raw).toLocaleString("de-DE");
  const R = 330;
  const Cc = 2 * Math.PI * R;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 35%, #2a1036 0%, #05060b 72%)" }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g transform="translate(540 640)">
          <circle r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={26} />
          <circle
            r={R}
            fill="none"
            stroke={C.hot}
            strokeWidth={26}
            strokeLinecap="round"
            strokeDasharray={Cc}
            strokeDashoffset={Cc * (1 - k)}
            transform="rotate(-90)"
          />
          {Array.from({ length: 60 }, (_, i) => (
            <line key={i} x1={0} y1={-R - 40} x2={0} y2={-R - (i % 5 ? 52 : 70)} stroke="#fff" strokeWidth={4} opacity={0.3} transform={`rotate(${i * 6 + frame * 0.3})`} />
          ))}
        </g>
      </svg>
      <div style={{ position: "absolute", top: 380, width: "100%", textAlign: "center", fontSize: 150, transform: `scale(${icon})` }}>
        {seg.icon}
      </div>
      <div style={{ position: "absolute", top: 580, width: "100%", textAlign: "center", fontWeight: 800, lineHeight: 1 }}>
        {(() => {
          // shrink long numbers so they never overflow the ring
          const len = String(seg.prefix ?? "").length + Math.round(seg.value).toLocaleString("de-DE").length + (seg.suffix ?? "").length * 0.45;
          const big = len > 11 ? 105 : len > 9 ? 125 : len > 7 ? 145 : 170;
          return (
            <>
              <span style={{ fontSize: big, color: C.yellow }}>{seg.prefix}{v}</span>
              <span style={{ fontSize: big * 0.42, color: C.yellow }}>{seg.suffix}</span>
            </>
          );
        })()}
      </div>
      <div style={{ position: "absolute", top: 1010, left: 80, right: 80, textAlign: "center", fontSize: 52, fontWeight: 800, opacity: label, transform: `translateY(${(1 - label) * 30}px)` }}>
        {seg.label}
      </div>
      {seg.sub && (
        <div style={{ position: "absolute", top: 1090, left: 80, right: 80, textAlign: "center", fontSize: 38, color: C.muted, opacity: sub }}>
          {seg.sub}
        </div>
      )}
      <Sfx at={start} name="riser" volume={0.3} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- SPLIT ----
export const SplitScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = seg.left;
  const Rt = seg.right;
  const lAt = wordFrame(seg.words, L.at, fps, Math.round(dur * 0.35));
  const rAt = wordFrame(seg.words, Rt.at, fps, Math.round(dur * 0.1));
  const mAt = wordFrame(seg.words, seg.middle?.at ?? "", fps, Math.round(dur * 0.65));
  const l = pop(frame, lAt, fps);
  const r = pop(frame, rAt, fps);
  const m = pop(frame, mAt, fps);
  const shimmer = Math.sin(frame * 0.3) * 4;
  const Side: React.FC<{ d: typeof L; p: number; bg: string; left: boolean }> = ({ d, p, bg, left }) => (
    <div
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        [left ? "left" : "right"]: 0,
        width: "50%",
        background: bg,
        opacity: 0.25 + p * 0.75,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        paddingBottom: 450,
      }}
    >
      <div style={{ fontSize: 200, transform: `scale(${0.6 + p * 0.4}) translateY(${left ? 0 : shimmer}px)` }}>{d.icon}</div>
      <div style={{ fontSize: 64, fontWeight: 800, marginTop: 20, opacity: p }}>{d.title}</div>
      <div style={{ fontSize: 40, fontWeight: 600, marginTop: 10, opacity: p, padding: "0 30px", textAlign: "center" }}>{d.sub}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Side d={L} p={l} bg="linear-gradient(180deg, #0b2545 0%, #13315c 60%, #8da9c4 100%)" left />
      <Side d={Rt} p={r} bg="linear-gradient(180deg, #6a040f 0%, #d00000 55%, #ffba08 100%)" left={false} />
      {/* snow on the night side, heat haze on the day side */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 60 }, (_, i) => (
          <circle key={i} cx={(random(`sn${i}`) * 520 + Math.sin(frame * 0.05 + i) * 20) % 540} cy={(random(`sm${i}`) * 1920 + frame * (2 + random(`sv${i}`) * 3)) % 1920} r={3 + random(`sr${i}`) * 4} fill="#fff" opacity={0.6 * l} />
        ))}
      </svg>
      {seg.middle && <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 540 - 50 * m,
          width: 100 * m,
          background: "linear-gradient(90deg, transparent, rgba(82,183,136,0.9), transparent)",
        }}
      />}
      {seg.middle && (
        <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center" }}>
          <span style={{ display: "inline-block", padding: "18px 36px", borderRadius: 28, background: "#2d6a4f", fontSize: 50, fontWeight: 800, transform: `scale(${m})` }}>
            🌱 {seg.middle.text}
          </span>
        </div>
      )}
      <Sfx at={rAt} name="whoosh" volume={0.5} />
      <Sfx at={lAt} name="whoosh" volume={0.5} />
      {seg.middle && <Sfx at={mAt} name="pop" volume={0.5} />}
    </AbsoluteFill>
  );
};

// ----------------------------------------------------------- FROZEN SKY ----
export const FrozenSkyScene: React.FC<SceneProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hours = (frame / dur) * 72; // clock races through 3 days
  const label = pop(frame, 12, fps);
  const GROUND = 1500;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #1c5d99 0%, #6aa6d6 55%, #f7c59f 100%)", overflow: "hidden" }}>
      {/* sun stuck in place */}
      <div
        style={{
          position: "absolute",
          left: 540 - 130,
          top: 520,
          width: 260,
          height: 260,
          borderRadius: "50%",
          background: "radial-gradient(circle, #fffbe6 0%, #ffe066 55%, rgba(255,200,60,0) 72%)",
          boxShadow: "0 0 160px 60px rgba(255,220,120,0.55)",
        }}
      />
      {/* clouds rushing by to show time passing */}
      {Array.from({ length: 7 }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: 250 + random(`fc${i}`) * 700,
            left: ((random(`fx${i}`) * 1600 + frame * (6 + i)) % 1700) - 400,
            width: 300 + random(`fw${i}`) * 200,
            height: 90,
            borderRadius: 60,
            background: "rgba(255,255,255,0.7)",
            filter: "blur(10px)",
          }}
        />
      ))}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <path d={`M0 ${GROUND} Q 200 ${GROUND - 120} 420 ${GROUND - 40} T 1080 ${GROUND - 90} V 1920 H 0 Z`} fill="#2d3a2e" />
        <path d={`M0 ${GROUND + 80} Q 300 ${GROUND - 20} 600 ${GROUND + 50} T 1080 ${GROUND + 20} V 1920 H 0 Z`} fill="#1b2620" />
      </svg>
      {/* racing clock */}
      <div style={{ position: "absolute", top: 180, width: "100%", textAlign: "center", transform: `scale(${label})` }}>
        <svg width={220} height={220} viewBox="-110 -110 220 220">
          <circle r={100} fill="rgba(0,0,0,0.45)" stroke="#fff" strokeWidth={8} />
          <line x1={0} y1={0} x2={0} y2={-55} stroke="#fff" strokeWidth={10} strokeLinecap="round" transform={`rotate(${hours * 30})`} />
          <line x1={0} y1={0} x2={0} y2={-80} stroke={C.yellow} strokeWidth={6} strokeLinecap="round" transform={`rotate(${hours * 360})`} />
        </svg>
        <div style={{ fontSize: 48, fontWeight: 800, textShadow: "0 4px 20px rgba(0,0,0,0.6)" }}>
          +{Math.floor(hours)} giờ… Mặt Trời vẫn ở đó
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------- NIGHT SKY ----
const Landscape: React.FC<{ color: string; color2: string }> = ({ color, color2 }) => (
  <svg width={1080} height={1920} style={{ position: "absolute" }}>
    <path d="M0 1420 Q 160 1300 330 1380 T 680 1330 T 1080 1390 V 1920 H 0 Z" fill={color} />
    <path d="M0 1520 Q 260 1440 520 1500 T 1080 1480 V 1920 H 0 Z" fill={color2} />
    {/* palm + hut silhouettes */}
    <path d="M820 1500 l6 -150 l6 0 l4 150 z" fill={color2} />
    <path d="M826 1355 q -60 -10 -100 30 q 50 -20 100 -22 q -40 -40 -100 -40 q 60 0 102 30 q 10 -50 60 -70 q -40 40 -40 72 q 50 -30 110 -10 q -60 0 -110 20 z" fill={color2} />
    <path d="M150 1520 l60 -55 l60 55 z M165 1520 h90 v40 h-90z" fill={color2} />
  </svg>
);

export const NightSkyScene: React.FC<SceneProps> = ({ seg, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const goneAt = wordFrame(seg.words, seg.moonGoneAt ?? "", fps, Math.round(dur * 0.2));
  const milkyAt = wordFrame(seg.words, seg.milkyAt ?? "", fps, Math.round(dur * 0.6));
  const moon = 1 - ramp(frame, goneAt, goneAt + 25);
  const milky = ramp(frame, milkyAt, milkyAt + 50);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, #02040c 0%, ${moon > 0.5 ? "#1a2a4a" : "#070d1c"} 75%)` }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, transparent 30%, rgba(60,90,140,0.35) 80%)", opacity: moon }} />
      {/* Milky Way band */}
      <div
        style={{
          position: "absolute",
          left: -300,
          top: 250,
          width: 1700,
          height: 420,
          transform: "rotate(-32deg)",
          background: "radial-gradient(ellipse at center, rgba(255,240,220,0.55) 0%, rgba(200,170,255,0.25) 35%, transparent 70%)",
          filter: "blur(30px)",
          opacity: milky,
        }}
      />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 420 }, (_, i) => {
          const inBand = i < 260;
          let x = random(`nx${i}`) * 1080;
          let y = random(`ny${i}`) * 1350;
          if (inBand) {
            const u = random(`nu${i}`) * 1700 - 300;
            const v = (random(`nv${i}`) - 0.5) * 260;
            x = 540 + (u - 540) * Math.cos(-0.56) - v * Math.sin(-0.56);
            y = 460 + (u - 540) * Math.sin(-0.56) + v * Math.cos(-0.56);
          }
          const tw = 0.5 + 0.5 * Math.sin(frame * 0.15 + i);
          const base = inBand ? milky : 0.35 + 0.65 * (1 - moon * 0.6);
          return <circle key={i} cx={x} cy={y} r={0.8 + random(`nr${i}`) * 1.8} fill="#fff" opacity={base * (0.4 + 0.6 * tw)} />;
        })}
      </svg>
      {/* the Moon */}
      <div
        style={{
          position: "absolute",
          left: 690,
          top: 330,
          width: 170,
          height: 170,
          borderRadius: "50%",
          background: "radial-gradient(circle at 40% 35%, #fffef2 0%, #e6e2d0 55%, #b9b4a0 100%)",
          boxShadow: "0 0 120px 50px rgba(220,230,255,0.35)",
          opacity: moon,
          transform: `scale(${0.6 + moon * 0.4})`,
        }}
      />
      <Landscape color={moon > 0.5 ? "#16233a" : "#080d18"} color2={moon > 0.5 ? "#0c1526" : "#03060c"} />
      <Sfx at={goneAt} name="whoosh" volume={0.5} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- CLOCKS ----
const Clock: React.FC<{ hours: number; tint: string; size?: number }> = ({ hours, tint, size = 300 }) => (
  <svg width={size} height={size} viewBox="-110 -110 220 220">
    <circle r={100} fill="rgba(0,0,0,0.5)" stroke={tint} strokeWidth={8} />
    {Array.from({ length: 12 }, (_, i) => (
      <line key={i} x1={0} y1={-88} x2={0} y2={-76} stroke={tint} strokeWidth={6} transform={`rotate(${i * 30})`} />
    ))}
    <line x1={0} y1={0} x2={0} y2={-50} stroke={tint} strokeWidth={10} strokeLinecap="round" transform={`rotate(${hours * 30})`} />
    <line x1={0} y1={0} x2={0} y2={-78} stroke={C.yellow} strokeWidth={5} strokeLinecap="round" transform={`rotate(${hours * 360})`} />
    <circle r={8} fill={C.yellow} />
  </svg>
);

export const ClocksScene: React.FC<SceneProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / dur;
  const slow = 1 - Math.min(1, t * 1.15);
  const youHours = 0.15 * (1 - Math.pow(1 - Math.min(1, t * 1.15), 0.3) * 0) + frame * 0.01 * slow;
  const red = Math.min(1, t * 1.3);
  const fade = Math.max(0.15, 1 - t);
  const head = pop(frame, 0, fps);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #1b1035 0%, #05060b 75%)" }}>
      <div style={headingStyle(head)}>THỜI GIAN CHẬM LẠI</div>
      <div style={{ position: "absolute", top: 380, left: 0, width: "50%", textAlign: "center" }}>
        <Clock hours={frame * 0.06} tint="#ffffff" />
        <div style={{ fontSize: 46, fontWeight: 800, marginTop: 20 }}>👀 Người quan sát</div>
        <div style={{ fontSize: 36, color: C.muted }}>thời gian trôi bình thường</div>
      </div>
      <div style={{ position: "absolute", top: 380, right: 0, width: "50%", textAlign: "center", opacity: fade }}>
        <div style={{ filter: `sepia(${red}) saturate(${1 + red * 4}) hue-rotate(${-30 * red}deg)` }}>
          <Clock hours={youHours} tint={`rgb(255,${Math.round(255 - red * 180)},${Math.round(255 - red * 200)})`} />
        </div>
        <div style={{ fontSize: 46, fontWeight: 800, marginTop: 20, color: `rgb(255,${Math.round(255 - red * 150)},${Math.round(255 - red * 170)})` }}>🧑‍🚀 Bạn</div>
        <div style={{ fontSize: 36, color: C.muted }}>chậm dần, đỏ dần, mờ đi</div>
      </div>
      <div style={{ position: "absolute", top: 1000, left: 80, right: 80, height: 14, borderRadius: 7, background: "linear-gradient(90deg, #ffffff, #ff3b30, transparent)", opacity: 0.7 }} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------ AURORA SKY ----
export const AuroraSkyScene: React.FC<SceneProps> = () => {
  const frame = useCurrentFrame();
  const curtain = (i: number, color1: string, color2: string, y0: number) => {
    const pts: string[] = [];
    for (let x = -100; x <= 1180; x += 40) {
      const y = y0 + Math.sin(x / 170 + frame * 0.03 + i) * 70 + Math.sin(x / 61 - frame * 0.05 + i * 2) * 25;
      pts.push(`${x},${y}`);
    }
    const top = pts.map((p) => {
      const [x, y] = p.split(",").map(Number);
      return `${x},${y - 380 - Math.sin(x / 90 + frame * 0.04 + i) * 80}`;
    });
    return (
      <g key={i} style={{ mixBlendMode: "screen" }}>
        <defs>
          <linearGradient id={`au${i}`} x1="0" x2="0" y1="1" y2="0">
            <stop offset="0" stopColor={color1} stopOpacity={0.9} />
            <stop offset="0.5" stopColor={color1} stopOpacity={0.35} />
            <stop offset="1" stopColor={color2} stopOpacity={0} />
          </linearGradient>
        </defs>
        <polygon points={[...pts, ...top.reverse()].join(" ")} fill={`url(#au${i})`} filter="url(#aublur)" />
      </g>
    );
  };
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #020610 0%, #071a2a 60%, #0d2a2a 100%)" }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <filter id="aublur"><feGaussianBlur stdDeviation="14" /></filter>
        {Array.from({ length: 220 }, (_, i) => (
          <circle key={i} cx={random(`ax${i}`) * 1080} cy={random(`ay${i}`) * 1300} r={0.8 + random(`ar${i}`) * 1.6} fill="#fff" opacity={0.3 + 0.5 * Math.abs(Math.sin(frame * 0.1 + i))} />
        ))}
        {curtain(0, "#2bff88", "#9b5de5", 900)}
        {curtain(1, "#38f9d7", "#f15bb5", 760)}
        {curtain(2, "#7cff6b", "#4361ee", 1050)}
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 85%, rgba(43,255,136,0.18), transparent 60%)" }} />
      <Landscape color="#05140f" color2="#020806" />
    </AbsoluteFill>
  );
};

// -------------------------------------------------------------- DEEP SEA ----
export const DeepSeaScene: React.FC<SceneProps> = ({ seg }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lab = pop(frame, 20, fps);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #01060f 0%, #021a2e 70%, #04121a 100%)", overflow: "hidden" }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <filter id="smoke"><feGaussianBlur stdDeviation="18" /></filter>
          <radialGradient id="ventglow"><stop offset="0" stopColor="#ff7b2e" stopOpacity={0.9} /><stop offset="1" stopColor="#ff7b2e" stopOpacity={0} /></radialGradient>
        </defs>
        {/* marine snow */}
        {Array.from({ length: 90 }, (_, i) => (
          <circle key={i} cx={(random(`mx${i}`) * 1080 + Math.sin(frame * 0.02 + i) * 15) % 1080} cy={(random(`my${i}`) * 1920 + frame * (0.5 + random(`mv${i}`))) % 1920} r={1.5 + random(`mr${i}`) * 2} fill="#cfe8ff" opacity={0.35} />
        ))}
        {/* black smoke plumes */}
        {Array.from({ length: 26 }, (_, i) => {
          const t = ((frame * 0.012 + random(`pt${i}`)) % 1);
          return <circle key={`p${i}`} cx={540 + Math.sin(t * 6 + i) * 60 * t} cy={1180 - t * 900} r={50 + t * 160} fill="#1a1a1a" opacity={0.75 * (1 - t)} filter="url(#smoke)" />;
        })}
        <ellipse cx={540} cy={1190} rx={160} ry={60} fill="url(#ventglow)" />
        {/* chimney */}
        <path d="M430 1700 L470 1210 Q540 1170 610 1210 L650 1700 Z" fill="#2b2118" />
        <path d="M200 1700 L250 1430 Q290 1400 330 1430 L360 1700 Z" fill="#231a13" />
        <path d="M760 1700 L800 1480 Q840 1450 880 1480 L900 1700 Z" fill="#231a13" />
        <rect x={0} y={1680} width={1080} height={240} fill="#140f0b" />
        {/* tube worms */}
        {Array.from({ length: 16 }, (_, i) => {
          const x = 330 + i * 28 + (i > 7 ? 120 : 0);
          const h = 90 + random(`tw${i}`) * 90;
          const sway = Math.sin(frame * 0.06 + i) * 8;
          return (
            <g key={`w${i}`}>
              <path d={`M${x} 1690 Q ${x + sway} ${1690 - h / 2} ${x + sway * 1.5} ${1690 - h}`} stroke="#f1f3f5" strokeWidth={12} fill="none" strokeLinecap="round" />
              <circle cx={x + sway * 1.5} cy={1690 - h} r={11} fill="#e63946" />
            </g>
          );
        })}
      </svg>
      {["🦀", "🦐", "🐙"].map((e, i) => (
        <div key={e} style={{ position: "absolute", left: 220 + i * 260 + Math.sin(frame * 0.05 + i) * 30, top: 1560 - i * 30, fontSize: 80 }}>{e}</div>
      ))}
      {seg.label && (
        <div style={{ position: "absolute", top: 200, width: "100%", textAlign: "center" }}>
          <span style={{ display: "inline-block", padding: "18px 36px", borderRadius: 28, background: "#e85d04", fontSize: 50, fontWeight: 800, transform: `scale(${lab})` }}>{seg.label}</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

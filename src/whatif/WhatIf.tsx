import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Audio,
  Series,
  cancelRender,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { Captions } from "./Captions";
import { preloadEarth } from "./three";
import { Sfx } from "./Sfx";
import { C, TimelineCtx, clamp, type SceneProps, type Timeline } from "./helpers";
import { TechScene } from "./tech";
import { LabScene } from "./techLab";
import { WorldScene } from "./world";
import { DocScene } from "./doc/DocScene";
import { DayNightScene, HookScene, PolesScene } from "./scenes3d";
import { AuroraSkyScene, BigStatScene, CardsScene, ChapterScene, ClocksScene, DeepSeaScene, FrozenSkyScene, GlobeScene, NightSkyScene, SplitScene } from "./scenesGeneric";
import { SpaceScene } from "./space";
import {
  CompareScene,
  FlingScene,
  OutroScene,
  ReliefScene,
  SpeedScene,
  TsunamiScene,
  WindScene,
} from "./scenes2d";

const { fontFamily } = loadFont("normal", {
  weights: ["600", "800"],
  subsets: ["vietnamese", "latin"],
});

const SCENES: Record<string, React.FC<SceneProps>> = {
  hook: HookScene,
  speed: SpeedScene,
  compare: CompareScene,
  fling: FlingScene,
  wind: WindScene,
  tsunami: TsunamiScene,
  daynight: DayNightScene,
  poles: PolesScene,
  relief: ReliefScene,
  outro: OutroScene,
  globe: GlobeScene,
  cards: CardsScene,
  chapter: ChapterScene,
  bigstat: BigStatScene,
  split: SplitScene,
  frozensky: FrozenSkyScene,
  space: SpaceScene,
  nightsky: NightSkyScene,
  clocks: ClocksScene,
  aurorasky: AuroraSkyScene,
  deepsea: DeepSeaScene,
  tech: TechScene,
  lab: LabScene,
  world: WorldScene,
  doc: DocScene,
};

export const segFrames = (duration: number, fps: number) => Math.round(duration * fps);

// Punchy cut-in: quick zoom from 108% and fade over a few frames.
const Cut: React.FC<{ children: React.ReactNode; seamless?: boolean; soft?: boolean }> = ({ children, seamless, soft }) => {
  const frame = useCurrentFrame();
  if (seamless) return <AbsoluteFill>{children}</AbsoluteFill>;
  if (soft) return <AbsoluteFill style={{ opacity: interpolate(frame, [0, 7], [0, 1], clamp) }}>{children}</AbsoluteFill>;
  const scale = interpolate(frame, [0, 8], [1.12, 1], clamp);
  const opacity = interpolate(frame, [0, 3], [0, 1], clamp);
  const blur = interpolate(frame, [0, 7], [18, 0], clamp);
  const leak = interpolate(frame, [0, 12], [0.55, 0], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${scale})`, opacity, filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
        {children}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background: "linear-gradient(120deg, rgba(255,140,60,0.9) 0%, rgba(255,60,90,0.4) 35%, transparent 65%)",
          opacity: leak,
          mixBlendMode: "screen",
        }}
      />
    </AbsoluteFill>
  );
};

// Animated film grain over everything.
const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, opacity: 0.09, mixBlendMode: "overlay", pointerEvents: "none" }}>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 24} />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
};

const TopBar: React.FC<{ label?: string; accent?: string }> = ({ label = "NẾU... THÌ SAO?", accent = C.hot }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <>
      <div style={{ position: "absolute", top: 0, left: 0, height: 10, width: `${(frame / durationInFrames) * 100}%`, background: accent }} />
      <div
        style={{
          position: "absolute",
          top: 60,
          left: 0,
          right: 0,
          textAlign: "center",
        }}
      >
        <span
          style={{
            padding: "10px 28px",
            borderRadius: 999,
            background: "rgba(0,0,0,0.45)",
            border: `2px solid ${accent}`,
            fontSize: 32,
            fontWeight: 800,
            letterSpacing: 3,
            color: C.white,
          }}
        >
          {label}
        </span>
      </div>
    </>
  );
};

export const WhatIf: React.FC<{ timeline: Timeline }> = ({ timeline }) => {
  const { fps } = useVideoConfig();
  const [hold] = useState(() => delayRender("preload earth textures"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    preloadEarth()
      .then(() => {
        setReady(true);
        continueRender(hold);
      })
      .catch((e) => cancelRender(e));
  }, [hold]);
  if (!ready) return <AbsoluteFill style={{ background: C.bg }} />;
  return (
    <TimelineCtx.Provider value={timeline}>
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.white }}>
      <Series>
        {timeline.segments.map((seg, i) => {
          const dur = segFrames(seg.duration, fps);
          const Scene = SCENES[seg.scene];
          return (
            <Series.Sequence key={i} durationInFrames={dur}>
              <Cut seamless={["tech", "lab", "world"].includes(seg.scene) && timeline.segments[i - 1]?.scene === seg.scene} soft={seg.scene === "doc"}>
                {Scene ? <Scene seg={seg} dur={dur} /> : null}
              </Cut>
              {(timeline as any).captions !== false && <Captions words={seg.words} accent={timeline.theme?.accent} />}
              <Audio src={staticFile(seg.audio)} />
              {i > 0 && !["tech", "lab", "world", "doc"].includes(seg.scene) && <Sfx at={0} name="whoosh" volume={0.35} />}
            </Series.Sequence>
          );
        })}
      </Series>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, transparent 60%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
      <Grain />
      {(timeline as any).format !== "landscape" && <TopBar label={timeline.theme?.label} accent={timeline.theme?.accent} />}
      <Audio src={staticFile(timeline.music ?? "whatif/music.wav")} volume={(timeline as any).format === "landscape" ? 0.06 : 0.16} />
    </AbsoluteFill>
    </TimelineCtx.Provider>
  );
};

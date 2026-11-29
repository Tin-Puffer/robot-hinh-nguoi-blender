import React from "react";
import {
  AbsoluteFill,
  Series,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import type { Scene, Theme, VideoData } from "./types";
import { TitleView } from "./scenes/TitleView";
import { StepsView } from "./scenes/StepsView";
import { StatView } from "./scenes/StatView";
import { BarsView } from "./scenes/BarsView";
import { OutroView } from "./scenes/OutroView";
import { Earth3DView } from "./scenes/Earth3DView";

const { fontFamily } = loadFont("normal", {
  weights: ["400", "600", "800"],
  subsets: ["vietnamese", "latin"],
});

const FADE = 10;

// Fades every scene in and out so cuts feel smooth.
const SceneShell: React.FC<{ duration: number; children: React.ReactNode }> = ({
  duration,
  children,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, FADE, duration - FADE, duration],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const y = interpolate(frame, [0, FADE], [30, 0], {
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ opacity, transform: `translateY(${y}px)` }}>
      {children}
    </AbsoluteFill>
  );
};

const renderScene = (scene: Scene, theme: Theme, duration: number) => {
  switch (scene.type) {
    case "title":
      return <TitleView scene={scene} theme={theme} />;
    case "steps":
      return <StepsView scene={scene} theme={theme} duration={duration} />;
    case "stat":
      return <StatView scene={scene} theme={theme} />;
    case "bars":
      return <BarsView scene={scene} theme={theme} />;
    case "outro":
      return <OutroView scene={scene} theme={theme} />;
    case "earth3d":
      return <Earth3DView scene={scene} theme={theme} duration={duration} />;
  }
};

// Slowly drifting circles behind everything.
const Background: React.FC<{ theme: Theme }> = ({ theme }) => {
  const frame = useCurrentFrame();
  const blobs = [
    { x: 150, y: 300, r: 320, speed: 0.012, color: theme.accent, alpha: 0.12 },
    { x: 900, y: 900, r: 420, speed: 0.008, color: "#4cc9f0", alpha: 0.14 },
    { x: 300, y: 1600, r: 360, speed: 0.01, color: "#9b5de5", alpha: 0.12 },
  ];
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, ${theme.bgFrom} 0%, ${theme.bgTo} 100%)`,
        overflow: "hidden",
      }}
    >
      {blobs.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: b.x + Math.sin(frame * b.speed + i) * 80 - b.r,
            top: b.y + Math.cos(frame * b.speed + i * 2) * 80 - b.r,
            width: b.r * 2,
            height: b.r * 2,
            borderRadius: "50%",
            background: b.color,
            opacity: b.alpha,
            filter: "blur(60px)",
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

const ProgressBar: React.FC<{ theme: Theme }> = ({ theme }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        top: 70,
        left: 80,
        right: 80,
        height: 10,
        borderRadius: 5,
        background: "rgba(255,255,255,0.15)",
      }}
    >
      <div
        style={{
          width: `${(frame / durationInFrames) * 100}%`,
          height: "100%",
          borderRadius: 5,
          background: theme.accent,
        }}
      />
    </div>
  );
};

export const Explainer: React.FC<VideoData> = ({ brand, theme, scenes }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ fontFamily, color: theme.text }}>
      <Background theme={theme} />
      <Series>
        {scenes.map((scene, i) => {
          const duration = Math.round(scene.seconds * fps);
          return (
            <Series.Sequence key={i} durationInFrames={duration}>
              <SceneShell duration={duration}>
                {renderScene(scene, theme, duration)}
              </SceneShell>
            </Series.Sequence>
          );
        })}
      </Series>
      <ProgressBar theme={theme} />
      <div
        style={{
          position: "absolute",
          bottom: 90,
          width: "100%",
          textAlign: "center",
          fontSize: 34,
          fontWeight: 600,
          letterSpacing: 4,
          color: theme.muted,
          textTransform: "uppercase",
        }}
      >
        {brand}
      </div>
    </AbsoluteFill>
  );
};

import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Theme, TitleScene } from "../types";
import { container, usePop } from "./anim";

// A hand-drawn sun: a glowing disc with rays that rotate slowly.
const Sun: React.FC<{ color: string }> = ({ color }) => {
  const frame = useCurrentFrame();
  const grow = usePop(0, 12);
  const rays = 12;
  return (
    <svg
      width={360}
      height={360}
      viewBox="-180 -180 360 360"
      style={{ transform: `scale(${grow})`, marginBottom: 60 }}
    >
      <g transform={`rotate(${frame * 0.6})`}>
        {Array.from({ length: rays }).map((_, i) => {
          const len = 40 + Math.sin(frame * 0.1 + i) * 10;
          return (
            <rect
              key={i}
              x={-8}
              y={-150 - len / 2}
              width={16}
              height={len}
              rx={8}
              fill={color}
              transform={`rotate(${(360 / rays) * i})`}
            />
          );
        })}
      </g>
      <circle r={95} fill={color} opacity={0.25} />
      <circle r={75} fill={color} />
    </svg>
  );
};

export const TitleView: React.FC<{ scene: TitleScene; theme: Theme }> = ({
  scene,
  theme,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = scene.title.split(" ");
  const kicker = usePop(4);
  const sub = interpolate(frame, [30, 45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ ...container, alignItems: "center", textAlign: "center" }}>
      <Sun color={theme.accent} />
      {scene.kicker && (
        <div
          style={{
            transform: `scale(${kicker})`,
            background: theme.accent,
            color: theme.bgFrom,
            padding: "14px 34px",
            borderRadius: 999,
            fontSize: 38,
            fontWeight: 800,
            marginBottom: 40,
          }}
        >
          {scene.kicker}
        </div>
      )}
      <h1 style={{ fontSize: 112, fontWeight: 800, lineHeight: 1.15, margin: 0 }}>
        {words.map((w, i) => {
          const p = spring({ frame: frame - 8 - i * 3, fps, config: { damping: 12 } });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                marginRight: 24,
                opacity: p,
                transform: `translateY(${(1 - p) * 60}px)`,
              }}
            >
              {w}
            </span>
          );
        })}
      </h1>
      {scene.subtitle && (
        <p
          style={{
            fontSize: 46,
            color: theme.muted,
            marginTop: 40,
            lineHeight: 1.4,
            opacity: sub,
          }}
        >
          {scene.subtitle}
        </p>
      )}
    </div>
  );
};

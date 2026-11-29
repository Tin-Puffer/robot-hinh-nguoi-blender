import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import type { StatScene, Theme } from "../types";
import { container, usePop } from "./anim";

export const StatView: React.FC<{ scene: StatScene; theme: Theme }> = ({
  scene,
  theme,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [5, 60], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const value = (scene.value * progress).toFixed(scene.decimals ?? 0);
  const label = usePop(40);
  const R = 300;
  const C = 2 * Math.PI * R;

  return (
    <div style={{ ...container, alignItems: "center", textAlign: "center" }}>
      <div style={{ position: "relative", width: 700, height: 700 }}>
        <svg width={700} height={700} viewBox="-350 -350 700 700">
          <circle r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={30} />
          <circle
            r={R}
            fill="none"
            stroke={theme.accent}
            strokeWidth={30}
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - progress)}
            transform="rotate(-90)"
          />
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 200,
            fontWeight: 800,
            color: theme.accent,
          }}
        >
          {scene.prefix}
          {value}
          {scene.suffix}
        </div>
      </div>
      <p
        style={{
          fontSize: 58,
          fontWeight: 600,
          lineHeight: 1.35,
          marginTop: 60,
          opacity: label,
          transform: `translateY(${(1 - label) * 40}px)`,
        }}
      >
        {scene.label}
      </p>
      {scene.note && (
        <p style={{ fontSize: 38, color: theme.muted, opacity: label }}>{scene.note}</p>
      )}
    </div>
  );
};

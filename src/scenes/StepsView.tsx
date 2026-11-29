import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { StepsScene, Theme } from "../types";
import { container, usePop } from "./anim";

export const StepsView: React.FC<{
  scene: StepsScene;
  theme: Theme;
  duration: number;
}> = ({ scene, theme, duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = usePop(0);
  // Spread the steps evenly across the scene, leaving time to read the last one.
  const slot = (duration - 40) / scene.steps.length;

  return (
    <div style={container}>
      <h2
        style={{
          fontSize: 84,
          fontWeight: 800,
          margin: "0 0 70px",
          transform: `translateX(${(1 - head) * -80}px)`,
          opacity: head,
        }}
      >
        {scene.heading}
      </h2>
      {scene.steps.map((step, i) => {
        const start = 10 + i * slot;
        const p = spring({ frame: frame - start, fps, config: { damping: 13 } });
        const active = frame >= start && (i === scene.steps.length - 1 || frame < start + slot);
        const glow = interpolate(active ? 1 : 0, [0, 1], [0.08, 0.18]);
        return (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 36,
              padding: "36px 40px",
              marginBottom: 34,
              borderRadius: 36,
              background: `rgba(255,255,255,${glow})`,
              border: `3px solid ${active ? theme.accent : "transparent"}`,
              opacity: p,
              transform: `translateX(${(1 - p) * 120}px) scale(${0.9 + p * 0.1})`,
            }}
          >
            <div
              style={{
                flexShrink: 0,
                width: 110,
                height: 110,
                borderRadius: "50%",
                background: theme.accent,
                color: theme.bgFrom,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 54,
                fontWeight: 800,
              }}
            >
              {i + 1}
            </div>
            <div style={{ fontSize: 46, lineHeight: 1.35, fontWeight: 600 }}>
              <span style={{ marginRight: 14 }}>{step.icon}</span>
              {step.text}
            </div>
          </div>
        );
      })}
    </div>
  );
};

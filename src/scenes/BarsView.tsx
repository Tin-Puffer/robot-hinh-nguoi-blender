import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BarsScene, Theme } from "../types";
import { container, usePop } from "./anim";

export const BarsView: React.FC<{ scene: BarsScene; theme: Theme }> = ({
  scene,
  theme,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = usePop(0);
  const max = Math.max(...scene.bars.map((b) => b.value));

  return (
    <div style={container}>
      <h2 style={{ fontSize: 84, fontWeight: 800, margin: 0, opacity: head }}>
        {scene.heading}
      </h2>
      {scene.unit && (
        <p style={{ fontSize: 40, color: theme.muted, margin: "16px 0 70px", opacity: head }}>
          ({scene.unit})
        </p>
      )}
      {scene.bars.map((bar, i) => {
        const p = spring({
          frame: frame - 15 - i * 8,
          fps,
          config: { damping: 18 },
        });
        return (
          <div key={i} style={{ marginBottom: 46 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 46,
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              <span>{bar.label}</span>
              <span style={{ color: bar.color, opacity: p }}>
                {(bar.value * p).toFixed(1)}×
              </span>
            </div>
            <div
              style={{
                height: 64,
                borderRadius: 32,
                background: "rgba(255,255,255,0.1)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${(bar.value / max) * 100 * p}%`,
                  height: "100%",
                  borderRadius: 32,
                  background: bar.color,
                  boxShadow: `0 0 40px ${bar.color}`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

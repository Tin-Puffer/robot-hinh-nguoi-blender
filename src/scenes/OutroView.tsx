import React from "react";
import { useCurrentFrame } from "remotion";
import type { OutroScene, Theme } from "../types";
import { container, usePop } from "./anim";

export const OutroView: React.FC<{ scene: OutroScene; theme: Theme }> = ({
  scene,
  theme,
}) => {
  const frame = useCurrentFrame();
  const title = usePop(0);
  const text = usePop(20);
  const cta = usePop(50, 10);
  const pulse = 1 + Math.sin(frame * 0.2) * 0.03;

  return (
    <div style={{ ...container, alignItems: "center", textAlign: "center" }}>
      <div style={{ fontSize: 160, transform: `scale(${title})` }}>🤔</div>
      <h2
        style={{
          fontSize: 96,
          fontWeight: 800,
          lineHeight: 1.15,
          margin: "30px 0 50px",
          opacity: title,
          transform: `translateY(${(1 - title) * 50}px)`,
        }}
      >
        {scene.title}
      </h2>
      <p
        style={{
          fontSize: 52,
          lineHeight: 1.45,
          color: theme.muted,
          opacity: text,
          margin: 0,
        }}
      >
        {scene.text}
      </p>
      {scene.cta && (
        <div
          style={{
            marginTop: 90,
            padding: "30px 56px",
            borderRadius: 999,
            background: theme.accent,
            color: theme.bgFrom,
            fontSize: 44,
            fontWeight: 800,
            transform: `scale(${cta * pulse})`,
          }}
        >
          {scene.cta}
        </div>
      )}
    </div>
  );
};

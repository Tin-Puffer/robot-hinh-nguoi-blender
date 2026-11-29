import { spring, useCurrentFrame, useVideoConfig } from "remotion";

// Spring from 0 to 1 starting at `delay` frames.
export const usePop = (delay = 0, damping = 14) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping } });
};

export const container: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  padding: "220px 90px 220px",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
};

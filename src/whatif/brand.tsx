/** Channel branding stills for "Hiểu Biết Công Nghệ", rendered from the tech world. */
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { CameraSync, World } from "./tech";

const { fontFamily } = loadFont("normal", { weights: ["600", "800"], subsets: ["vietnamese", "latin"] });

const STATIONS = [
  { kind: "paperwork", name: "", color: "#38e8ff" },
  { kind: "support", name: "", color: "#a78bfa" },
  { kind: "writer", name: "", color: "#f472b6" },
  { kind: "translate", name: "", color: "#facc15" },
  { kind: "design", name: "", color: "#fb923c" },
  { kind: "tutor", name: "", color: "#4ade80" },
  { kind: "coder", name: "", color: "#60a5fa" },
];
const ACCENT = "#38e8ff";
const BG = "radial-gradient(circle at 50% 40%, #12244a 0%, #070b16 70%)";

export const TechAvatar: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.05, far: 200 }}>
        <CameraSync pos={[-2.3 + 3.6, 4.4, 5.6]} look={[-2.3, 1.55, 0]} />
        <World stations={STATIONS.slice(0, 1).map((s) => ({ ...s, kind: "coder" }))} active={0} f={40} phase="risk" phaseP={1.25} />
      </ThreeCanvas>
      <AbsoluteFill style={{ boxShadow: `inset 0 0 0 26px ${ACCENT}22` }} />
    </AbsoluteFill>
  );
};

export const TechBanner: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: BG, fontFamily, color: "#fff" }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 32, near: 0.05, far: 300 }}>
        <CameraSync pos={[0, 16, 14]} look={[0, 0, -18]} />
        <World stations={STATIONS} active={6} f={60} phase="risk" phaseP={1} />
      </ThreeCanvas>
      {/* dark band behind the safe-area text */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, transparent 32%, rgba(7,11,22,0.82) 42%, rgba(7,11,22,0.82) 58%, transparent 68%)" }} />
      <div style={{ position: "absolute", top: 572, width: "100%", textAlign: "center" }}>
        <div style={{ fontSize: 118, fontWeight: 800, letterSpacing: 2, lineHeight: 1 }}>
          HIỂU BIẾT <span style={{ color: ACCENT, textShadow: `0 0 40px ${ACCENT}` }}>CÔNG NGHỆ</span>
        </div>
        <div style={{ fontSize: 46, fontWeight: 600, marginTop: 26, color: "#cbd5e1", letterSpacing: 2 }}>
          AI • Công nghệ • Đồ họa 3D • Video mới 19h mỗi ngày
        </div>
      </div>
    </AbsoluteFill>
  );
};

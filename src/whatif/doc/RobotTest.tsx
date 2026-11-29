import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { CameraSync } from "../tech";
import { LabPostFX } from "../techLabDetail";
import { useAssets } from "../techAssets";
import { R01, idlePose, walkPose, reachPose, wavePose, carryPose, stumblePose } from "./R01";

const POSES = [
  (f: number) => walkPose(f), (f: number) => walkPose(f + 14), (f: number) => reachPose(0.9, 0.8), (f: number) => carryPose(f),
  (f: number) => wavePose(f), (f: number) => stumblePose(1), (f: number) => idlePose(f), (f: number) => reachPose(0.85, 1, -0.25),
];
const VIEWS: [number, number, number][] = [[2.2, 1.4, 0.4], [0.3, 1.5, 2.0], [-1.6, 1.6, 1.2], [0.4, 2.4, 1.0]];

export const RobotTest: React.FC<{ mode?: string; pose?: number; view?: number }> = ({ pose = 0, view = 0 }) => {
  const a = useAssets([], "aircraft_workshop_01_1k.hdr");
  if (!a) return null;
  const pos = VIEWS[view];
  const look: [number, number, number] = [0, 1.2, 0];
  return (
    <AbsoluteFill style={{ background: "#0a0c12" }}>
      <ThreeCanvas width={1920} height={1080} camera={{ fov: 35, near: 0.05, far: 100 }} shadows={{ type: THREE.PCFSoftShadowMap }}>
        <CameraSync pos={pos} look={look} />
        <LabPostFX focus={2} aperture={0} hdr={a.hdr} envIntensity={0.5} bloom={0.3} threshold={1.6} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[3, 6, 4]} intensity={2.2} castShadow />
        <directionalLight position={[-4, 3, -3]} intensity={1.0} color="#7dd3fc" />
        <R01 pose={POSES[pose](40)} f={40} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

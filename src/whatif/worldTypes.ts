import type React from "react";
import type { V3 } from "./techKit";
import type { Assets } from "./techAssets";

export type Cam = { pos: V3; look: V3 };
export type Station = { kind: string; name: string; color: string };
export type WorldCfg = {
  layout: string;
  stations: Station[];
  style?: string;
  models?: string[];
  hdri?: string;
  env?: number;
  core?: string;
  numbered?: boolean;
  badges?: Record<string, string>;
  labels?: string[];
  sides?: [string, string];
  [k: string]: any;
};
export type SetProps = { a: Assets; cfg: WorldCfg; n: number; f: number; lf: number; active: number; phase: string; phaseP: number; accent: string; seg: any };
export type Placement = { p: V3; yaw: number; s: number };
export type Layout = {
  place: (i: number, n: number, cfg: WorldCfg) => Placement;
  overview: (n: number, view: string, cfg: WorldCfg) => Cam;
  center?: (n: number, cfg: WorldCfg) => V3;
  Set: React.FC<SetProps>;
  models?: string[];
  hdri?: string;
  env?: number;
  propLift?: number;
  views?: Record<string, { pos: V3; look: V3 }>;
  /** highest the camera may go (e.g. under a ceiling) */
  maxY?: number;
  /** height of the active station's key spot / colour light (below a ceiling) */
  spotY?: number;
  lightY?: number;
};

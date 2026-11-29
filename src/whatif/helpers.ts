import { createContext } from "react";
import { interpolate, spring } from "remotion";

export type Word = { text: string; start: number; end: number };
export type Segment = {
  scene: string;
  text: string;
  audio: string;
  start: number;
  duration: number;
  words: Word[];
  // scene-specific data from script.json
  [key: string]: any;
};
export type Timeline = {
  title: string;
  total: number;
  music?: string;
  theme?: { label?: string; accent?: string } | null;
  world?: any;
  segments: Segment[];
};

/** Gives scenes access to episode-level data (theme, 3D world definition). */
export const TimelineCtx = createContext<Timeline | null>(null);
export type SceneProps = { seg: Segment; dur: number };

export const C = {
  bg: "#05060b",
  hot: "#ff5a1f",
  yellow: "#ffe14d",
  cyan: "#4cc9f0",
  red: "#ef233c",
  white: "#ffffff",
  muted: "#aab3cc",
};

const norm = (s: string) => s.normalize("NFC").toLowerCase();

/** Frame (relative to the segment) at which `keyword` is spoken. */
export const wordFrame = (
  words: Word[],
  keyword: string,
  fps: number,
  fallback: number,
  occurrence = 0,
) => {
  // keyword may be several words ("không khí"); match them consecutively
  const parts = norm(keyword).split(/\s+/).filter(Boolean);
  if (!parts.length) return fallback;
  let seen = 0;
  for (let i = 0; i + parts.length <= words.length; i++) {
    if (parts.every((p, k) => norm(words[i + k].text).startsWith(p))) {
      if (seen === occurrence) return Math.round(words[i].start * fps);
      seen++;
    }
  }
  return fallback;
};

/** Decaying camera shake starting at `start`. */
export const shake = (frame: number, start: number, strength: number, decay = 18) => {
  const age = frame - start;
  if (age < 0) return { x: 0, y: 0, r: 0 };
  const k = strength * Math.exp(-age / decay);
  return {
    x: Math.sin(age * 1.9) * Math.cos(age * 0.7) * k,
    y: Math.cos(age * 2.3) * Math.sin(age * 1.1) * k,
    r: Math.sin(age * 1.3) * k * 0.05,
  };
};

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const pop = (frame: number, start: number, fps: number, damping = 12) =>
  spring({ frame: frame - start, fps, config: { damping } });

export const ramp = (frame: number, a: number, b: number) =>
  Number.isFinite(a) && Number.isFinite(b) ? interpolate(frame, [a, b], [0, 1], clamp) : 0;

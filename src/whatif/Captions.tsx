import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { C, pop, type Word } from "./helpers";

const MAX_WORDS = 3;
const PAUSE = 0.18;

// Group words into short TikTok-style chunks, breaking at pauses.
const chunk = (words: Word[]) => {
  const out: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (cur.length >= MAX_WORDS || (prev && w.start - prev.end > PAUSE)) {
      out.push(cur);
      cur = [];
    }
    cur.push(w);
  });
  if (cur.length) out.push(cur);
  return out;
};

const outline = [
  [-5, -5], [5, -5], [-5, 5], [5, 5], [0, -6], [0, 6], [-6, 0], [6, 0],
]
  .map(([x, y]) => `${x}px ${y}px 0 #000`)
  .concat("0 10px 30px rgba(0,0,0,0.7)")
  .join(", ");

export const Captions: React.FC<{ words: Word[]; accent?: string }> = ({ words, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const chunks = chunk(words);
  const idx = chunks.findIndex((c, i) => t >= c[0].start && (!chunks[i + 1] || t < chunks[i + 1][0].start));
  if (idx < 0) return null;
  const cur = chunks[idx];
  const p = pop(frame, Math.round(cur[0].start * fps), fps, 11);

  return (
    <div
      style={{
        position: "absolute",
        top: 1250,
        left: 60,
        right: 60,
        textAlign: "center",
        transform: `scale(${0.7 + p * 0.3})`,
        opacity: Math.min(1, p * 2),
      }}
    >
      {cur.map((w, i) => {
        const active = t >= w.start && (i === cur.length - 1 || t < cur[i + 1].start);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              margin: "0 14px",
              fontSize: 92,
              fontWeight: 800,
              textTransform: "uppercase",
              color: active ? accent ?? C.yellow : C.white,
              transform: `scale(${active ? 1.12 : 1})`,
              textShadow: outline,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

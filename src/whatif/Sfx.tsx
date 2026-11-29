import React from "react";
import { Audio, Sequence, staticFile } from "remotion";

// Master level for all sound effects (keeps them under the voice).
const SFX_GAIN = 0.4;

export const Sfx: React.FC<{ at: number; name: string; volume?: number }> = ({
  at,
  name,
  volume = 0.6,
}) => (
  <Sequence from={Math.max(0, at)} layout="none">
    <Audio src={staticFile(`whatif/sfx/${name}.wav`)} volume={volume * SFX_GAIN} />
  </Sequence>
);

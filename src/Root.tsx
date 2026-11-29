import React from "react";
import { Composition } from "remotion";
import { Explainer } from "./Explainer";
import data from "./video.json";
import type { VideoData } from "./types";
import { WhatIf, segFrames } from "./whatif/WhatIf";
import { EPISODES } from "./whatif/episodes";
import { TechAvatar, TechBanner } from "./whatif/brand";
import { RobotTest } from "./whatif/doc/RobotTest";

const FPS = 30;

export const Root: React.FC = () => (
  <>
  <Composition id="RobotTest" component={RobotTest} width={1920} height={1080} fps={30} durationInFrames={1} defaultProps={{ pose: 0, view: 0 }} />
  <Composition id="TechAvatar" component={TechAvatar} width={1024} height={1024} fps={30} durationInFrames={1} />
  <Composition id="TechBanner" component={TechBanner} width={2560} height={1440} fps={30} durationInFrames={1} />
  {EPISODES.map(({ id, timeline }) => (
    <Composition
      key={id}
      id={id}
      component={WhatIf}
      width={(timeline as any).format === "landscape" ? 1920 : 1080}
      height={(timeline as any).format === "landscape" ? 1080 : 1920}
      fps={FPS}
      durationInFrames={1}
      defaultProps={{ timeline }}
      calculateMetadata={({ props }) => ({
        durationInFrames: props.timeline.segments.reduce(
          (sum, s) => sum + segFrames(s.duration, FPS),
          0,
        ),
      })}
    />
  ))}
  <Composition
    id="Explainer"
    component={Explainer}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={1}
    defaultProps={data as VideoData}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.round(
        props.scenes.reduce((sum, s) => sum + s.seconds, 0) * FPS,
      ),
    })}
  />
  </>
);

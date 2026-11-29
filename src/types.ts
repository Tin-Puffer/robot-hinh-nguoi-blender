export type Theme = {
  bgFrom: string;
  bgTo: string;
  accent: string;
  text: string;
  muted: string;
};

export type TitleScene = {
  type: "title";
  seconds: number;
  kicker?: string;
  title: string;
  subtitle?: string;
};

export type StepsScene = {
  type: "steps";
  seconds: number;
  heading: string;
  steps: { icon: string; text: string }[];
};

export type StatScene = {
  type: "stat";
  seconds: number;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label: string;
  note?: string;
};

export type BarsScene = {
  type: "bars";
  seconds: number;
  heading: string;
  unit?: string;
  bars: { label: string; value: number; color: string }[];
};

export type OutroScene = {
  type: "outro";
  seconds: number;
  title: string;
  text: string;
  cta?: string;
};

export type Earth3DScene = {
  type: "earth3d";
  seconds: number;
  heading: string;
  captions: { at: number; text: string }[];
  legend: { label: string; color: string }[];
};

export type Scene =
  | TitleScene
  | StepsScene
  | StatScene
  | BarsScene
  | OutroScene
  | Earth3DScene;

export type VideoData = {
  brand: string;
  theme: Theme;
  scenes: Scene[];
};

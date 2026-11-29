/** Registry of world layouts used by the `world` scene (see world.tsx). */
import { conveyor, exploded, tower } from "./worldSetsA";
import { diorama, micro, network, split } from "./worldSetsB";
import type { Layout } from "./worldTypes";

export type { Cam, Layout, Station, WorldCfg } from "./worldTypes";
export const LAYOUTS: Record<string, Layout> = { conveyor, tower, exploded, split, diorama, network, micro };

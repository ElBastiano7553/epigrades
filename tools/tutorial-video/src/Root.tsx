import { Composition } from "remotion";
import { Tutorial, FPS, TOTAL_FRAMES } from "./Tutorial";

export const Root = () => (
  <Composition id="Tutorial" component={Tutorial} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
);

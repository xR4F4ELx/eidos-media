import React from "react";
import { Composition } from "remotion";
import { Dbg } from "./videos/probe/Dbg";
import { Probe } from "./videos/probe/Probe";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { DanceShort, DANCE_FRAMES } from "./videos/dance/Dance";
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DanceShort" component={DanceShort} durationInFrames={DANCE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Probe" component={Probe} durationInFrames={30} fps={30} width={1080} height={1920} />
    <Composition id="Dbg" component={Dbg} durationInFrames={2025} fps={30} width={1080} height={1920} />
  </>
);

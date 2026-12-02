// Remotion + @react-three/postprocessing: the composer mounts after Remotion's first advance(), so the captured
// frame is blank. Kick holds the frame (delayRender), advances twice on the next animation frames, then releases.
import React, { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, useCurrentFrame } from "remotion";
export const Kick: React.FC = () => {
  const { advance } = useThree();
  const f = useCurrentFrame();
  useEffect(() => {
    const h = delayRender("post kick " + f);
    let n = 0;
    const tick = () => { advance(performance.now()); if (++n < 3) requestAnimationFrame(tick); else continueRender(h); };
    requestAnimationFrame(tick);
  }, [f, advance]);
  return null;
};

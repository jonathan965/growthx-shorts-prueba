import React from "react";
import { useCurrentFrame } from "remotion";
import { NewtonCoinsShort } from "./NewtonCoinsShort";

export const NEWTON_TEST_4S_FRAMES = 120; // 4.0s @ 30fps

export const NewtonCoinsTest4s: React.FC = () => {
  const f = useCurrentFrame();
  return <NewtonCoinsShort overrideFrame={f} />;
};

import React from "react";
import { useCurrentFrame } from "remotion";
import { PinkCellShort } from "./PinkCellShort";

export const PINK_CELL_V2_TEST_FRAMES = 270; // 9.0s @ 30fps

/**
 * 9-second motion verification clip reusing the real v2 PinkCellShort scene:
 *  - 0.0–4.5s (f   0..134): Shot 10–11 (f 636..770) — Guard actively painting grey -> pink (3/4 angle) + SHADE P-618 CU
 *  - 4.5–6.5s (f 135..194): Shot 1      (f   0.. 59) — Inmate shaking mug (zero knee-bounce, zero lip-sync)
 *  - 6.5–9.0s (f 195..269): Shot 3      (f 125..199) — Inmate walking angrily through blurred foreground bars
 */
export const PinkCellV2Test: React.FC = () => {
  const f = useCurrentFrame();
  let mapped = 636 + f;
  if (f >= 135 && f < 195) {
    mapped = f - 135;
  } else if (f >= 195) {
    mapped = 125 + (f - 195);
  }
  return <PinkCellShort overrideFrame={mapped} />;
};

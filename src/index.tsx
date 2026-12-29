import React from "react";
import { Composition, registerRoot } from "remotion";
import { PinkCellShort, PINK_CELL_TOTAL_FRAMES } from "./videos/pink_cell/PinkCellShort";
import { HybridRoomTest, HYBRID_TEST_FRAMES } from "./videos/hybrid_room_test/HybridRoomTest";

const Root: React.FC = () => (
  <>
    <Composition
      id="PinkCellShort"
      component={PinkCellShort}
      durationInFrames={PINK_CELL_TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="HybridRoomTest"
      component={HybridRoomTest}
      durationInFrames={HYBRID_TEST_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);

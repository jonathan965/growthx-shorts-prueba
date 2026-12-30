import React from "react";
import { Composition, registerRoot } from "remotion";
import { PinkCellShort, PINK_CELL_TOTAL_FRAMES } from "./videos/pink_cell/PinkCellShort";
import { PinkCellV2Test, PINK_CELL_V2_TEST_FRAMES } from "./videos/pink_cell/PinkCellV2Test";
import { ThrowImpactTest, THROW_TEST_FRAMES } from "./videos/throw_test/ThrowImpactTest";
import { BgUpgradeAB, BG_AB_FRAMES } from "./videos/bg_upgrade_ab/BgUpgradeAB";
import { HybridRoomTest, HYBRID_TEST_FRAMES } from "./videos/hybrid_room_test/HybridRoomTest";
import { NewtonCoinsShort, NEWTON_COINS_TOTAL_FRAMES } from "./videos/newton_coins/NewtonCoinsShort";
import { NewtonCoinsTest4s, NEWTON_TEST_4S_FRAMES } from "./videos/newton_coins/NewtonCoinsTest4s";

const Root: React.FC = () => (
  <>
    <Composition
      id="NewtonCoinsShort"
      component={NewtonCoinsShort}
      durationInFrames={NEWTON_COINS_TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="NewtonCoinsTest4s"
      component={NewtonCoinsTest4s}
      durationInFrames={NEWTON_TEST_4S_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="PinkCellShort"
      component={PinkCellShort}
      durationInFrames={PINK_CELL_TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="PinkCellV2Test"
      component={PinkCellV2Test}
      durationInFrames={PINK_CELL_V2_TEST_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="ThrowImpactTest"
      component={ThrowImpactTest}
      durationInFrames={THROW_TEST_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="BgUpgradeAB"
      component={BgUpgradeAB}
      durationInFrames={BG_AB_FRAMES}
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

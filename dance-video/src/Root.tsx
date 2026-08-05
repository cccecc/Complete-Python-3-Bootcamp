import React from "react";
import { Composition } from "remotion";
import { VIDEO } from "./config/edit";
import { totalDurationInFrames } from "./lib/timeline";
import { DanceVideo } from "./compositions/DanceVideo";

export const RemotionRoot: React.FC = () => {
  // 时长由剪辑清单自动算出来，改 clips 不用再手动改这里。
  const durationInFrames = totalDurationInFrames(VIDEO.fps);

  return (
    <>
      {/* 竖屏 9:16 —— 抖音 / 小红书 / Reels */}
      <Composition
        id="DanceVertical"
        component={DanceVideo}
        durationInFrames={durationInFrames}
        fps={VIDEO.fps}
        width={VIDEO.vertical.width}
        height={VIDEO.vertical.height}
      />

      {/* 横屏 16:9 —— B站 / YouTube */}
      <Composition
        id="DanceWide"
        component={DanceVideo}
        durationInFrames={durationInFrames}
        fps={VIDEO.fps}
        width={VIDEO.wide.width}
        height={VIDEO.wide.height}
      />
    </>
  );
};

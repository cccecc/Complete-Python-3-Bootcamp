import React, { useState } from "react";
import {
  AbsoluteFill,
  interpolate,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { ClipSpec } from "../config/edit";
import { THEME } from "../config/edit";
import { Placeholder } from "./Placeholder";

export const Clip: React.FC<{
  clip: ClipSpec;
  trimBefore: number;
  trimAfter: number;
  durationInFrames: number;
  index: number;
}> = ({ clip, trimBefore, trimAfter, durationInFrames, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // 文件名写错 / 文件没放进 public 的时候，给一句能看懂的提示，
  // 而不是让整个预览挂掉。
  const [loadError, setLoadError] = useState<string | null>(null);

  // Ken Burns 缓慢推镜。没配 zoom 就保持不动。
  const scale = clip.zoom
    ? interpolate(frame, [0, durationInFrames], [1, clip.zoom], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;

  const label = clip.label ? (
    <LabelChip text={clip.label} durationInFrames={durationInFrames} fps={fps} />
  ) : null;

  if (!clip.src || loadError) {
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{ transform: `scale(${scale})` }}>
          <Placeholder
            seed={index}
            label={loadError ? `读不到 ${clip.src}` : undefined}
            hint={
              loadError
                ? "确认文件已放进 public/，且 edit.ts 里的文件名完全一致（含大小写和扩展名）"
                : undefined
            }
          />
        </AbsoluteFill>
        {label}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: THEME.bg }}>
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        <OffthreadVideo
          src={staticFile(clip.src)}
          trimBefore={trimBefore}
          trimAfter={trimAfter}
          playbackRate={clip.speed ?? 1}
          muted={clip.mute ?? false}
          // 手机拍的 HDR 素材不做色调映射的话，导出后会发灰。
          toneMapped
          onError={(err) => setLoadError(err.message)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: clip.fit ?? "cover",
          }}
        />
      </AbsoluteFill>
      {label}
    </AbsoluteFill>
  );
};

const LabelChip: React.FC<{
  text: string;
  durationInFrames: number;
  fps: number;
}> = ({ text, durationInFrames, fps }) => {
  const frame = useCurrentFrame();
  const inDur = Math.round(fps * 0.35);
  const opacity = interpolate(
    frame,
    [0, inDur, durationInFrames - inDur, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const slide = interpolate(frame, [0, inDur], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-start",
        alignItems: "flex-start",
        padding: 56,
      }}
    >
      <div
        style={{
          opacity,
          transform: `translateX(${slide}px)`,
          fontFamily: THEME.font,
          fontSize: 30,
          fontWeight: 600,
          color: THEME.text,
          padding: "12px 22px",
          borderRadius: 999,
          background: "rgba(0,0,0,0.42)",
          backdropFilter: "blur(6px)",
          border: `2px solid ${THEME.accent}`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { SubtitleSpec } from "../config/edit";
import { THEME } from "../config/edit";

/** 字幕 / 歌词。时间按成片时间轴，所以放在最外层渲染。 */
export const Subtitles: React.FC<{ subtitles: SubtitleSpec[] }> = ({
  subtitles,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = frame / fps;

  const active = subtitles.find((s) => t >= s.start && t <= s.end);
  if (!active) {
    return null;
  }

  const fadeSeconds = 0.2;
  const opacity = interpolate(
    t,
    [
      active.start,
      active.start + fadeSeconds,
      active.end - fadeSeconds,
      active.end,
    ],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: height * 0.14,
      }}
    >
      <div
        style={{
          opacity,
          fontFamily: THEME.font,
          fontSize: 48,
          fontWeight: 700,
          color: THEME.text,
          textAlign: "center",
          maxWidth: "82%",
          lineHeight: 1.35,
          // 描边保证压在任何画面上都读得清
          textShadow:
            "0 3px 14px rgba(0,0,0,0.9), 0 0 3px rgba(0,0,0,1), 0 0 3px rgba(0,0,0,1)",
        }}
      >
        {active.text}
      </div>
    </AbsoluteFill>
  );
};

/** 踩点闪光：每个拍子来一下短促的白闪 + 边缘辉光。 */
export const BeatPulse: React.FC<{ beats: number[] }> = ({ beats }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const flashSeconds = 0.12;
  // 只看最近的那个拍子，避免每帧扫全表
  let strength = 0;
  for (const b of beats) {
    const delta = t - b;
    if (delta >= 0 && delta < flashSeconds) {
      strength = Math.max(strength, 1 - delta / flashSeconds);
      break;
    }
  }

  if (strength <= 0) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        background: `radial-gradient(circle, transparent 42%, ${THEME.accent}${Math.round(
          strength * 120,
        )
          .toString(16)
          .padStart(2, "0")} 100%)`,
        opacity: strength,
      }}
    />
  );
};

/** 顶部进度条 */
export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = frame / Math.max(1, durationInFrames - 1);

  return (
    <AbsoluteFill style={{ justifyContent: "flex-start" }}>
      <div
        style={{
          height: 8,
          width: `${progress * 100}%`,
          background: `linear-gradient(90deg, ${THEME.accent2}, ${THEME.accent})`,
        }}
      />
    </AbsoluteFill>
  );
};

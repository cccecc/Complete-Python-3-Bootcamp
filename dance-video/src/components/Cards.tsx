import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { THEME } from "../config/edit";

const Card: React.FC<{
  text: string;
  subtitle: string;
  reverse?: boolean;
}> = ({ text, subtitle, reverse }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 200, mass: 0.6 },
  });
  const exit = interpolate(
    frame,
    [durationInFrames - Math.round(fps * 0.4), durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const scale = interpolate(enter, [0, 1], [reverse ? 1.12 : 0.86, 1]);
  const letterSpacing = interpolate(enter, [0, 1], [40, 12]);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 40%, #1a1030, ${THEME.bg} 70%)`,
        alignItems: "center",
        justifyContent: "center",
        fontFamily: THEME.font,
        opacity: exit,
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 130,
            fontWeight: 800,
            color: THEME.text,
            letterSpacing,
            textShadow: `0 0 60px ${THEME.accent}88`,
          }}
        >
          {text}
        </div>
        <div
          style={{
            marginTop: 26,
            fontSize: 34,
            color: THEME.accent2,
            opacity: enter,
            letterSpacing: 4,
          }}
        >
          {subtitle}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: "22%",
          width: interpolate(enter, [0, 1], [0, 320]),
          height: 5,
          borderRadius: 4,
          background: `linear-gradient(90deg, ${THEME.accent}, ${THEME.accent2})`,
        }}
      />
    </AbsoluteFill>
  );
};

export const TitleCard: React.FC<{ text: string; subtitle: string }> = (p) => (
  <Card {...p} />
);

/**
 * 压在画面上的片头字，不占成片时长。
 * 短视频里比单独一张黑卡好用：开头不浪费时间，音乐从第一帧就响。
 */
export const TitleOverlay: React.FC<{ text: string; subtitle: string }> = ({
  text,
  subtitle,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, height } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 200, mass: 0.7 } });
  const exit = interpolate(
    frame,
    [durationInFrames - Math.round(fps * 0.5), durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: height * 0.16,
        fontFamily: THEME.font,
        opacity: exit,
        pointerEvents: "none",
      }}
    >
      {/* 底部压一层渐变，白字压在浅色画面上也读得清 */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.28) 22%, transparent 42%)",
          opacity: enter,
        }}
      />
      <div
        style={{
          transform: `translateY(${interpolate(enter, [0, 1], [40, 0])}px)`,
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 96,
            fontWeight: 800,
            color: THEME.text,
            letterSpacing: interpolate(enter, [0, 1], [26, 8]),
            textShadow: "0 4px 24px rgba(0,0,0,0.85)",
          }}
        >
          {text}
        </div>
        {subtitle ? (
          <div
            style={{
              marginTop: 18,
              fontSize: 34,
              color: THEME.accent2,
              opacity: enter,
              letterSpacing: 3,
              textShadow: "0 2px 12px rgba(0,0,0,0.9)",
            }}
          >
            {subtitle}
          </div>
        ) : null}
        <div
          style={{
            margin: "26px auto 0",
            width: interpolate(enter, [0, 1], [0, 220]),
            height: 5,
            borderRadius: 4,
            background: `linear-gradient(90deg, ${THEME.accent}, ${THEME.accent2})`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const EndCard: React.FC<{ text: string; subtitle: string }> = (p) => (
  <Card {...p} reverse />
);

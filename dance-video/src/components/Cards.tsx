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

export const EndCard: React.FC<{ text: string; subtitle: string }> = (p) => (
  <Card {...p} reverse />
);

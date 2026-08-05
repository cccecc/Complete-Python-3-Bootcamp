import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { THEME } from "../config/edit";

/**
 * 没有素材时顶上的占位画面：一个会跟着节拍跳的小人。
 * 目的是让工程「装完就能跑」，同时验证动画/转场都正常。
 * 你把 clip.src 换成真实文件名后，它就不再出现了。
 */
export const Placeholder: React.FC<{
  label?: string;
  hint?: string;
  seed?: number;
}> = ({ label, hint, seed = 0 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const t = frame / fps;
  const beat = Math.sin(t * Math.PI * 2 * (128 / 60) + seed);
  const bounce = Math.abs(beat) * 26;
  const swing = beat * 32;
  const hue = (t * 40 + seed * 60) % 360;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, hsl(${hue} 60% 14%), ${THEME.bg} 60%)`,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {/* 背景光斑 */}
      <div
        style={{
          position: "absolute",
          width: width * 1.1,
          height: width * 1.1,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${THEME.accent}22, transparent 65%)`,
          transform: `translateY(${-bounce * 2}px) scale(${1 + Math.abs(beat) * 0.08})`,
        }}
      />

      <svg
        width={Math.min(width, height) * 0.5}
        viewBox="0 0 200 300"
        style={{ transform: `translateY(${-bounce}px)` }}
      >
        <g
          stroke={THEME.text}
          strokeWidth={9}
          strokeLinecap="round"
          fill="none"
        >
          <circle cx={100} cy={44} r={26} fill={THEME.text} stroke="none" />
          <line x1={100} y1={70} x2={100} y2={170} />
          {/* 手臂 */}
          <line x1={100} y1={100} x2={100 - 60} y2={100 + swing} />
          <line x1={100} y1={100} x2={100 + 60} y2={100 - swing} />
          {/* 腿 */}
          <line x1={100} y1={170} x2={100 - 42} y2={250 - swing * 0.4} />
          <line x1={100} y1={170} x2={100 + 42} y2={250 + swing * 0.4} />
        </g>
      </svg>

      <div
        style={{
          position: "absolute",
          bottom: height * 0.24,
          textAlign: "center",
          fontFamily: THEME.font,
          color: THEME.text,
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 2 }}>
          {label ?? "占位素材"}
        </div>
        <div style={{ fontSize: 22, opacity: 0.55, marginTop: 10 }}>
          {hint ?? "在 src/config/edit.ts 里把 src: null 换成你的文件名"}
        </div>
      </div>
    </AbsoluteFill>
  );
};

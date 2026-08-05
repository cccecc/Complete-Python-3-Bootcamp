import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { EDIT, THEME } from "../config/edit";
import { resolveTimeline } from "../lib/timeline";
import { presentationFor } from "../lib/transitions";
import { Clip } from "../components/Clip";
import { EndCard, TitleCard, TitleOverlay } from "../components/Cards";
import { BeatPulse, ProgressBar, Subtitles } from "../components/Overlays";

export const DanceVideo: React.FC = () => {
  const { fps, durationInFrames } = useVideoConfig();
  const scenes = resolveTimeline(fps);

  let clipIndex = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: THEME.bg }}>
      <TransitionSeries>
        {scenes.map((scene, i) => {
          const nodes: React.ReactNode[] = [];

          // 转场必须夹在两个 Sequence 中间，所以先吐转场再吐场景。
          if (i > 0 && scene.transitionInFrames > 0) {
            nodes.push(
              <TransitionSeries.Transition
                key={`${scene.id}-transition`}
                presentation={presentationFor(scene.transitionName)}
                timing={linearTiming({
                  durationInFrames: scene.transitionInFrames,
                })}
              />,
            );
          }

          let content: React.ReactNode;
          if (scene.kind === "title" && EDIT.title) {
            content = (
              <TitleCard
                text={EDIT.title.text}
                subtitle={EDIT.title.subtitle}
              />
            );
          } else if (scene.kind === "end" && EDIT.end) {
            content = (
              <EndCard text={EDIT.end.text} subtitle={EDIT.end.subtitle} />
            );
          } else if (scene.clip) {
            content = (
              <Clip
                clip={scene.clip}
                trimBefore={scene.trimBefore}
                trimAfter={scene.trimAfter}
                durationInFrames={scene.durationInFrames}
                index={clipIndex++}
              />
            );
          } else {
            content = null;
          }

          nodes.push(
            <TransitionSeries.Sequence
              key={scene.id}
              durationInFrames={scene.durationInFrames}
            >
              {content}
            </TransitionSeries.Sequence>,
          );

          return <React.Fragment key={`${scene.id}-wrap`}>{nodes}</React.Fragment>;
        })}
      </TransitionSeries>

      {EDIT.music ? (
        <Audio
          src={staticFile(EDIT.music.src)}
          trimBefore={Math.round(EDIT.music.from * fps)}
          volume={(f) => {
            const fadeIn = Math.max(1, Math.round(EDIT.music!.fadeInSeconds * fps));
            const fadeOut = Math.max(
              1,
              Math.round(EDIT.music!.fadeOutSeconds * fps),
            );
            const up = Math.min(1, f / fadeIn);
            const down = Math.min(1, (durationInFrames - f) / fadeOut);
            return EDIT.music!.volume * Math.max(0, Math.min(up, down));
          }}
        />
      ) : null}

      {EDIT.title && EDIT.title.mode === "overlay" ? (
        <Sequence
          durationInFrames={Math.round(EDIT.title.durationInSeconds * fps)}
          name="片头字"
        >
          <TitleOverlay
            text={EDIT.title.text}
            subtitle={EDIT.title.subtitle}
          />
        </Sequence>
      ) : null}

      <BeatPulse beats={EDIT.beats} />
      <Subtitles subtitles={EDIT.subtitles} />
      {EDIT.showProgressBar ? <ProgressBar /> : null}
    </AbsoluteFill>
  );
};

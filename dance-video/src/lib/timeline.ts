import type { ClipSpec, TransitionName } from "../config/edit";
import { EDIT, VIDEO } from "../config/edit";

const DEFAULT_TRANSITION_SECONDS = 0.4;

export type ResolvedScene = {
  id: string;
  kind: "title" | "clip" | "end";
  clip: ClipSpec | null;
  /** 场景自身长度（还没扣掉被转场吃掉的重叠部分） */
  durationInFrames: number;
  /** 进入本场景的转场长度，0 表示硬切 */
  transitionInFrames: number;
  transitionName: TransitionName;
  /** 在最终成片时间轴上的起始帧 */
  startFrame: number;
  /** 源视频裁切，单位为合成帧率下的帧 */
  trimBefore: number;
  trimAfter: number;
};

const secondsToFrames = (seconds: number, fps: number) =>
  Math.max(1, Math.round(seconds * fps));

/**
 * TransitionSeries 里，转场会让前后两个场景重叠。
 * 所以成片总长 = 所有场景长度之和 - 所有转场长度之和。
 */
export const resolveTimeline = (fps: number = VIDEO.fps): ResolvedScene[] => {
  const raw: Omit<ResolvedScene, "startFrame">[] = [];

  // overlay 模式的片头是压在画面上的叠加层，不占时间轴，所以这里不建场景。
  if (EDIT.title && EDIT.title.mode === "card") {
    raw.push({
      id: "title",
      kind: "title",
      clip: null,
      durationInFrames: secondsToFrames(EDIT.title.durationInSeconds, fps),
      transitionInFrames: 0,
      transitionName: "none",
      trimBefore: 0,
      trimAfter: 0,
    });
  }

  EDIT.clips.forEach((clip, i) => {
    const speed = clip.speed ?? 1;
    const sourceSeconds = Math.max(0, clip.to - clip.from);

    // 速度变化后，片段在时间轴上占的长度也要跟着变：
    // 2 秒素材用 0.5 倍速播放 = 时间轴上占 4 秒。
    const durationInFrames = secondsToFrames(sourceSeconds / speed, fps);

    const isFirstScene = raw.length === 0;
    const requested = clip.transition ?? "none";
    const transitionName: TransitionName = isFirstScene ? "none" : requested;
    const transitionInFrames =
      transitionName === "none"
        ? 0
        : secondsToFrames(
            clip.transitionDuration ?? DEFAULT_TRANSITION_SECONDS,
            fps,
          );

    raw.push({
      id: `clip-${i}`,
      kind: "clip",
      clip,
      durationInFrames,
      transitionInFrames,
      transitionName,
      trimBefore: Math.round(clip.from * fps),
      // 注意：trimAfter 是按【时间轴帧】算的，不会被 playbackRate 缩放。
      // 所以慢放片段不能写成 to * fps —— 那样素材只够铺满 (to-from)*fps 帧，
      // 后面会露出背景色。要按片段在时间轴上的实际长度给。
      // speed 为 1 时，下面这行的结果就等于 to * fps。
      trimAfter: Math.round(clip.from * fps) + durationInFrames,
    });
  });

  if (EDIT.end) {
    raw.push({
      id: "end",
      kind: "end",
      clip: null,
      durationInFrames: secondsToFrames(EDIT.end.durationInSeconds, fps),
      transitionInFrames: secondsToFrames(0.5, fps),
      transitionName: "fade",
      trimBefore: 0,
      trimAfter: 0,
    });
  }

  // 转场不能比它两侧的任何一个场景还长，否则 TransitionSeries 会直接报错。
  for (let i = 1; i < raw.length; i++) {
    const maxAllowed =
      Math.min(raw[i - 1].durationInFrames, raw[i].durationInFrames) - 1;
    if (raw[i].transitionInFrames > maxAllowed) {
      raw[i].transitionInFrames = Math.max(0, maxAllowed);
      if (raw[i].transitionInFrames === 0) {
        raw[i].transitionName = "none";
      }
    }
  }

  let cursor = 0;
  return raw.map((scene) => {
    cursor -= scene.transitionInFrames;
    const startFrame = cursor;
    cursor += scene.durationInFrames;
    return { ...scene, startFrame };
  });
};

export const totalDurationInFrames = (fps: number = VIDEO.fps): number => {
  const scenes = resolveTimeline(fps);
  const total = scenes.reduce(
    (acc, s) => acc + s.durationInFrames - s.transitionInFrames,
    0,
  );
  return Math.max(1, total);
};

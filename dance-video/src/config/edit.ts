/**
 * ============================================================
 *  剪辑清单 —— 你平时只需要改这一个文件
 * ============================================================
 *
 *  1. 把舞蹈视频（.mp4 / .mov）放进 dance-video/public/
 *  2. 在下面的 clips 里写上文件名 + 入点/出点（单位：秒）
 *  3. npm run dev  → 浏览器里实时预览
 *  4. npm run render → 导出 out/dance-vertical.mp4
 *
 *  想知道某个视频多长、多少帧率：
 *      npx remotion ffprobe public/你的文件.mp4
 */

export type TransitionName =
  | "none" // 硬切（舞蹈踩点最常用）
  | "fade" // 淡入淡出
  | "slide" // 推入
  | "wipe" // 擦除
  | "flip" // 翻转
  | "flash"; // 闪白硬切，踩重拍很带感

export type ClipSpec = {
  /** public/ 下的文件名。写 null 就用内置的占位动画（方便你没素材时也能预览）。 */
  src: string | null;
  /** 源视频的入点（秒） */
  from: number;
  /** 源视频的出点（秒） */
  to: number;
  /** 播放速度：1 正常，0.5 慢动作，2 快放。默认 1 */
  speed?: number;
  /** 进入这个片段时用什么转场。第一个片段的这个字段会被忽略。默认 none */
  transition?: TransitionName;
  /** 转场时长（秒），默认 0.4 */
  transitionDuration?: number;
  /** 画面上叠的一行小字，比如 "Chorus" / "第二段副歌" */
  label?: string;
  /** 缓慢推镜（Ken Burns）：结束时的放大倍数，比如 1.12。不写就不推镜 */
  zoom?: number;
  /** 静音这个片段的原声（通常配了 BGM 就全部静音） */
  mute?: boolean;
  /** 画面填充方式：cover 铺满裁边（默认），contain 完整显示留黑边 */
  fit?: "cover" | "contain";
};

export type SubtitleSpec = {
  text: string;
  /** 出现时间，单位秒，按【最终成片】的时间轴算，不是源视频 */
  start: number;
  /** 消失时间，单位秒 */
  end: number;
};

export const VIDEO = {
  fps: 30,
  vertical: { width: 1080, height: 1920 },
  wide: { width: 1920, height: 1080 },
} as const;

/** 配色，想换风格改这里就行 */
export const THEME = {
  bg: "#08070c",
  accent: "#ff2e88",
  accent2: "#00e5ff",
  text: "#ffffff",
  font: `'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, -apple-system, 'Segoe UI', sans-serif`,
} as const;

/**
 * 从 BPM 生成踩点时间表，省得手动一个个数拍子。
 * @param bpm    歌曲速度，用手机 App 或 ffprobe 之外的工具量一下
 * @param offset 第一个重拍出现在成片的第几秒
 * @param count  生成多少个拍子
 * @param every  每几拍闪一次（4 = 每小节闪一次）
 */
export const beatsFromBpm = (
  bpm: number,
  offset: number,
  count: number,
  every = 1,
): number[] => {
  const secondsPerBeat = 60 / bpm;
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    out.push(offset + i * secondsPerBeat * every);
  }
  return out;
};

export const EDIT = {
  /** 片头卡，不想要就设成 null */
  title: {
    text: "DANCE",
    subtitle: "2026 / 练习记录",
    durationInSeconds: 2,
  } as { text: string; subtitle: string; durationInSeconds: number } | null,

  /** 片尾卡，不想要就设成 null */
  end: {
    text: "谢谢观看",
    subtitle: "@your_handle",
    durationInSeconds: 2.5,
  } as { text: string; subtitle: string; durationInSeconds: number } | null,

  /**
   * 核心：片段列表。按顺序播放。
   * 现在全是 src: null 的占位片段，所以装完依赖就能直接预览。
   * 把 null 换成你的文件名，比如 "dance-raw.mp4"，再改 from/to 即可。
   */
  clips: [
    {
      src: null,
      from: 0,
      to: 3,
      transition: "none",
      label: "Intro",
      zoom: 1.1,
    },
    {
      src: null,
      from: 3,
      to: 7,
      transition: "flash",
      transitionDuration: 0.25,
      label: "Verse",
    },
    {
      src: null,
      from: 7,
      to: 9,
      speed: 0.5,
      transition: "fade",
      transitionDuration: 0.5,
      label: "慢放 0.5x",
    },
    {
      src: null,
      from: 9,
      to: 13,
      transition: "slide",
      label: "Chorus",
      zoom: 1.08,
    },
  ] as ClipSpec[],

  /** 背景音乐，不要就设成 null。放在 public/ 里 */
  music: null as {
    src: string;
    /** 从音乐的第几秒开始取 */
    from: number;
    /** 音量 0~1 */
    volume: number;
    fadeInSeconds: number;
    fadeOutSeconds: number;
  } | null,

  /** 字幕 / 歌词，时间按成片时间轴 */
  subtitles: [
    { text: "先热个身", start: 0.4, end: 2.2 },
    { text: "这里是主歌", start: 3.2, end: 5.4 },
  ] as SubtitleSpec[],

  /**
   * 踩点闪光的时间点（秒，成片时间轴）。
   * 手写也行，或者用 beatsFromBpm(128, 0.5, 32) 自动生成。
   */
  beats: beatsFromBpm(128, 0.5, 40, 2),

  /** 顶部进度条，短视频里挺好用 */
  showProgressBar: true,
};

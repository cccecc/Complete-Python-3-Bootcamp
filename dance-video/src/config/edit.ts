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

export type TitleSpec = {
  text: string;
  subtitle: string;
  durationInSeconds: number;
  /**
   * card    —— 单独一张黑底卡，占成片时长
   * overlay —— 字压在画面上，不占时长
   *
   * 30 秒以内的短视频建议用 overlay：不浪费开头两秒，
   * 而且音乐能从第一帧就响（音乐混在视频里的时候尤其重要）。
   */
  mode: "card" | "overlay";
};

export const EDIT = {
  /** 片头，不想要就设成 null */
  title: {
    text: "甲乙丙丁",
    subtitle: "",
    durationInSeconds: 2.5,
    mode: "overlay",
  } as TitleSpec | null,

  /** 片尾卡，不想要就设成 null */
  end: null as { text: string; subtitle: string; durationInSeconds: number } | null,

  /**
   * 核心：片段列表。按顺序播放。
   *
   * ⚠️ 你的音乐是混在视频里的，所以【每一刀都会让音乐跳一下】，
   *    变速也会把音乐一起拉长/压短。所以这里只放一条连续片段，
   *    靠 from/to 裁掉头尾的废镜头就行，效果交给下面的叠加层去做。
   *
   *    真要多机位拼接的话：给每个片段加 mute: true，
   *    再把原声单独导出成 mp3 放进 music，音乐才会连贯。
   */
  clips: [
    {
      src: "甲乙丙丁.MP4",
      // 跑 npm run prep 看缩略图，把这两个数换成真正开始跳/跳完的时间
      from: 0,
      to: 30,
      transition: "none",
      zoom: 1.06, // 极缓慢推镜，静态机位会显得没那么呆
    },
  ] as ClipSpec[],

  /**
   * 单独的背景音乐。音乐已经混在视频里的话保持 null。
   * 放在 public/ 里。
   */
  music: null as {
    src: string;
    /** 从音乐的第几秒开始取 */
    from: number;
    /** 音量 0~1 */
    volume: number;
    fadeInSeconds: number;
    fadeOutSeconds: number;
  } | null,

  /** 字幕 / 歌词，时间按成片时间轴。不需要就留空数组 */
  subtitles: [] as SubtitleSpec[],

  /**
   * 踩点闪光的时间点（秒，成片时间轴）。
   * 跑 npm run beats -- public/甲乙丙丁.MP4，把它打印的那行贴过来替换掉。
   */
  beats: beatsFromBpm(124.0, 0.303, 31, 2),

  /** 顶部进度条。微信视频号/小红书这类竖屏短视频建议关掉，画面更干净 */
  showProgressBar: false,
};

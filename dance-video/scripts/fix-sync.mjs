/**
 * 修掉导出文件里音频比画面晚 42.7ms 的问题。
 *
 *   node scripts/fix-sync.mjs out/dance-vertical.mp4
 *
 * 起因：AAC 编码器有 2048 采样的前导延迟（48kHz 下正好 42.667ms），
 * Remotion 混流时没把它补偿掉，导致成片里音乐整体比画面晚 1.28 帧@30fps。
 * 实测：pcm-16 和 mp3 都是 0 延迟，只有默认的 aac 有，所以确认是前导延迟。
 *
 * 对跳舞视频来说这个必须修 —— 动作和鼓点差一帧多，看着就是"没踩上"。
 *
 * 做法：把音轨开头这 2048 个采样裁掉再重新封装。视频流原样复制不重编码，
 * 画质完全无损；音频重编一次 AAC，ffmpeg 这次会正确写入 edit list。
 */
import { execFileSync } from "node:child_process";
import { existsSync, renameSync, statSync } from "node:fs";
import { parse, join } from "node:path";
import { ROOT } from "./lib/media.mjs";

// AAC-LC 前导延迟 2048 采样，Remotion 以 48kHz 输出音频
const AAC_PRIMING_SECONDS = 2048 / 48000;

const input = process.argv[2];
if (!input) {
  console.error("用法: node scripts/fix-sync.mjs <导出的视频文件>");
  process.exit(1);
}
if (!existsSync(input)) {
  console.error(`找不到 ${input}`);
  process.exit(1);
}

const { dir, name, ext } = parse(input);
const tmp = join(dir, `${name}.sync-fix${ext}`);

const before = statSync(input).size;

execFileSync(
  "npx",
  [
    "remotion", "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
    "-i", input,
    // 视频原样搬过去，一帧都不重编
    "-c:v", "copy",
    "-af", `atrim=start=${AAC_PRIMING_SECONDS},asetpts=PTS-STARTPTS`,
    "-c:a", "aac",
    "-b:a", "192k",
    "-movflags", "+faststart",
    tmp,
  ],
  { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] },
);

renameSync(tmp, input);

console.log(
  `已修正音画同步：音轨前移 ${(AAC_PRIMING_SECONDS * 1000).toFixed(1)}ms` +
    `  (${(before / 1024 / 1024).toFixed(1)} MB → ${(statSync(input).size / 1024 / 1024).toFixed(1)} MB)`,
);

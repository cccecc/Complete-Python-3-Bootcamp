import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../..", import.meta.url));
export const PUBLIC_DIR = join(ROOT, "public");

/** 调用 Remotion 自带的 ffmpeg，用户不需要另外装。 */
export const ffmpeg = (args, { quiet = true } = {}) =>
  execFileSync(
    "npx",
    ["remotion", "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", ...args],
    { cwd: ROOT, stdio: ["ignore", "ignore", quiet ? "ignore" : "inherit"] },
  );

export const pad = (n, w) => String(n).padStart(w, "0");

export const dirSizeKb = (dir) =>
  readdirSync(dir).reduce((a, f) => a + statSync(join(dir, f)).size, 0) / 1024;

export const fmtDuration = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, "0")}`;
};

/**
 * 按固定间隔抽缩略图。文件名里带时间戳，直接就能拿来填 edit.ts 的 from/to。
 * -ss 放在 -i 前面走的是关键帧快速定位，长素材也很快。
 */
export const extractThumbs = ({ source, outDir, duration, interval, width }) => {
  let count = 0;
  for (let t = 0; t < duration; t += interval) {
    ffmpeg([
      "-ss", String(t),
      "-i", source,
      "-frames:v", "1",
      "-vf", `scale=${width}:-2`,
      join(outDir, `${pad(count, 3)}_${t.toFixed(1)}s.png`),
    ]);
    count++;
  }
  return count;
};

/** 抽出单声道低码率音频。3 分钟大约 2MB，聊天窗口发得动。 */
export const extractAudio = ({ source, outFile }) => {
  ffmpeg([
    "-i", source,
    "-vn",
    "-ac", "1",
    "-ar", "44100",
    "-c:a", "libmp3lame",
    "-b:a", "96k",
    outFile,
  ]);
};

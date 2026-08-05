/**
 * 按固定间隔从素材里抽缩略图，方便隔着屏幕讨论「第几秒那个动作」。
 *
 *   npm run thumbs -- 我的舞蹈.mp4          # 自动分成 ~24 张
 *   npm run thumbs -- 我的舞蹈.mp4 5        # 每 5 秒一张
 *
 * 用的是 Remotion 自带的 ffmpeg，不需要你另外装。
 * 输出到 thumbs/<文件名>/ ，一张几十 KB，可以直接拖进聊天窗口。
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, readdirSync, statSync } from "node:fs";
import { join, parse } from "node:path";
import { fileURLToPath } from "node:url";
import { getVideoMetadata } from "@remotion/renderer";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PUBLIC_DIR = join(ROOT, "public");
const THUMB_WIDTH = 320;
const TARGET_COUNT = 24;

const fileName = process.argv[2];
if (!fileName) {
  console.error("用法: npm run thumbs -- <public 里的文件名> [每隔几秒]");
  process.exit(1);
}

const source = join(PUBLIC_DIR, fileName);
try {
  statSync(source);
} catch {
  console.error(`public/ 里找不到 ${fileName}`);
  console.error(`现有文件: ${readdirSync(PUBLIC_DIR).join(", ") || "(空)"}`);
  process.exit(1);
}

const meta = await getVideoMetadata(source);
const duration = meta.durationInSeconds;
const interval = Number(process.argv[3]) || Math.max(1, duration / TARGET_COUNT);

const outDir = join(ROOT, "thumbs", parse(fileName).name);
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const pad = (n, w) => String(n).padStart(w, "0");
let count = 0;

for (let t = 0; t < duration; t += interval) {
  const label = `${pad(count, 3)}_${t.toFixed(1)}s.png`;
  execFileSync(
    "npx",
    [
      "remotion", "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
      // -ss 放在 -i 前面是关键帧快速定位，几百帧也就几秒钟
      "-ss", String(t),
      "-i", source,
      "-frames:v", "1",
      "-vf", `scale=${THUMB_WIDTH}:-2`,
      join(outDir, label),
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  count++;
}

const totalKb =
  readdirSync(outDir).reduce((a, f) => a + statSync(join(outDir, f)).size, 0) /
  1024;

console.log(`\n抽了 ${count} 张，每 ${interval.toFixed(1)} 秒一张，共 ${totalKb.toFixed(0)} KB`);
console.log(`位置: thumbs/${parse(fileName).name}/`);
console.log(`\n文件名里的数字就是这一帧在源视频的第几秒，可以直接拿来填 edit.ts 的 from/to。`);

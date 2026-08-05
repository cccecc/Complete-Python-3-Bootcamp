/**
 * 按固定间隔从素材里抽缩略图，方便隔着屏幕讨论「第几秒那个动作」。
 *
 *   npm run thumbs -- 我的舞蹈.mp4          # 自动分成 ~24 张
 *   npm run thumbs -- 我的舞蹈.mp4 5        # 每 5 秒一张
 *
 * 想连音频一起备齐（给别人远程帮你排时间轴用），跑 npm run prep 而不是这个。
 */
import { mkdirSync, rmSync, readdirSync, existsSync } from "node:fs";
import { join, parse } from "node:path";
import { getVideoMetadata } from "@remotion/renderer";
import { ROOT, PUBLIC_DIR, extractThumbs, dirSizeKb } from "./lib/media.mjs";

const THUMB_WIDTH = 320;
const TARGET_COUNT = 24;

const fileName = process.argv[2];
if (!fileName) {
  console.error("用法: npm run thumbs -- <public 里的文件名> [每隔几秒]");
  process.exit(1);
}

const source = join(PUBLIC_DIR, fileName);
if (!existsSync(source)) {
  console.error(`public/ 里找不到 ${fileName}`);
  const present = readdirSync(PUBLIC_DIR).filter((f) => !f.startsWith("."));
  console.error(`现有文件: ${present.join(", ") || "(空)"}`);
  process.exit(1);
}

const meta = await getVideoMetadata(source);
const duration = meta.durationInSeconds;
const interval = Number(process.argv[3]) || Math.max(1, duration / TARGET_COUNT);

const name = parse(fileName).name;
const outDir = join(ROOT, "thumbs", name);
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const count = extractThumbs({
  source,
  outDir,
  duration,
  interval,
  width: THUMB_WIDTH,
});

console.log(
  `\n抽了 ${count} 张，每 ${interval.toFixed(1)} 秒一张，共 ${dirSizeKb(outDir).toFixed(0)} KB`,
);
console.log(`位置: thumbs/${name}/`);
console.log(
  `\n文件名里的数字就是这一帧在源视频的第几秒，可以直接拿来填 edit.ts 的 from/to。`,
);

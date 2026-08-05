/**
 * 一条命令，把「让别人隔着网络帮你剪这条素材」需要的东西全备齐。
 *
 *   npm run prep -- IMG_1983.mov
 *
 * 生成 brief/ 目录，里面是：
 *   report.txt   素材参数（时长/分辨率/帧率/编码）
 *   thumbs/      每隔几秒一张缩略图，文件名带时间戳
 *   audio.mp3    单声道 96k 音频，用来算 BPM 和重拍位置
 *
 * 整个目录通常几 MB，原片一动不动留在你自己电脑上。
 */
import { mkdirSync, rmSync, statSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join, parse } from "node:path";
import { getVideoMetadata } from "@remotion/renderer";
import {
  ROOT,
  PUBLIC_DIR,
  extractAudio,
  extractThumbs,
  dirSizeKb,
  fmtDuration,
} from "./lib/media.mjs";

const THUMB_WIDTH = 360;
const TARGET_THUMBS = 30;

const fileName = process.argv[2];
if (!fileName) {
  console.error("用法: npm run prep -- <public 里的文件名> [每隔几秒抽一张]");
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
const interval = Number(process.argv[3]) || Math.max(1, duration / TARGET_THUMBS);

const briefDir = join(ROOT, "brief");
const thumbDir = join(briefDir, "thumbs");
rmSync(briefDir, { recursive: true, force: true });
mkdirSync(thumbDir, { recursive: true });

const sourceMb = statSync(source).size / 1024 / 1024;
const report = [
  `文件        ${fileName}`,
  `时长        ${fmtDuration(duration)}  (${duration.toFixed(3)} 秒)`,
  `分辨率      ${meta.width} x ${meta.height}`,
  `帧率        ${meta.fps.toFixed(3)}`,
  `视频编码    ${meta.codec}`,
  `音频编码    ${meta.audioCodec ?? "无音轨"}`,
  `原片大小    ${sourceMb.toFixed(1)} MB`,
  `缩略图间隔  ${interval.toFixed(1)} 秒`,
].join("\n");

writeFileSync(join(briefDir, "report.txt"), report + "\n");
console.log(report);

console.log("\n抽缩略图 ...");
const count = extractThumbs({
  source,
  outDir: thumbDir,
  duration,
  interval,
  width: THUMB_WIDTH,
});

let audioNote = "";
if (meta.audioCodec) {
  console.log("抽音频 ...");
  extractAudio({ source, outFile: join(briefDir, "audio.mp3") });
  const kb = statSync(join(briefDir, "audio.mp3")).size / 1024;
  audioNote = `audio.mp3   ${(kb / 1024).toFixed(1)} MB`;
} else {
  audioNote = "（这条素材没有音轨，跳过音频）";
}

const thumbKb = dirSizeKb(thumbDir);
console.log(`
brief/ 准备好了：
  report.txt  素材参数
  thumbs/     ${count} 张缩略图，共 ${thumbKb.toFixed(0)} KB
  ${audioNote}

把 brief 整个目录压缩后发过来就行，原片不用动。
`);

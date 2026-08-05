/**
 * 扫一遍 public/ 里的视频，把时长 / 帧率 / 分辨率打出来。
 * 用途：填 src/config/edit.ts 里的 from / to 之前，先知道素材有多长。
 *
 *   npm run probe
 */
import { readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { getVideoMetadata } from "@remotion/renderer";

const PUBLIC_DIR = fileURLToPath(new URL("../public", import.meta.url));
const VIDEO_EXT = new Set([".mp4", ".mov", ".mkv", ".webm", ".m4v", ".avi"]);

const fmt = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, "0")}`;
};

const files = readdirSync(PUBLIC_DIR)
  .filter((f) => VIDEO_EXT.has(extname(f).toLowerCase()))
  .sort();

if (files.length === 0) {
  console.log(
    "public/ 里还没有视频文件。把你的舞蹈视频拷进去，再跑一次 npm run probe。",
  );
  process.exit(0);
}

for (const file of files) {
  const path = join(PUBLIC_DIR, file);
  try {
    const meta = await getVideoMetadata(path);
    const sizeMb = statSync(path).size / 1024 / 1024;
    console.log(`\n${file}`);
    console.log(`  时长      ${fmt(meta.durationInSeconds)}  (${meta.durationInSeconds.toFixed(3)} 秒)`);
    console.log(`  分辨率    ${meta.width} x ${meta.height}`);
    console.log(`  帧率      ${meta.fps.toFixed(3)}`);
    console.log(`  编码      ${meta.codec}`);
    console.log(`  音轨      ${meta.audioCodec ?? "无"}`);
    console.log(`  文件大小  ${sizeMb.toFixed(1)} MB`);
    console.log(
      `  配置示例  { src: "${file}", from: 0, to: ${Math.min(5, meta.durationInSeconds).toFixed(1)} },`,
    );
  } catch (err) {
    console.log(`\n${file}\n  读取失败: ${err.message}`);
  }
}

console.log("\n把上面的『配置示例』贴进 src/config/edit.ts 的 clips 里，改改 from/to 就能用。");

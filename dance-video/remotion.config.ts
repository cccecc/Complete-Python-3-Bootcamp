import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// 舞蹈视频动作快，码率给足一点，避免快速运动时糊成一团。
Config.setCodec("h264");
Config.setCrf(18);
// 并发渲染的线程数；机器卡的话调小。null = 自动。
Config.setConcurrency(null);

// 本地开发用不到这段。只有在无法联网下载 Chrome 的环境（容器 / CI）里，
// 设了 REMOTION_BROWSER_EXECUTABLE 就会用系统里已有的 Chromium。
if (process.env.REMOTION_BROWSER_EXECUTABLE) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER_EXECUTABLE);
}

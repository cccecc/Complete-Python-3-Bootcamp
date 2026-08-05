# dance-video

用 [Remotion](https://www.remotion.dev/) 剪舞蹈视频的工程。剪辑清单是代码，改完存盘，浏览器里立刻能看到结果。

**核心思路**：你只需要改 `src/config/edit.ts` 一个文件 —— 在里面写「用哪个视频的第几秒到第几秒、配什么转场、几倍速」，其余的时间轴计算、转场衔接、渲染导出都是自动的。

---

## 1. 跑起来

```bash
cd dance-video
npm install
npm run dev
```

浏览器会打开 Remotion Studio，左边是合成列表，中间是预览播放器，底部是时间轴。

**装完就能直接预览** —— 工程里放了一段内置的占位动画（一个跟着节拍跳的小人），所以哪怕你还没放素材，也能先看看片头卡、转场、字幕长什么样。

## 2. 放进你自己的舞蹈视频

```bash
# 把视频拷进 public/
cp ~/Desktop/我的舞蹈.mp4 public/

# 看看它多长、多少帧率、什么编码
npm run probe
```

`npm run probe` 会输出类似这样的东西，直接抄进配置就行：

```
我的舞蹈.mp4
  时长      3:24.50  (204.500 秒)
  分辨率    1080 x 1920
  帧率      30.000
  配置示例  { src: "我的舞蹈.mp4", from: 0, to: 5.0 },
```

然后打开 `src/config/edit.ts`，把 `clips` 换成你的：

```ts
clips: [
  // 开场 5 秒
  { src: "我的舞蹈.mp4", from: 12.5, to: 17.5, label: "Intro", zoom: 1.1 },

  // 踩重拍闪白硬切，接副歌
  { src: "我的舞蹈.mp4", from: 48.0, to: 56.0, transition: "flash", transitionDuration: 0.25 },

  // 这段最好看，慢放 0.5 倍
  { src: "我的舞蹈.mp4", from: 72.0, to: 74.0, speed: 0.5, transition: "fade", label: "慢放" },

  // 另一条素材也能混进来
  { src: "第二条.mp4", from: 3.0, to: 9.0, transition: "slide" },
],
```

存盘，预览窗口会自动刷新。

## 3. 导出

```bash
npm run render        # 竖屏 9:16 → out/dance-vertical.mp4
npm run render:wide   # 横屏 16:9 → out/dance-wide.mp4
npm run still         # 导出一张封面图
```

---

## 配置项速查

全部在 `src/config/edit.ts` 里。

### 片段 `clips`

| 字段 | 说明 |
|---|---|
| `src` | `public/` 下的文件名。`null` = 用占位动画 |
| `from` / `to` | 源视频的入点 / 出点，**单位秒** |
| `speed` | `1` 正常，`0.5` 慢动作，`2` 快放。默认 `1` |
| `transition` | 进入这个片段时的转场，见下表。默认 `none` |
| `transitionDuration` | 转场时长（秒），默认 `0.4` |
| `label` | 画面左上角的小标签，比如 `"Chorus"` |
| `zoom` | 缓慢推镜的结束倍数，比如 `1.12`。不写就不推镜 |
| `mute` | 静音这段的原声（配了 BGM 一般全静音） |
| `fit` | `"cover"` 铺满裁边（默认）/ `"contain"` 完整显示留黑边 |

改 `speed` 时不用管时长 —— 2 秒素材用 `0.5` 倍速播放，时间轴上会自动变成 4 秒。

### 转场 `transition`

| 值 | 效果 | 什么时候用 |
|---|---|---|
| `none` | 硬切 | 舞蹈踩点最常用，干脆利落 |
| `flash` | 闪白硬切 | 踩重拍，比淡入淡出有劲 |
| `fade` | 淡入淡出 | 段落之间换气 |
| `slide` | 推入 | 换机位 / 换场地 |
| `wipe` | 擦除 | 同上 |
| `flip` | 翻转 | 用多了会腻，偶尔来一下 |

这几个都是纯 CSS/DOM 实现的，不依赖 WebGL，任何机器上渲染结果都一致。

### 踩点闪光 `beats`

手写时间点，或者用 BPM 自动生成：

```ts
// 128 BPM 的歌，第一个重拍在 0.5 秒，生成 40 个，每 2 拍闪一次
beats: beatsFromBpm(128, 0.5, 40, 2),

// 也可以手写
beats: [0.5, 1.4, 2.3, 4.1],
```

### 字幕 `subtitles`

时间按**成片时间轴**算，不是源视频：

```ts
subtitles: [
  { text: "第一段", start: 0.4, end: 2.2 },
  { text: "这里是副歌", start: 6.0, end: 9.5 },
],
```

### 背景音乐 `music`

```ts
music: {
  src: "bgm.mp3",     // 放在 public/
  from: 0,            // 从音乐的第几秒开始取
  volume: 0.8,
  fadeInSeconds: 1,
  fadeOutSeconds: 1.5,
},
```

配了 BGM 之后，一般把所有片段加上 `mute: true`，不然原声和音乐会打架。

### 片头片尾 / 配色

`title`、`end` 设成 `null` 就是不要。配色在 `THEME` 里改，`accent` 是主色，`accent2` 是辅色。

---

## 目录结构

```
dance-video/
├─ src/
│  ├─ config/edit.ts        ← 剪辑清单，平时只改这个
│  ├─ lib/
│  │  ├─ timeline.ts        把「秒」翻译成 Remotion 的帧，处理转场重叠
│  │  └─ transitions.ts     转场名字 → Remotion 转场实现
│  ├─ components/
│  │  ├─ Clip.tsx           单个片段：裁剪 / 变速 / 推镜 / 标签
│  │  ├─ Cards.tsx          片头卡、片尾卡
│  │  ├─ Overlays.tsx       字幕、踩点闪光、进度条
│  │  └─ Placeholder.tsx    没素材时的占位动画
│  ├─ compositions/DanceVideo.tsx   主时间线
│  └─ Root.tsx              注册竖屏 / 横屏两个合成
├─ scripts/probe.mjs        npm run probe，读素材信息
└─ public/                  你的视频和音乐放这里（不进 git）
```

素材文件不进 git（见 `.gitignore`），视频太大了。

---

## 几个容易踩的坑

**时长不用手动改。** 成片长度由 `clips` 自动算出来（`src/lib/timeline.ts`），加片段、改速度都不用去动 `Root.tsx`。

**转场会「吃掉」时长。** 0.4 秒的转场意味着前后两段各重叠 0.2 秒，所以成片总长 = 各段之和 − 各转场之和。如果转场比它相邻的片段还长，代码会自动把它压短，不会报错。

**手机拍的 HDR 素材。** `Clip.tsx` 里开了 `toneMapped`，不开的话 iPhone 拍的视频导出后会发灰。

**渲染慢。** 在 `remotion.config.ts` 里调 `Config.setConcurrency()`；画质不够就调 `setCrf`，数字越小越清晰、文件越大（默认 18，舞蹈这种快动作画面建议别超过 20）。

**没法联网下载 Chrome 的环境**（服务器 / CI）：

```bash
REMOTION_BROWSER_EXECUTABLE=/path/to/chromium npm run render
```

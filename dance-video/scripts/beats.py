#!/usr/bin/env python3
"""
从音频里估计 BPM 和第一个重拍的位置，直接产出能贴进 edit.ts 的配置行。

    python3 scripts/beats.py public/IMG_1983.mov
    python3 scripts/beats.py brief/audio.mp3 --min-bpm 90 --max-bpm 180

做法：
  1. 用 Remotion 自带的 ffmpeg 解码成单声道 PCM
  2. 短时傅里叶变换 → 谱通量（只取能量上升的部分）得到起始点包络
  3. 在 BPM×相位 的细网格上搜索，找让所有拍子落点能量之和最大的那一组

只依赖 numpy。舞曲这种速度恒定的素材用固定速度模型就够了，
而且 edit.ts 里的 beatsFromBpm() 要的正是「BPM + 起始偏移」这两个数。
"""
import argparse
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

SAMPLE_RATE = 22050
FRAME_SIZE = 2048
HOP = 512


def decode_to_mono(path: Path) -> np.ndarray:
    """用 ffmpeg 把任意音视频解成 22050Hz 单声道 float 数组。"""
    with tempfile.TemporaryDirectory() as tmp:
        wav_path = Path(tmp) / "audio.wav"
        proc = subprocess.run(
            [
                "npx", "remotion", "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-i", str(path),
                "-vn",                      # 丢掉视频轨
                "-ac", "1",                 # 单声道
                "-ar", str(SAMPLE_RATE),
                "-c:a", "pcm_s16le",
                str(wav_path),
            ],
            capture_output=True,
            text=True,
            cwd=Path(__file__).resolve().parent.parent,
        )
        if proc.returncode != 0 or not wav_path.exists():
            sys.exit(f"解码失败：\n{proc.stderr.strip()}")

        with wave.open(str(wav_path), "rb") as w:
            frames = w.readframes(w.getnframes())
            samples = np.frombuffer(frames, dtype="<i2").astype(np.float64)

    if samples.size == 0:
        sys.exit("这个文件里没有音频轨。")
    return samples / 32768.0


def onset_envelope(samples: np.ndarray) -> tuple[np.ndarray, float]:
    """谱通量起始点包络。返回 (包络, 包络的帧率)。"""
    n_frames = 1 + (len(samples) - FRAME_SIZE) // HOP
    if n_frames < 4:
        sys.exit("音频太短，没法估计节拍。")

    window = np.hanning(FRAME_SIZE)
    # 用 stride 视图一次性切出所有帧，避免 python 层循环
    strides = (samples.strides[0] * HOP, samples.strides[0])
    frames = np.lib.stride_tricks.as_strided(
        samples, shape=(n_frames, FRAME_SIZE), strides=strides
    )
    spectrum = np.abs(np.fft.rfft(frames * window, axis=1))

    # 压缩动态范围，否则包络会被鼓点的绝对音量主导
    spectrum = np.log1p(spectrum * 10.0)

    # 只累加「能量上升」的部分 —— 这就是起始点的特征
    flux = np.diff(spectrum, axis=0)
    env = np.maximum(flux, 0).sum(axis=1)

    # 减去局部均值，压掉持续音造成的基线漂移
    win = 21
    kernel = np.ones(win) / win
    baseline = np.convolve(env, kernel, mode="same")
    env = np.maximum(env - baseline, 0)

    if env.max() > 0:
        env /= env.max()
    return env, SAMPLE_RATE / HOP


def envelope_times(n: int) -> np.ndarray:
    """
    包络第 i 个值对应的真实时刻。

    两处偏移不能漏，否则算出来的重拍会系统性偏早近 70ms（在 30fps 下是两帧）：
      - 每个 STFT 帧覆盖 FRAME_SIZE 个采样，代表的是它的【中心】而不是起点
      - env 来自相邻两帧的差分，所以还要再推后一个 HOP
    """
    return (np.arange(n) * HOP + HOP + FRAME_SIZE / 2) / SAMPLE_RATE


# 人对速度的感知集中在 120 BPM 附近。没有这个先验的话，
# 慢一倍的速度每拍都能压中强起始点，平均分反而更高，150 会被认成 75。
TEMPO_CENTER = 120.0
TEMPO_SIGMA = 0.9  # 单位是八度


def search_tempo(
    env: np.ndarray, env_fps: float, min_bpm: float, max_bpm: float
) -> tuple[float, float, float]:
    """在 BPM×相位 网格上搜索。返回 (bpm, 起始偏移秒数, 匹配得分)。"""
    times = envelope_times(len(env))
    duration = float(times[-1])

    best = (0.0, 0.0, -1.0, -1.0)
    for bpm in np.arange(min_bpm, max_bpm + 0.05, 0.1):
        period = 60.0 / bpm
        n_beats = int(duration / period)
        if n_beats < 4:
            continue
        # 相位在一个周期内扫 24 个位置就够，后面再细化
        phases = np.linspace(0, period, 24, endpoint=False)
        # beat_times: (相位数, 拍数)
        beat_times = phases[:, None] + np.arange(n_beats)[None, :] * period
        scores = np.interp(beat_times, times, env, left=0, right=0).sum(axis=1)
        # 除以拍数，否则慢速（拍少）会吃亏、快速会占便宜
        scores = scores / n_beats
        prior = np.exp(-0.5 * (np.log2(bpm / TEMPO_CENTER) / TEMPO_SIGMA) ** 2)
        weighted = scores * prior
        i = int(np.argmax(weighted))
        if weighted[i] > best[3]:
            best = (float(bpm), float(phases[i]), float(scores[i]), float(weighted[i]))

    bpm, phase, score, _ = best
    if score < 0:
        sys.exit("没能估出节拍，试试用 --min-bpm / --max-bpm 缩小范围。")

    # 在最优解附近把相位再细化一遍
    period = 60.0 / bpm
    n_beats = int(duration / period)
    fine = np.linspace(phase - period / 24, phase + period / 24, 81)
    beat_times = fine[:, None] + np.arange(n_beats)[None, :] * period
    scores = np.interp(beat_times, times, env, left=0, right=0).sum(axis=1)
    phase = float(fine[int(np.argmax(scores))])

    return bpm, phase % period, score


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("file", type=Path, help="音频或视频文件")
    ap.add_argument("--min-bpm", type=float, default=70.0)
    ap.add_argument("--max-bpm", type=float, default=190.0)
    args = ap.parse_args()

    if not args.file.exists():
        sys.exit(f"找不到文件：{args.file}")

    print(f"解码 {args.file.name} ...")
    samples = decode_to_mono(args.file)
    duration = len(samples) / SAMPLE_RATE
    print(f"音频时长 {duration:.1f} 秒")

    env, env_fps = onset_envelope(samples)
    bpm, offset, score = search_tempo(env, env_fps, args.min_bpm, args.max_bpm)

    # 速度翻倍/减半都能对上节拍，报一下另一种可能，方便人工判断
    alt = bpm * 2 if bpm * 2 <= args.max_bpm else (bpm / 2 if bpm / 2 >= args.min_bpm else None)

    print()
    print(f"  BPM          {bpm:.1f}" + (f"   （也可能是 {alt:.1f}，快慢一倍同样对得上）" if alt else ""))
    print(f"  第一个重拍    {offset:.3f} 秒")
    print(f"  匹配强度      {score:.3f}   （越高说明节奏越规整；低于 0.05 建议人工核对）")

    beats_total = int((duration - offset) / (60.0 / bpm))
    print()
    print("贴进 src/config/edit.ts：")
    print()
    print(f"  // 每 2 拍闪一次；想每拍都闪就把最后的 2 改成 1")
    print(f"  beats: beatsFromBpm({bpm:.1f}, {offset:.3f}, {max(1, beats_total // 2)}, 2),")
    print()
    print("每小节（4 拍）的时间点，可以拿来对齐切点：")
    bar = 4 * 60.0 / bpm
    bars = [offset + i * bar for i in range(int((duration - offset) / bar))]
    print("  " + "  ".join(f"{t:.2f}" for t in bars[:16]) + ("  ..." if len(bars) > 16 else ""))


if __name__ == "__main__":
    main()

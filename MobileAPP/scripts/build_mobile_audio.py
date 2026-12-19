# -*- coding: utf-8 -*-
"""把 web/audio/clips 的 VOICEVOX 母带（48k/128k mp3）转成 App 用的 Opus ogg。

只取 <ID>.<key>.mp3（key ∈ f1..f4, m1..m4，共 13,764 条），不带旧 Edge 兜底。
同时产出：
  <out>/clips_motion.js    window.CLIP_DUR = { id: {key: durationSec, ...}, ... }（给 shell.js 预排程）
  <out>/manifest.json      统计与失败清单

用法：
  python scripts/build_mobile_audio.py --src ..\\web\\audio\\clips --out build\\mobile_audio --bitrate 32
"""
import argparse
import json
import os
import re
import subprocess
import sys
import time
from concurrent.futures import ProcessPoolExecutor

import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
PAT = re.compile(r"^(JP-[A-Za-z0-9]+-\d{4})\.(f[1-4]|m[1-4])\.mp3$")
EXPECT = 13764


def measure(dst):
    """用 libsndfile 解码 ogg 读时长（秒）。失败返回 0。"""
    try:
        import soundfile as sf
        info = sf.info(dst)
        return round(info.frames / float(info.samplerate), 3)
    except Exception:
        return 0.0


def transcode(job):
    src, dst, bitrate, force = job
    if (not force) and os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
        return dst, os.path.getsize(dst), measure(dst), "skip"
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    tmp = dst + ".part.ogg"
    cmd = [
        FFMPEG, "-y", "-loglevel", "error", "-i", src,
        "-ac", "1", "-ar", "24000",
        "-c:a", "libopus", "-b:a", f"{bitrate}k", "-vbr", "on",
        "-application", "audio", "-frame_duration", "40",
        "-map_metadata", "-1",
        "-f", "ogg", tmp,
    ]
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode != 0:
        msg = r.stderr.decode("utf-8", "ignore")[:300]
        if os.path.exists(tmp):
            os.remove(tmp)
        return dst, 0, 0.0, "FAIL " + msg
    os.replace(tmp, dst)
    return dst, os.path.getsize(dst), measure(dst), "ok"


def main():
    ap = argparse.ArgumentParser()
    here = os.path.dirname(os.path.abspath(__file__))
    mob = os.path.dirname(here)
    ap.add_argument("--src", default=os.path.join(mob, "..", "web", "audio", "clips"))
    ap.add_argument("--out", default=os.path.join(mob, "build", "mobile_audio"))
    ap.add_argument("--bitrate", type=int, default=32)
    ap.add_argument("--workers", type=int, default=max(2, min(12, (os.cpu_count() or 4) - 2)))
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    src = os.path.abspath(args.src)
    out = os.path.abspath(args.out)
    clips_out = os.path.join(out, "clips")
    jobs = []
    for f in sorted(os.listdir(src)):
        m = PAT.match(f)
        if not m:
            continue
        sid, key = m.group(1), m.group(2)
        jobs.append((os.path.join(src, f), os.path.join(clips_out, f"{sid}.{key}.ogg"), args.bitrate, args.force))
    print(f"files={len(jobs)} (expect {EXPECT}) workers={args.workers} bitrate={args.bitrate}k -> {clips_out}", flush=True)
    if args.limit:
        jobs = jobs[: args.limit]
    elif len(jobs) != EXPECT:
        print(f"WARN: 文件数 {len(jobs)} != {EXPECT}", flush=True)

    t0 = time.time()
    done = fail = skip = 0
    total_bytes = 0
    durs = {}
    fails = []
    with ProcessPoolExecutor(max_workers=args.workers) as ex:
        for i, (dst, size, dur, status) in enumerate(ex.map(transcode, jobs, chunksize=24), 1):
            base = os.path.basename(dst)[:-4]           # ID.key
            sid, key = base.rsplit(".", 1)
            if status in ("ok", "skip"):
                if status == "ok":
                    done += 1
                else:
                    skip += 1
                total_bytes += size
                if dur > 0:
                    durs.setdefault(sid, {})[key] = dur
            else:
                fail += 1
                fails.append(f"{base} :: {status}")
            if i % 500 == 0 or i == len(jobs):
                el = time.time() - t0
                print(f"  {i}/{len(jobs)}  ok={done} skip={skip} fail={fail}  {total_bytes/1048576:.1f} MB  {i/max(el,0.1):.1f}/s", flush=True)

    dur_total = round(sum(sum(v.values()) for v in durs.values()), 1)
    man = {
        "source": "web/audio/clips VOICEVOX 48k/128k mp3 -> Opus",
        "bitrate": f"{args.bitrate}k",
        "sample_rate": 24000,
        "channels": 1,
        "codec": "libopus",
        "count": done + skip,
        "bytes": total_bytes,
        "duration_total_sec": dur_total,
        "missing_duration": sum(1 for v in durs.values() for d in v.values() if d <= 0),
        "fails": fails,
    }
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "manifest.json"), "w", encoding="utf-8") as fh:
        json.dump(man, fh, ensure_ascii=False, indent=1)
    with open(os.path.join(out, "clips_motion.js"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("/* 自动生成：App 端预排程用的每句时长（秒）。build_mobile_audio.py 产出，勿手改 */\n")
        fh.write("window.CLIP_DUR = ")
        json.dump(durs, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")
    with open(os.path.join(out, "clips_motion.json"), "w", encoding="utf-8") as fh:
        json.dump(durs, fh, ensure_ascii=False, separators=(",", ":"))
    print(json.dumps({k: v for k, v in man.items() if k != "fails"}, ensure_ascii=False))
    print("clips_motion.js:", round(os.path.getsize(os.path.join(out, "clips_motion.js")) / 1024, 1), "KB; sentences:", len(durs))
    if fails:
        print("FAILED:", len(fails))
        for line in fails[:10]:
            print(" ", line)
        sys.exit(1)


if __name__ == "__main__":
    main()
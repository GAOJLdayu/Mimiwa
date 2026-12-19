#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""04_voicevox_masters.py — 耳轮日语版 · VOICEVOX 多音色母带生成（本地开源引擎，无需联网）

输出：web/audio/clips/<ID>.<key>.mp3   （例：JP-L1-0001.f1.mp3）
  - 48 kHz 单声道 MP3 128 kbps（LAME q2），~70 KB / 句（旧版 24 kHz 56 kbps 高频段噪声大，已弃用）
  - 可随时 Ctrl+C；再次运行自动跳过已生成文件（断点续跑）
  - 句子 gender 为 male-only 只生成男声，female-only 只生成女声，any 生成全部 8 位

用法（在项目根目录）：
  python pipeline/04_voicevox_masters.py                  # 全量 8 音色（约 1.38 万条，GPU 约 45 分钟）
  python pipeline/04_voicevox_masters.py --voices f1,m1   # 只补指定音色
  python pipeline/04_voicevox_masters.py --limit 20       # 先小批量试听
  python pipeline/04_voicevox_masters.py --force          # 覆盖重生成
  python pipeline/04_voicevox_masters.py --roster-only    # 只重写 web/data/voices.js

引擎：本机 VOICEVOX Engine 0.26.2（DirectML GPU 版）
  <你的 run.exe> --use_gpu
  默认连 http://127.0.0.1:50021；连不上会按 DEFAULT_ENGINE_EXE 或 --engine-exe 指定的路径拉起。
  若没有 GPU 版，可手动启动 CPU 版 run.exe --no-use_gpu，脚本一样能用（慢约 6 倍）。

依赖：lameenc（pip install lameenc）
"""
import argparse
import io
import json
import os
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import wave
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CORPUS = os.path.join(ROOT, "web", "data", "corpus.json")
VOICES_JS = os.path.join(ROOT, "web", "data", "voices.js")
CLIPS = os.path.join(ROOT, "web", "audio", "clips")

DEFAULT_ENGINE = "http://127.0.0.1:50021"
DEFAULT_ENGINE_EXE = os.environ.get("VOICEVOX_ENGINE_EXE", r"C:\path\to\voicevox_engine\run.exe")
OUT_SR = 48000     # 让引擎直接输出 48 kHz（24 kHz 模型上采样后交给 LAME，高频段失真明显更低）
BITRATE = 128      # kbps，48 kHz 单声道（参考：56 kbps 时 4–8 kHz 段 SNR 仅 ~10 dB，高频发毛发刺）
LAME_Q = 2         # lameenc quality（0 最好 9 最差）


class _Tee:
    """把 stdout 同时写进日志文件（Windows 控制台编码不一致时也能回看）。"""
    def __init__(self, log_path):
        self.f = open(log_path, "a", encoding="utf-8")
        self.out = sys.stdout
    def write(self, s):
        try: self.out.write(s)
        except Exception: pass
        self.f.write(s); self.f.flush()
    def flush(self):
        try: self.out.flush()
        except Exception: pass
        self.f.flush()


# ---------------------------------------------------------------- 音色名册
# key 用作文件名后缀；gender 只用于「自动」分配，与发音人无关的硬性限制走句子的 gender 字段。
# 想换人/加人：改这里 → 跑 --roster-only 重写 voices.js → 正常跑本脚本即可（旧文件不会被删）。
VOICES = [
    {"key": "f1", "speaker": 2,  "character": "四国めたん", "style": "ノーマル", "gender": "f",
     "label": "四国めたん（清爽女声）"},
    {"key": "f2", "speaker": 8,  "character": "春日部つむぎ", "style": "ノーマル", "gender": "f",
     "label": "春日部つむぎ（活泼女声）"},
    # 九州そら 默认语速明显比其他人慢（实测 0.20–0.21 秒/拍，其他人 0.12–0.14），
    # 循环里像拖着一口气；用 speed=1.45 把拍速拉回同一档，intonation 略提一点免得太平。
    {"key": "f3", "speaker": 16, "character": "九州そら", "style": "ノーマル", "gender": "f",
     "label": "九州そら（沉静女声）", "speed": 1.45, "intonation": 1.12},
    {"key": "f4", "speaker": 9,  "character": "波音リツ", "style": "ノーマル", "gender": "f",
     "label": "波音リツ（低音女声）"},
    {"key": "m1", "speaker": 11, "character": "玄野武宏", "style": "ノーマル", "gender": "m",
     "label": "玄野武宏（标准男声）"},
    {"key": "m2", "speaker": 13, "character": "青山龍星", "style": "ノーマル", "gender": "m",
     "label": "青山龍星（播音男声）"},
    {"key": "m3", "speaker": 12, "character": "白上虎太郎", "style": "ふつう", "gender": "m",
     "label": "白上虎太郎（少年感男声）"},
    {"key": "m4", "speaker": 21, "character": "剣崎雌雄", "style": "ノーマル", "gender": "m",
     "label": "剣崎雌雄（低沉男声）"},
]
# 可选合成参数：speed→speedScale、pitch→pitchScale、intonation→intonationScale、volume→volumeScale（不写=引擎默认 1.0/0.0）


def write_voices_js():
    roster = [{
        "key": v["key"], "name": v["character"], "style": v["style"],
        "label": v["label"], "short": v["label"].split("（")[0], "gender": v["gender"],
        "speaker": v["speaker"],
    } for v in VOICES]
    body = "/* 由 pipeline/04_voicevox_masters.py 自动生成，勿手改；改音色名册请改该脚本的 VOICES */\n"
    body += "window.VOICE_ROSTER = " + json.dumps(roster, ensure_ascii=False, indent=2) + ";\n"
    with open(VOICES_JS, "w", encoding="utf-8") as f:
        f.write(body)
    print(f"已写 {os.path.relpath(VOICES_JS, ROOT)}（{len(roster)} 个音色）", flush=True)


# ---------------------------------------------------------------- 引擎
def _http_json(url, data=None, headers=None, timeout=60):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method="POST" if data is not None or url.find("/audio_query") > 0 else "GET")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def engine_up(base):
    try:
        with urllib.request.urlopen(base + "/version", timeout=3) as r:
            return r.status == 200
    except Exception:
        return False


def ensure_engine(base, exe, auto_start):
    if engine_up(base):
        return None
    if not auto_start or not exe or not os.path.exists(exe):
        sys.exit(f"连不上 VOICEVOX 引擎 {base}，且未能自动启动（--engine-exe={exe}）。\n"
                 "请先手动启动引擎：run.exe --host 127.0.0.1 --port 50021 --use_gpu --cors_policy_mode all")
    port = urllib.parse.urlparse(base).port or 50021
    print(f"启动引擎：{exe}（端口 {port}）…", flush=True)
    workdir = os.path.dirname(exe)
    log = open(os.path.join(os.path.dirname(exe), "engine_autostart.log"), "a", encoding="utf-8")
    p = subprocess.Popen(
        [exe, "--host", "127.0.0.1", "--port", str(port), "--use_gpu", "--cors_policy_mode", "all"],
        cwd=workdir, stdout=log, stderr=subprocess.STDOUT,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0) | getattr(subprocess, "DETACHED_PROCESS", 0),
    )
    for _ in range(60):
        time.sleep(1)
        if engine_up(base):
            print("引擎就绪。", flush=True)
            return p
        if p.poll() is not None:
            sys.exit(f"引擎进程退出（code={p.returncode}），见 {workdir}\\engine_autostart.log")
    sys.exit("引擎启动超时（60s）")


# ---------------------------------------------------------------- 合成
def wav_to_mp3(wav_bytes):
    import lameenc
    with wave.open(io.BytesIO(wav_bytes), "rb") as w:
        rate = w.getframerate()
        ch = w.getnchannels()
        pcm = w.readframes(w.getnframes())
    enc = lameenc.Encoder()
    enc.set_bit_rate(BITRATE)
    enc.set_in_sample_rate(rate)
    enc.set_channels(ch)
    enc.set_quality(LAME_Q)
    return enc.encode(pcm) + enc.flush()


def synth_one(base, voice, text, timeout):
    spk = voice["speaker"]
    q = _http_json(
        base + "/audio_query?text=" + urllib.parse.quote(text) + "&speaker=" + str(spk),
        data=b"", headers={"Content-Type": "application/x-www-form-urlencoded"}, timeout=timeout)
    q = json.loads(q)
    q["outputSamplingRate"] = OUT_SR
    if "speed" in voice: q["speedScale"] = voice["speed"]
    if "pitch" in voice: q["pitchScale"] = voice["pitch"]
    if "intonation" in voice: q["intonationScale"] = voice["intonation"]
    if "volume" in voice: q["volumeScale"] = voice["volume"]
    q = json.dumps(q).encode("utf-8")
    wav = _http_json(
        base + "/synthesis?speaker=" + str(spk), data=q,
        headers={"Content-Type": "application/json"}, timeout=timeout)
    return wav_to_mp3(wav)


def allowed_voices(sentence, voices):
    g = sentence.get("gender") or "any"
    if g == "male-only":
        return [v for v in voices if v["gender"] == "m"]
    if g == "female-only":
        return [v for v in voices if v["gender"] == "f"]
    return list(voices)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=os.environ.get("VOICEVOX_ENGINE", DEFAULT_ENGINE))
    ap.add_argument("--engine-exe", default=DEFAULT_ENGINE_EXE)
    ap.add_argument("--no-autostart", action="store_true")
    ap.add_argument("--voices", default="", help="逗号分隔的 key，如 f1,m1；留空=全部")
    ap.add_argument("--levels", default="", help="逗号分隔，如 L1,L2；留空=全部")
    ap.add_argument("--limit", type=int, default=0, help="只处理前 N 句（试听用）")
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--timeout", type=int, default=120)
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--roster-only", action="store_true")
    args = ap.parse_args()
    base = args.engine.rstrip("/")

    write_voices_js()
    if args.roster_only:
        return

    os.makedirs(CLIPS, exist_ok=True)
    os.makedirs(os.path.join(ROOT, "pipeline", "reports"), exist_ok=True)
    sys.stdout = _Tee(os.path.join(ROOT, "pipeline", "reports", "voicevox_masters.log"))

    with open(CORPUS, encoding="utf-8") as f:
        corpus = json.load(f)
    sentences = corpus["sentences"] if isinstance(corpus, dict) else corpus

    keys = set(x.strip() for x in args.voices.split(",") if x.strip())
    voices = [v for v in VOICES if not keys or v["key"] in keys]
    if keys - {v["key"] for v in voices}:
        sys.exit(f"未知音色 key：{sorted(keys - {v['key'] for v in voices})}；可选 {[v['key'] for v in VOICES]}")
    lv = set(x.strip().upper() for x in args.levels.split(",") if x.strip())
    if lv:
        sentences = [s for s in sentences if s["id"].split("-")[1] in lv]
    if args.limit:
        sentences = sentences[:args.limit]

    tasks = []
    for s in sentences:
        for v in allowed_voices(s, voices):
            path = os.path.join(CLIPS, f"{s['id']}.{v['key']}.mp3")
            if args.force or not (os.path.exists(path) and os.path.getsize(path) > 1500):
                tasks.append((s, v, path))
    total_planned = sum(len(allowed_voices(s, voices)) for s in sentences)
    # 按音色分组提交：引擎的模型缓存有限，男女/角色交替请求会导致反复换模型（实测慢 4–5 倍）
    vorder = {v["key"]: i for i, v in enumerate(VOICES)}
    tasks.sort(key=lambda t: (vorder[t[1]["key"]], t[0]["id"]))
    print(f"计划 {total_planned} 条；已有 {total_planned - len(tasks)} 条；本次待生成 {len(tasks)} 条；{len(voices)} 个音色 / {len(sentences)} 句；workers={args.workers}", flush=True)
    if not tasks:
        print("全部已存在，无需生成。")
        return

    ensure_engine(base, args.engine_exe, not args.no_autostart)
    stop = threading.Event()
    lock = threading.Lock()
    done = [0]
    failed = []
    t0 = time.time()

    def work(item):
        s, v, path = item
        last = None
        for attempt in range(4):
            try:
                mp3 = synth_one(base, v, s["tts"], args.timeout)
                if len(mp3) < 1000:
                    raise RuntimeError("mp3 太小")
                tmp = path + ".tmp"
                with open(tmp, "wb") as f:
                    f.write(mp3)
                os.replace(tmp, path)
                return True
            except Exception as e:
                last = e
                time.sleep(0.5 * (attempt + 1))
        with lock:
            failed.append((s["id"], v["key"], repr(last)))
        return False

    with ThreadPoolExecutor(args.workers) as ex:
        futs = [ex.submit(work, t) for t in tasks]
        for fut in as_completed(futs):
            fut.result()
            with lock:
                done[0] += 1
                n = done[0]
            if n % 200 == 0 or n == len(tasks):
                dt = time.time() - t0
                rate = n / dt
                eta = (len(tasks) - n) / rate if rate > 0 else 0
                print(f"{n}/{len(tasks)}  {rate:.2f} 条/s  已用 {dt/60:.1f} 分  预计剩余 {eta/60:.1f} 分  失败 {len(failed)}", flush=True)

    ok = done[0] - len(failed)
    print(f"完成：成功 {ok}，失败 {len(failed)}，用时 {(time.time()-t0)/60:.1f} 分", flush=True)
    if failed:
        for x in failed[:20]:
            print("  失败：", x)

    # 汇总：每个音色在允许的句子里覆盖多少
    print("\n覆盖率（按各句 gender 允许的音色计）：", flush=True)
    with open(CORPUS, encoding="utf-8") as f:
        all_s = json.load(f)["sentences"]
    for v in VOICES:
        need = [s for s in all_s if v in allowed_voices(s, [v])]
        have = sum(1 for s in need if os.path.exists(os.path.join(CLIPS, f"{s['id']}.{v['key']}.mp3")))
        print(f"  {v['key']} {v['character']:<8} {have}/{len(need)}", flush=True)


if __name__ == "__main__":
    main()
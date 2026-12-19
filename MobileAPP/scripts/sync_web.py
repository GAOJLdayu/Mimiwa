#!/usr/bin/env python3
"""把网页版 web/ 同步成 App 端 app/www/。

做四件事：
  1. 拷 web/ 的静态资源（不含 audio/、data/corpus.json、*.map）到 app/www/
  2. 拷 App 专属文件：appweb/shell.js → js/shell.js、appweb/mobile.css → css/mobile.css、
     build/mobile_audio/clips_motion.js → data/clips_motion.js、字体子集 → assets/fonts/
  3. 增量同步 build/mobile_audio/clips/*.ogg → app/www/audio/clips/（按大小跳过未变的）
  4. 改写 index.html：移动端 viewport、CSP、appflag.js（window.EARJAP_APP=true）、
     mobile.css、clips_motion.js、shell.js
"""
import argparse
import json
import os
import re
import shutil
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
MOBILE = HERE.parent
ROOT = MOBILE.parent
SRC = ROOT / "web"
DEST = MOBILE / "app" / "www"
APPWEB = MOBILE / "appweb"
BUILD = MOBILE / "build"

EXCLUDE_DIRS = {"audio", "node_modules", ".git"}
EXCLUDE_EXT = {".map"}
EXCLUDE_REL = {"data/corpus.json"}  # 网页调试用的 JSON，App 只加载 corpus.js


def fmt_mb(n):
    return f"{n / 1048576:.1f} MB"


def sync_static():
    DEST.mkdir(parents=True, exist_ok=True)
    for p in list(DEST.iterdir()):
        if p.name == "audio":
            continue
        if p.is_dir():
            shutil.rmtree(p)
        else:
            p.unlink()
    n = 0
    for dirpath, dirnames, filenames in os.walk(SRC):
        rel = Path(dirpath).relative_to(SRC)
        dirnames[:] = sorted(d for d in dirnames if d not in EXCLUDE_DIRS and not d.startswith("."))
        for fn in filenames:
            rp = (rel / fn).as_posix()
            if (rel / fn).suffix.lower() in EXCLUDE_EXT:
                continue
            if rp in EXCLUDE_REL or rp.startswith("audio/"):
                continue
            dst = DEST / rel / fn
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(Path(dirpath) / fn, dst)
            n += 1
    return n


def sync_app_files():
    pairs = [
        (APPWEB / "shell.js", DEST / "js" / "shell.js"),
        (APPWEB / "mobile.css", DEST / "css" / "mobile.css"),
        (BUILD / "mobile_audio" / "clips_motion.js", DEST / "data" / "clips_motion.js"),
        (BUILD / "font" / "EJSerifJP-sub.woff2", DEST / "assets" / "fonts" / "EJSerifJP-sub.woff2"),
    ]
    for src, dst in pairs:
        if not src.exists():
            raise SystemExit(f"缺少 {src}（先跑对应的构建脚本）")
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
    (DEST / "js" / "appflag.js").write_text(
        "/* App 构建注入：让 app.js 走 AppSession 分支（本文件不进入网页版） */\n"
        "window.EARJAP_APP = true;\n",
        encoding="utf-8",
    )
    lic = MOBILE / "assets" / "OFL-NotoSerifJP.txt"
    if lic.exists():
        shutil.copy2(lic, DEST / "assets" / "fonts" / "OFL-NotoSerifJP.txt")


def sync_audio():
    sdir = BUILD / "mobile_audio" / "clips"
    ddir = DEST / "audio" / "clips"
    if not sdir.exists():
        raise SystemExit(f"缺少 {sdir}：先跑 scripts/build_mobile_audio.py")
    ddir.mkdir(parents=True, exist_ok=True)
    want = set()
    copied = skipped = 0
    total = 0
    for fn in os.listdir(sdir):
        if not fn.endswith(".ogg"):
            continue
        want.add(fn)
        s = sdir / fn
        d = ddir / fn
        ss = s.stat()
        if d.exists():
            ds = d.stat()
            if ds.st_size == ss.st_size and ds.st_mtime >= ss.st_mtime:
                skipped += 1
                total += ds.st_size
                continue
        shutil.copy2(s, d)
        copied += 1
        total += ss.st_size
    removed = 0
    for fn in os.listdir(ddir):
        if fn not in want:
            (ddir / fn).unlink()
            removed += 1
    # 用 clips_motion.json 核对索引完整
    motion = BUILD / "mobile_audio" / "clips_motion.json"
    missing = []
    if motion.exists():
        data = json.loads(motion.read_text(encoding="utf-8"))
        for sid, voices in data.items():
            for k in voices:
                if f"{sid}.{k}.ogg" not in want:
                    missing.append(f"{sid}.{k}.ogg")
    return len(want), copied, skipped, removed, total, missing


def patch_index():
    p = DEST / "index.html"
    html = p.read_text(encoding="utf-8")
    csp = (
        '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; '
        "script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
        "media-src 'self' blob: data:; font-src 'self'; connect-src 'self'\">"
    )
    html, n1 = re.subn(
        r'<meta name="viewport"[^>]*>',
        '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0, viewport-fit=cover">',
        html, count=1)
    html, n2 = re.subn(r'(<title>)', csp + '\n<script src="js/appflag.js"></script>\n\\1', html, count=1)
    html, n3 = re.subn(
        r'(<link rel="stylesheet" href="css/style\.css[^"]*">)',
        '\\1\n<link rel="stylesheet" href="css/mobile.css">', html, count=1)
    html, n4 = re.subn(
        r'(<script src="data/voices\.js[^"]*"></script>)',
        '\\1\n<script src="data/clips_motion.js"></script>', html, count=1)
    html, n5 = re.subn(
        r'(<script src="js/app\.js[^"]*"></script>)',
        '\\1\n<script src="js/shell.js"></script>', html, count=1)
    if not all([n1, n2, n3, n4, n5]):
        raise SystemExit(f"index.html 注入失败：{n1},{n2},{n3},{n4},{n5}")
    p.write_text(html, encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-audio", action="store_true")
    args = ap.parse_args()
    t0 = time.time()
    n = sync_static()
    sync_app_files()
    patch_index()
    print(f"[static] {n} files -> {DEST}")
    if args.skip_audio:
        print("[audio] skipped")
    else:
        want, copied, skipped, removed, total, missing = sync_audio()
        print(f"[audio] {want} ogg ({fmt_mb(total)}), copied {copied}, skipped {skipped}, removed {removed}")
        if missing:
            print(f"[audio] WARN: {len(missing)} indexed clips missing, e.g. {missing[:5]}")
    dt = time.time() - t0
    print(f"[done] {dt:.1f}s; www = {fmt_mb(sum(f.stat().st_size for f in DEST.rglob('*') if f.is_file()))}")


if __name__ == "__main__":
    main()
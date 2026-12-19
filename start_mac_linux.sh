#!/usr/bin/env bash
# 耳轮日语版：起一个本地静态服务再打开浏览器
set -e
cd "$(dirname "$0")/web"

PY=python3
command -v $PY >/dev/null 2>&1 || PY=python
command -v $PY >/dev/null 2>&1 || { echo "需要 python3"; exit 1; }

echo "耳轮日语版：http://127.0.0.1:8765/"
( sleep 1; command -v open >/dev/null && open http://127.0.0.1:8765/ || \
  command -v xdg-open >/dev/null && xdg-open http://127.0.0.1:8765/ ) &
$PY -m http.server 8765 --bind 127.0.0.1
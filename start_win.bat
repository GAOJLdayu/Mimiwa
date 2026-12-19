@echo off
chcp 65001 >nul
cd /d "%~dp0web"

where python >nul 2>nul
if errorlevel 1 (
  echo 没找到 python。请装 Python 3 后重试，或直接在浏览器里打开 web\index.html。
  pause
  exit /b 1
)

echo 耳轮日语版：http://127.0.0.1:8765/
echo 关掉这个窗口就停止。
start "" http://127.0.0.1:8765/
python -m http.server 8765 --bind 127.0.0.1
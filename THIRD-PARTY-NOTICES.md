# 第三方依赖与致谢

本仓库（EarJap-Mimiwa 耳轮）的代码以 MIT 发布，语料文本以 CC BY 4.0 发布；
下列第三方资产、服务与依赖仍归各自作者所有，按各自条款使用。

## 1. 语音：VOICEVOX Engine 与 8 位角色音声

`web/audio/clips/` 下的 13,764 条 MP3 母带（48 kHz 单声道 128 kbps）以及 App 内转码的 Opus 音频，
均由本地运行的 **VOICEVOX Engine 0.26.2** 合成。VOICEVOX Engine 本体是开源软件，
其许可与源码见上游仓库（https://github.com/VOICEVOX/voicevox_engine）；
**8 位角色的音声模型归各自原作者所有，遵循各自的利用规约**，不随本项目 MIT 许可再授权。

按各角色利用规约要求，特此署名（**请勿删除**）：

- VOICEVOX:四国めたん
- VOICEVOX:春日部つむぎ
- VOICEVOX:九州そら
- VOICEVOX:波音リツ
- VOICEVOX:玄野武宏
- VOICEVOX:青山龍星
- VOICEVOX:白上虎太郎
- VOICEVOX:剣崎雌雄

| key | 角色 | 规约原文 |
| :--- | :--- | :--- |
| `f1` | 四国めたん（ノーマル） | https://zunko.jp/con_ongen_kiyaku.html |
| `f2` | 春日部つむぎ（ノーマル） | https://tsumugi-official.studio.site/rule |
| `f3` | 九州そら（ノーマル） | https://zunko.jp/con_ongen_kiyaku.html |
| `f4` | 波音リツ（ノーマル） | http://canon-voice.com/kiyaku.html |
| `m1` | 玄野武宏（ノーマル） | https://www.virvoxproject.com/voicevoxの利用規約 |
| `m2` | 青山龍星（ノーマル） | https://www.virvoxproject.com/voicevoxの利用規約 |
| `m3` | 白上虎太郎（ふつう） | https://www.virvoxproject.com/voicevoxの利用規約 |
| `m4` | 剣崎雌雄（ノーマル） | https://frontier.creatia.cc/fanclubs/413/posts/4507 |

注意事项：

- **青山龍星**：个人使用署名即可；**企业参与的使用需事先向 ななはぴ 确认**。
- VOICEVOX 软件利用规约要求：把生成的音频交给别人使用时，需让对方同样遵守署名与规约。
  本仓库已在根目录 `README.md`、网页「?」帮助弹窗、`web/audio/clips/README.md` 保留署名；
  **如果你fork后重新分发音频或衍生作品，请原样保留这些署名（最好也保留到你的发行包里）。**
- 如果你不打算遵守某位角色的规约，请删除对应 `*.{key}.mp3` / `*.{key}.ogg`，或修改 `MobileAPP` 的 `VOICES` 名单后自行重新合成/转码。

## 2. 字体：Noto Serif JP

- `MobileAPP/build/NotoSerifJP.ttf`（源字体，13.6 MB）与 `MobileAPP/build/font/EJSerifJP-sub.woff2`（按语料用字裁剪的 woff2 子集，约 536 KB）
- 作者：Google / Adobe（Noto 项目），许可：**SIL Open Font License 1.1**
- 许可全文：`MobileAPP/assets/OFL-NotoSerifJP.txt`
- 源字体下载地址：https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notoserifjp/NotoSerifJP%5Bwght%5D.ttf

## 3. 运行时与构建工具

| 组件 | 用途 | 许可 / 说明 |
| :--- | :--- | :--- |
| Capacitor 7（`@capacitor/core`、`@capacitor/android`、`@capacitor/cli`） | 把 `web/` 打包进安卓 WebView | MIT，https://github.com/ionic-team/capacitor |
| Android Gradle Plugin / AndroidX / Android SDK | 安卓构建 | Apache-2.0 等各自条款，见 Android Open Source Project |
| Node.js 22、JDK 21 | 构建工具 | 各自条款 |
| Python 3 + `lameenc` | `pipeline/04_voicevox_masters.py` 编码 MP3 | `lameenc` 为 LAME 的 Python 绑定（LGPL），仅构建期使用，不随仓库分发 |
| `imageio-ffmpeg`、`soundfile`、`Pillow`、`fonttools`、`brotli` | `MobileAPP/scripts/` 转码、字体子集、图标/截图生成 | 仅构建期使用 |
| 无头 Chrome / Playwright（可选） | `check_app_web.js` / `shot_app.js` 自检与截图 | 仅开发期使用 |

## 4. 未纳入本仓库的旧素材

早期曾用微软 Edge 在线 TTS（Nanami / Keita）生成过 3,596 条兜底母带，仅作本地过渡使用，
**不随本开源仓库分发**，对应脚本 `03_tts_masters.py` 也没有纳入。前端 `web/js/audio.js` 里
保留的 `.f.mp3` / `.m.mp3` 查找分支无害，遇到同名文件时才会生效。
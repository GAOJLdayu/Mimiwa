# 耳轮日语 · Android 离线 App（v1.0.0）

侧载用的纯离线安装包：**不联网、不登录、无广告，不申请网络权限与麦克风权限**。本目录是 App 的可公开构建源码（网页版在仓库根 `../web/`，共用同一套前端逻辑）。

## 成品

| 项 | 值 |
| :--- | :--- |
| 文件名 | `EarJap-Mimiwa-1.0.0-offline.apk`（正式分发放 GitHub Releases，不入库） |
| 大小 | 280,036,302 字节（267.1 MB） |
| SHA-256 | `3927ffe989384a4db04447ad5f537c3be473c454d6cf1d80045528dcf5135157` |
| 包名 / 应用名 | `com.earjap.mimiwa` / 耳轮日语 |
| 版本 | versionName `1.0.0` / versionCode `1` |
| SDK | minSdk 26（Android 8.0）/ targetSdk 35 |
| 签名证书 | `CN=EarJap Mimiwa, OU=Family, O=EarJap Mimiwa, L=Hangzhou, ST=Zhejiang, C=CN`（v2 + v3） |
| 证书 SHA-256 | `956ecebb967d82912b16fa0249f7e52db5a3bffc7824f6c7ec9e83bb130aa6f1` |
| 申请权限 | `FOREGROUND_SERVICE`、`FOREGROUND_SERVICE_MEDIA_PLAYBACK`、`WAKE_LOCK`、`POST_NOTIFICATIONS`，以及 AndroidX 自动生成的 `com.earjap.mimiwa.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` |

**没有 `INTERNET`、`ACCESS_NETWORK_STATE`、`RECORD_AUDIO` 等权限**；`AndroidManifest.xml` 设置 `usesCleartextTraffic="false"`，`sync_web.py` 注入的 CSP 只允许本域资源。通知栏媒体控制由 `PlaybackService`（前台服务）提供。

## 安装

1. 把 APK 传到安卓手机（Android 8.0 及以上）。
2. 点击安装，按系统提示允许「安装未知来源应用」。
3. 首次打开即是全部 1,798 句与离线母带，无需任何网络。

> 以后升级版本必须继续用同一把密钥重签，否则系统视为不同应用，无法覆盖安装（需要卸载重装，本地进度会丢——先导出进度）。

## 使用要点

- 点底部 ▶ 开始：同一句按 5 分钟 / 10 分钟 / 连续循环；前 20% 语速 ×0.85、中段 ×1.0、末 20% ×1.12（磁带式：音高随语速走）。`appweb/shell.js` 里的 `STAGE_RATES=[0.85,1.0,1.12]` 改成 `[1,1,1]` 可关掉阶段变速。
- 自动音色：每读完一遍换一位 VOICEVOX 角色（8 位轮流）；也可在「音色与参数」里指定角色。语料标注 `male-only` / `female-only` 的句子不会越界，越界时自动回退并在音源行提示「按句子标注换人」。
- 盲听 / 半提示 / 精学三档在播放台第一行切换；注音（汉字+假名 / 仅汉字 / 仅假名）、中文、词汇可单独开关。
- 播放中可直接点 `›` 切下一句：旧句预排程段立刻全部 stop，不会叠音、也不会出现两段同时响；暂停中切句保持暂停。
- 「选句 ▾」打开底部抽屉：搜索、最近 14 天热力图、难度层级 / 领域 / 说话人限制 / 语音现象 / 语法家族 / 学习状态筛选、句子列表；筛选后自动重排当前句。
- 「⋯」里是导出 / 导入 / 清理进度；导出走原生 `Shell.saveText` 系统分享保存 JSON。
- 「ⓘ」帮助 / 关于弹窗里保留 VOICEVOX 署名与字体许可。
- 通知栏 / 锁屏媒体控制：播放、暂停、上一句、下一句。
- 进度存在 WebView localStorage（键 `earjap.v1`）：听满 540 秒自动记为已学，1,798 句 × 10 分钟 = 约 300 小时。

### 与网页版的差异

| 项 | 网页版（`../web/`） | App 版 v1 |
| :--- | :--- | :--- |
| 音频格式 | 48 kHz MP3 128 kbps（1.13 GB） | 24 kHz 单声道 Opus 32 kbps（约 257 MB，13,764 条） |
| 播放引擎 | HTMLAudio 逐遍循环 | Web Audio 整段预排程（一次排 5 或 10 分钟，最多 600 段） |
| 录音 | 支持（IndexedDB） | 不提供，不申请麦克风 |
| 快捷键面板 | 支持 | 隐藏（手机无键盘） |
| 字体 | 系统自带体 | 内置 Noto Serif JP 子集（OFL 1.1，`EJSerifJP-sub.woff2`） |
| 导出 | 浏览器下载文件 | 原生 `Shell.saveText` → 系统分享 |
| 布局 | 桌面双栏 | 手机单栏：卡片 + 固定墨色播放台 + 底部抽屉；L1–L6 六色、模块配色区分 |

## 目录

```
MobileAPP/
├─ README.md                 本文件
├─ appweb/
│  ├─ shell.js               App 壳：Web Audio 预排程播放 / AppSession 接缝 / 通知栏 / DOM 适配
│  └─ mobile.css             手机排版与模块配色（纸墨朱 + L1–L6 六色）
├─ scripts/
│  ├─ build_mobile_audio.py  MP3 母带 → Opus 32k + clips_motion.js/json
│  ├─ build_font_subset.py   Noto Serif JP 子集（按语料用字裁剪 → woff2）
│  ├─ make_android_icons.py  由 web/assets/logo.png 生成安卓图标与启动图
│  ├─ sync_web.py            ../web → app/www 同步并注入 App 标记 / CSP / 字体 / 音频清单
│  ├─ check_app_web.js       无头 Chrome 自检（31 项：时钟、循环、切句防叠音等）
│  └─ shot_app.js            手机视口截图
├─ assets/
│  └─ OFL-NotoSerifJP.txt    Noto Serif JP 字体许可全文
├─ build/
│  ├─ NotoSerifJP.ttf        字体源（OFL 1.1，13.6 MB，已入库）
│  ├─ font/EJSerifJP-sub.woff2  预生成子集（536 KB，已入库）
│  └─ mobile_audio/          转码产物（被 .gitignore 排除，本地生成）
└─ app/
   ├─ capacitor.config.json
   ├─ package.json / package-lock.json
   └─ android/               Capacitor 安卓工程（不含密钥；keystore.properties.example 为签名模板）
```

## 重新构建

环境要求：

- Node.js 22（`npm install` 装 Capacitor 7 依赖）
- JDK 21、Android SDK（Platform 35、Build-Tools）
- Python 3，以及 `imageio-ffmpeg`、`soundfile`、`Pillow`、`fonttools`、`brotli`、`numpy`
- 如需重跑自检/截图：本机 Chrome（`check_app_web.js` / `shot_app.js` 使用无头浏览器）

步骤（以 Windows PowerShell 为例，其他平台把路径分隔符和 `gradlew.bat` 换成 `./gradlew`）：

```powershell
# 0) 字体子集：仓库已带预生成结果；只在改了语料或字体时需要重跑
python scripts\build_font_subset.py

# 1) 把 MP3 母带转成 Opus 32k（13,764 条，约 257 MB，多进程需要几分钟）
python scripts\build_mobile_audio.py --src ..\web\audio\clips --out build\mobile_audio --bitrate 32

# 2) 把 web/ + 壳 + 字体子集 + 音频清单同步进 app/www（会注入 CSP 与 App 标记）
python scripts\sync_web.py

# 3) 跑前端自检（可选，需本机 Chrome）
node scripts\check_app_web.js

# 4) 安装 Capacitor 依赖并同步安卓工程（首次必须用 sync，它会生成 capacitor-cordova-android-plugins/）
cd app
npm install
npx cap sync android

# 5) 打包
$env:JAVA_HOME   = "<你的 JDK 21 目录>"
$env:ANDROID_HOME = "<你的 Android SDK 目录>"
cd android
.\gradlew.bat assembleRelease
# 产物：app\build\outputs\apk\release\app-release.apk
# 如需安装到测试机：.\gradlew.bat assembleDebug（debug 包用调试签名，可直接安装）
```

说明：

- `gradle/wrapper/gradle-wrapper.properties` 指向官方 Gradle 8.11.1 发行包；首次构建会自动下载。本地离线构建可自行下载同一版本 zip 并改 `distributionUrl`。
- `gradle.properties` 已带 `android.overridePathCheck=true`，仓库路径含中文/非 ASCII 时也能构建。
- 前端自检不需要真机：`check_app_web.js` 会起本地服务，覆盖时钟推进、秒数一致、循环、暂停冻结、续播沿用、切句防叠音、快速连切、筛选、进度等 31 项断言；`shot_app.js` 输出 412×915 与 360×780 截图。
- `build/NotoSerifJP.ttf` 源字体从 <https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notoserifjp/NotoSerifJP%5Bwght%5D.ttf> 下载（OFL 1.1），随仓库附带一份减少重复下载。

## 签名与密钥（开源版不含任何密钥）

本仓库**没有**也不应该有任何人的密钥库。`app/android/keys/`、`keystore.properties`、`local.properties` 都在根 `.gitignore` 里。

- 想要正式签名的 release 包：复制 `app/android/keystore.properties.example` 为 `app/android/keystore.properties`，按文件里的 `keytool` 命令生成**你自己的**密钥库并填入口令。
- **没有 `keystore.properties` 时**，`app/build.gradle` 会让 release 构建产出未签名包 `app-release-unsigned.apk`。未签名 APK 不能直接安装，需要用自己的密钥再签一次（Android SDK `build-tools` 里的 `apksigner sign --ks ... --out ... app-release-unsigned.apk`）。只是本地测试的话可直接 `assembleDebug`。
- 若你基于本项目发布自己的版本，请使用自己的包名/签名并遵循各第三方许可（见仓库根 `THIRD-PARTY-NOTICES.md`）。

## 已验证 / 未验证

- 已验证：v1.0.0 在 Windows 上以 Node 22 + JDK 21 + Android SDK 35 构建通过；APK 通过包内审计（权限、签名 v2/v3、资源完整性、Opus 13,764 条）；`check_app_web.js` 31/31 通过；412×915 与 360×780 视口截图无溢出。
- 未在真机各品牌 ROM 上逐一验证通知栏后台保活；部分厂商省电策略可能需要在系统设置里为本应用关闭电池优化。

## 许可与署名

- 代码：MIT（仓库根 `LICENSE`）。
- 语音：VOICEVOX 8 位角色，**必须按各角色利用规约署名**：VOICEVOX:四国めたん／春日部つむぎ／九州そら／波音リツ／玄野武宏／青山龍星／白上虎太郎／剣崎雌雄。详见仓库根 `README.md` 与 `THIRD-PARTY-NOTICES.md`。
- 字体：Noto Serif JP 子集，SIL Open Font License 1.1（`assets/OFL-NotoSerifJP.txt`）。
- 语料：CC BY 4.0（仓库根 `LICENSE-CONTENT.md`）。
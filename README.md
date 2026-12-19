# 耳轮 EarJap-Mimiwa · 一句听十分钟（日语版）

> **一个句子听 10 分钟。** 1,798 句、约 300 小时，从零基础 N5 入门到旅日实战。
> 网页离线可用，安卓离线 App 侧载；不联网、不登录、无广告。

![耳轮 EarJap-Mimiwa](docs/social-preview.png)

耳轮是 [耳循 EarLoop](https://github.com/GAOJLdayu/EarLoop)（英语版）的日语姐妹项目。它沿用同一套「单句循环 + 螺旋变速 + 留白跟读」打法，并针对日语补上了三件英语不需要的东西：**拍（モーラ）与声调标注**、**说话人性别限制**（`俺` / `あたし` 这类的句子的音色不越界）、**语域三分**（常体 / 敬体 / 敬语）。

- 网页预览图：[`docs/preview.png`](docs/preview.png)
- 手机截图：[`docs/screenshot-phone.png`](docs/screenshot-phone.png)、[`docs/screenshot-phone-open.png`](docs/screenshot-phone-open.png)

---

## 30 秒上手（网页版）

Windows 双击 `start_win.bat`；macOS / Linux 运行 `./start_mac_linux.sh`。或者手动起本地服务：

```bash
cd web
python -m http.server 8765
# 打开 http://127.0.0.1:8765/
```

直接双击 `web/index.html`（`file://`）也能听，但浏览器可能禁用 IndexedDB，网页内录音就只在本次会话里有效——**建议走本地服务**。

进入后：

1. 点 ▶ 开始循环当前句（5 分钟 / 10 分钟 / 连续可选）。
2. `H` 在 **精学 → 盲听 → 半提示** 三档间循环，`L` 标记学会，`S` 收藏。
3. 左侧抽屉按 等级 / 领域 / 性别 / 语域 / 关系 / 语音现象 / 语法家族 / 状态 筛选；`?` 看完整快捷键。

> 说明：网页版挂的是 `web/audio/clips/` 里的 MP3 母带（约 1.13 GB），**首次 clone 后要等这些文件下载完**才全量可听；只想要轻量安装可以直接装安卓离线包（内置 Opus，约 257 MB）。

![网页版预览](docs/preview.png)

---

## 练什么、怎么练

### 单句循环 + 螺旋变速 + 留白

- **时长**：单句循环 5 分钟 / 10 分钟 / 连续。前 20% 慢速（×0.85）、中段原速（×1.0）、末 20% 偏快（×1.12）；句间留白按句子字符数自动计算，可整体缩放。
- **动态声条**：播放台下方 14 根声条随播放节奏跳动，暂停即静止，旁边显示「播放中 · 第 N 遍」。
- **自动轮换音色**：同一句每读完一遍自动换一位 VOICEVOX 角色（`any` 句 8 位轮换，性别受限句在 4 位同性别角色内轮换），避免把同一把嗓子的细节当成全部。
- **噪音与变调**：Web Audio 实时合成粉红噪声（咖啡馆 / 街道 / 电车 / 办公室 / 雨声，无外部音源）；变调与变速联动（磁带式：语速变快，音高一起变）。
- **网页录音**：点「● 录制」录自己的跟读，存 IndexedDB，优先级最高。

### 三档显示与快捷键

| 键 | 作用 | 键 | 作用 |
| :--- | :--- | :--- | :--- |
| `空格` | 播放 / 暂停 | `L`（或 `M`） | 标记已学会 / 取消 |
| `↑` / `K` | 上一句 | `S` | 收藏 / 取消 |
| `↓` / `J` | 下一句 | `F` | 注音三态循环（汉字+假名 / 仅汉字 / 仅假名） |
| `H` | 三档循环：精学 → 盲听 → 半提示 | `C` | 中文显隐 |
| `1` `2` `3` | 盲听 / 半提示 / 精学 | `T` | 词汇显隐 |
| `[` `]` | 语速 −5% / +5% | `R` | 录音 |
| `Esc` | 停止播放 | `?` | 快捷键面板 |

- **盲听**：只留「盲听模式」提示。
- **半提示**：日文、中文、词汇、元信息都隐藏，只留讲解备注。
- **精学**：全开，中文与词汇可各自关闭。

### 进度

进度 = 已学会句数 × 10 分钟，上限 300 小时；单句累计听满 **540 秒（9 分钟）自动记为已学会**。实听时长按墙钟另计。进度存在浏览器本地（键 `earjap.v1`），不上传任何服务器。

---

## 语料：1,798 句原创日语短句

| 项 | 数值 |
| :--- | :--- |
| 句数 | **1,798**（L1 298 句 / L2–L6 各 300 句） |
| 训练时长 | **299.7 小时**（1,798 × 10 分钟） |
| 注音（假名）覆盖 | 92.2% |
| 词汇卡 | 2,984 张 |
| 领域 | 16 类：职场 477、社交 248、日常 220、饮食 121、科技 110、文化 103、交通 96、健康 93、居住 86、购物 85、校园 59、行政 52、公共事务 24、金融 19、传媒 3、医疗 2 |
| 语域 | 常体 1,166 / 敬体 446 / 敬语 186 |
| 说话人限制 | 不限 1,643 / 限男性 84 / 限女性 71 |
| 语音现象标注 | 拍节奏 939、音调 274、缩约 274、母音无声化 215、相槌语调 84 |
| 语法家族 | 43 组（按关键词自动归组，仅作导航） |
| 音调核标注 | 90 句（5.0%）带 `[0]/[1]/[2]` |

### 分级与拍数区间

区间按实测 P5–P95 定，不是拍脑袋的估计值：

| 级 | 主题 | JLPT | 设计区间（拍） | 实测 P5–P95 | 均值 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| L1 | 零基础启蒙 | N5 入门 | 2–16 | 3–11 | 6.3 |
| L2 | 小学日常 | N5 | 10–40 | 11–39 | 23.4 |
| L3 | 初中进阶 | N4 | 20–55 | 22–54 | 36.0 |
| L4 | 高中论述 | N3 | 30–70 | 31–70 | 49.2 |
| L5 | 大学抽象 | N2 | 40–80 | 40–80 | 56.4 |
| L6 | 旅日实战 | N1 / 实战 | 50–95 | 54–91 | 72.6 |

### 语料从哪来

全部句子**为听说训练专门撰写**（不是教材、新闻或第三方语料库的原文摘录）：按 `corpus/japanese_10min_corpus_plan.md` 的分级定义与领域配额，由大模型分批起草日语短句、中文译文、假名注音与讲解备注，再经多轮全量人工审校与修订（误译、不自然表达、说话人性别限制、敬语层级、真重复句清理等）。语料源在 `corpus/`（15 份 markdown），编译成 `web/data/corpus.json` 供前端使用。

---

## 声音：VOICEVOX 8 位角色 × 13,764 条母带

母带优先，页面「音源」徽章实时显示当前用的是谁。网页版与 App 版**都不在线合成**，听的都是本地母带。

| key | 角色 | 定位 | 合成参数 |
| :--- | :--- | :--- | :--- |
| `f1` | 四国めたん（ノーマル） | 清爽女声 | 默认 |
| `f2` | 春日部つむぎ（ノーマル） | 活泼女声 | 默认 |
| `f3` | 九州そら（ノーマル） | 沉静女声 | `speedScale=1.45, intonationScale=1.12`（她默认语速比其他人慢约 1.5 倍，拉回同一拍速） |
| `f4` | 波音リツ（ノーマル） | 低音女声 | 默认 |
| `m1` | 玄野武宏（ノーマル） | 标准男声 | 默认 |
| `m2` | 青山龍星（ノーマル） | 播音男声 | 默认 |
| `m3` | 白上虎太郎（ふつう） | 少年感男声 | 默认 |
| `m4` | 剣崎雌雄（ノーマル） | 低沉男声 | 默认 |

- 文件命名：`web/audio/clips/<ID>.<key>.mp3`，**48 kHz 单声道 MP3 128 kbps（LAME q2）**，共 **13,764 条 / 约 1.13 GB**（`any` 句 8 位全生成，`male-only` / `female-only` 只生成 4 位同性别角色）。
- 引擎：本地开源 **VOICEVOX Engine 0.26.2**。语音都在本机合成，不调用任何在线 TTS。
- 音色选择规则：
  - 设置「自动」：同一句每循环一遍换下一位允许的角色（首遍按句子哈希分配，之后把其余允许角色轮完再来）；`any` 句 8 位、性别受限句 4 位。
  - 指定角色与句子性别标注冲突时，自动回退到该句同性别角色，徽章提示「按句子标注换人」。
  - 母带缺失时依次退到网页本机录音 → 浏览器自带日语语音（「兜底语音」，仅应急）。
- 早期本地过渡用过 3,596 条 Edge TTS 兜底母带，**不随本仓库分发**；前端里残留的 `.f.mp3` / `.m.mp3` 查找分支无害。

### 声音许可与署名（VOICEVOX，必须保留）

母带由 **VOICEVOX Engine 0.26.2** 本地合成（引擎本体是开源软件）；**8 位角色的音声模型归各自原作者所有，遵循各自的利用规约**。这 8 位都允许商用 / 非商用，条件是按「稍微找一下就能看到的地方」署名——本仓库放在这里、页面「?」帮助弹窗里、`web/audio/clips/README.md` 里。署名如下（按规约原文写法）：

- VOICEVOX:四国めたん
- VOICEVOX:春日部つむぎ
- VOICEVOX:九州そら
- VOICEVOX:波音リツ
- VOICEVOX:玄野武宏
- VOICEVOX:青山龍星
- VOICEVOX:白上虎太郎
- VOICEVOX:剣崎雌雄

规约原文：四国めたん・九州そら <https://zunko.jp/con_ongen_kiyaku.html> ｜ 春日部つむぎ <https://tsumugi-official.studio.site/rule> ｜ 波音リツ <http://canon-voice.com/kiyaku.html> ｜ 玄野武宏・青山龍星・白上虎太郎 <https://www.virvoxproject.com/voicevoxの利用規約> ｜ 剣崎雌雄 <https://frontier.creatia.cc/fanclubs/413/posts/4507>。

其中 **青山龍星**：个人使用署名即可；**企业参与的使用需事先向 ななはぴ 确认**。VOICEVOX 软件利用规约还要求：把生成的音频交给别人用时，要让对方也遵守上述署名与规约——本仓库随音频保留本节即为此；**fork / 二次分发请原样保留**。详见 [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md)。

---

## 目录地图

```
Mimiwa/
├─ README.md                    本文件
├─ LICENSE                      代码：MIT
├─ LICENSE-CONTENT.md           语料：CC BY 4.0（含来源说明与标签词表）
├─ THIRD-PARTY-NOTICES.md       第三方依赖、VOICEVOX 署名与规约、字体 OFL
├─ 改造手册.md                  换句子 / 换音色 / 改前端 / 重打 App 的实操手册
├─ logo.png                     512×512 图标
├─ start_win.bat                 双击起本地服务（Windows）
├─ start_mac_linux.sh            起本地服务（macOS / Linux）
├─ corpus/                      语料源（15 份 markdown：Batch01 计划 + batch02–15）
├─ pipeline/
│  ├─ 01_build_corpus.py        语料 md → web/data/corpus.{json,js} + QA 报告
│  └─ 04_voicevox_masters.py    VOICEVOX 8 音色母带 + web/data/voices.js
├─ web/
│  ├─ index.html、css/style.css、js/{store,recorder,audio,app}.js
│  ├─ data/{corpus.js, corpus.json, voices.js}
│  ├─ assets/{logo.png, favicon.ico, favicon-32.png, apple-touch-icon.png}
│  └─ audio/clips/              13,764 条 VOICEVOX 母带（约 1.13 GB）+ README.md
├─ docs/                        预览图、手机截图、sponsor.png
├─ dist/                        预编译 APK + sha256（本地副本，被 .gitignore 排除，正式分发走 Releases）
└─ MobileAPP/
   ├─ README.md                 App 构建、安装与验收
   ├─ appweb/{shell.js, mobile.css}
   ├─ scripts/{build_mobile_audio.py, build_font_subset.py, make_android_icons.py,
   │           sync_web.py, check_app_web.js, shot_app.js}
   ├─ assets/OFL-NotoSerifJP.txt
   ├─ build/{NotoSerifJP.ttf, font/EJSerifJP-sub.woff2}   （mobile_audio/ 本地生成，不进仓库）
   └─ app/{capacitor.config.json, package.json, package-lock.json, android/…}
```

---

## 自合成与改语料

需要 Python 3。改完 `corpus/*.md` 后重新编译：

```bash
python pipeline/01_build_corpus.py
# 读取 corpus/ 下的 md，输出 web/data/corpus.json、corpus.js 与 pipeline/reports/qa_report.md
```

重新合成某几句/某几级/某个角色的母带（需要本机装有 VOICEVOX Engine，并让它监听 `http://127.0.0.1:50021`）：

```bash
pip install lameenc
python pipeline/04_voicevox_masters.py --no-autostart           # 全量（已存在且 >1.5KB 的跳过，可断点续跑）
python pipeline/04_voicevox_masters.py --no-autostart --voices f1,m1
python pipeline/04_voicevox_masters.py --no-autostart --levels L1
python pipeline/04_voicevox_masters.py --roster-only            # 只重写 web/data/voices.js
```

- 脚本按每句的 `tts` 字段发音，`male-only` / `female-only` 会自动跳过异性角色；输出 48 kHz 单声道 MP3 128 kbps（LAME q2）。
- `--engine-exe <你的 run.exe>` 可改自动拉起的引擎路径；`--force` 强制重生成。
- 细节与参数（为什么 `f3` 九州そら 要覆盖语速、48 kHz 档位的来由）见 [`web/audio/clips/README.md`](web/audio/clips/README.md)。
- 想彻底换句子结构，参考 [`改造手册.md`](改造手册.md)。

### 关于音频体积（1.13 GB）

- 母带**直接随仓库分发，不启用 Git LFS**：clone 下来就是真实文件，无需另装 `git-lfs` 即可播放。
- 13,764 条 MP3 单文件都远小于 GitHub 100 MiB 上限；整个仓库约 1.15 GB，GitHub 会提示仓库偏大但仍可正常克隆。
- 如果你 fork 后觉得太大：可以只保留 `MobileAPP` 构建出的 Opus（约 257 MB）给 App、网页母带改放 GitHub Releases / 对象存储，或删掉部分角色后自行重新合成。**不要删掉 VOICEVOX 署名**。

---

## 安卓离线版（App v1.0.0）

面向侧载、给家人朋友直接装：**不联网、不登录、无广告、不申请网络权限与麦克风权限**，首次打开即是全部 1,798 句与离线音频。

### 安装

1. 从本仓库 **Releases** 下载 `EarJap-Mimiwa-1.0.0-offline.apk`（或把 `dist/` 里的本地副本传给自己手机）。要求 Android 8.0（API 26）及以上。
2. 点击安装，按系统提示允许「安装未知来源应用」。
3. 打开即用，飞行模式下也可完整使用。

### 校验信息

| 项 | 值 |
| :--- | :--- |
| 文件名 | `EarJap-Mimiwa-1.0.0-offline.apk` |
| 大小 | 280,036,302 字节（267.1 MB） |
| SHA-256 | `3927ffe989384a4db04447ad5f537c3be473c454d6cf1d80045528dcf5135157` |
| 包名 / 应用名 | `com.earjap.mimiwa` / 耳轮日语 |
| 版本 | versionName `1.0.0` / versionCode `1` |
| SDK | minSdk 26（Android 8.0）/ targetSdk 35 |
| 签名证书 | `CN=EarJap Mimiwa, OU=Family, O=EarJap Mimiwa, L=Hangzhou, ST=Zhejiang, C=CN`（v2 + v3 签名） |
| 证书 SHA-256 | `956ecebb967d82912b16fa0249f7e52db5a3bffc7824f6c7ec9e83bb130aa6f1` |
| 申请权限 | `FOREGROUND_SERVICE`、`FOREGROUND_SERVICE_MEDIA_PLAYBACK`、`WAKE_LOCK`、`POST_NOTIFICATIONS`（以及 AndroidX 自动生成的 `com.earjap.mimiwa.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`） |

自校验（Linux/macOS/WSL）：

```bash
sha256sum EarJap-Mimiwa-1.0.0-offline.apk
# 应输出 3927ffe989384a4db04447ad5f537c3be473c454d6cf1d80045528dcf5135157
```

**没有申请 `INTERNET`、`ACCESS_NETWORK_STATE`、`RECORD_AUDIO` 等权限**；应用禁止明文流量，WebView CSP 只允许应用本域。

### App 里有什么不一样

- 手机单栏：卡片 + 固定墨色播放台 + 底部松绿选句抽屉；L1–L6 六色、模块配色区分。
- 音频内置为 24 kHz 单声道 **Opus 32 kbps**（13,764 条约 257 MB），Web Audio 整段预排程（一次排 5 或 10 分钟，最多 600 段），切句不叠音、无需等暂停也可以直接切下一句。
- 播放中直接点 `›` 切下一句：旧句已排程的音频立刻全部停止；暂停中切句保持暂停。
- 不提供录音（不申请麦克风）；不显示键盘快捷键面板。
- 内置 Noto Serif JP 子集字体；导出/导入进度走系统分享，不需要存储权限。
- 通知栏 / 锁屏媒体控制：播放、暂停、上一句、下一句。
- 更多用法与构建说明见 [`MobileAPP/README.md`](MobileAPP/README.md)。

<p>
<img src="docs/screenshot-phone.png" width="300" alt="App 精学模式">
<img src="docs/screenshot-phone-open.png" width="260" alt="App 参数面板">
</p>

### 从源码重新构建 App

需要 Node.js 22、JDK 21、Android SDK（platform 35）与 Python 3（`imageio-ffmpeg`、`soundfile`、`Pillow`、`fonttools`、`brotli`、`numpy`）。概要步骤（Windows 示例，完整说明与验收命令见 `MobileAPP/README.md`）：

```powershell
cd MobileAPP
python scripts\build_mobile_audio.py --src ..\web\audio\clips --out build\mobile_audio --bitrate 32
python scripts\sync_web.py
node scripts\check_app_web.js
cd app
npm install
npx cap sync android
cd android
.\gradlew.bat assembleRelease
```

- 本仓库已带字体源 `MobileAPP/build/NotoSerifJP.ttf` 与子集 woff2，克隆后可直接构建；`mobile_audio/` 需用上面的转码脚本生成（被 `.gitignore` 排除）。
- `android/` 里**不含任何密钥**：`keys/`、`keystore.properties`、`local.properties` 均未入库，且已被 `.gitignore` 忽略。
- 想自己签 release 包：复制 `MobileAPP/app/android/keystore.properties.example` 为 `keystore.properties`，按注释生成自己的密钥；没有该文件时 `assembleRelease` 产出的是 `app-release-unsigned.apk`，需自行用 `apksigner` 签名后才能安装（只装测试机可直接 `assembleDebug`）。
- 升级已安装的 App 必须用同一把密钥签名，否则系统会视为不同应用、无法覆盖安装。

---

## 许可与致谢

| 内容 | 许可 | 说明 |
| :--- | :--- | :--- |
| 代码（网页、脚本、安卓壳） | **MIT** | 见 [`LICENSE`](LICENSE) |
| 语料文本、中文译文、注音、词汇与标签（`web/data/corpus.*`、`corpus/*.md`） | **CC BY 4.0** | 见 [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md) |
| `web/audio/clips/` 语音母带 | **各 VOICEVOX 角色利用规约** | 不属 MIT / CC BY，必须署名，见上文与 [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) |
| 字体 `Noto Serif JP` | **SIL OFL 1.1** | 见 [`MobileAPP/assets/OFL-NotoSerifJP.txt`](MobileAPP/assets/OFL-NotoSerifJP.txt) |
| 第三方运行时/工具 | 各自条款 | Capacitor（MIT）、AndroidX 等，见 `THIRD-PARTY-NOTICES.md` |

### 制作与署名

如你所料，这个项目当然离不开大模型和 Agent 们的支持，感谢技术！也感谢每一位在语料审校阶段提出过质疑的朋友——哪怕有些质疑后来被证明是误判，也促使我们逐条回去查证 NHK 音调辞典、OJAD 与日本现行实务用法，让句子更站得住脚。

| 环节 | 参与方 |
| :--- | :--- |
| 日语句子的主笔者 | Gemini 4 Neon |
| 代码、搭建、执行 | 豆包工作 + DeepSeek V4.1 Flash |
| 审核者 | 豆包工作 + DeepSeek V4.1 Flash + doubao2.2preview |
| LOGO | Gemini 4 Neon |

1,798 句语料由上述流程逐句撰写、编译、合成、复核：日文原句、中文译文与讲解备注经多轮全量审校（误译、自然度、敬语层级、说话人限制、重复句清理等），注音、词汇卡、拍数与语法家族标签由编译脚本生成后再人工复核；其中 155 句按语气标注了说话人性别限制，90 句带音调核标注，2,984 张词汇卡。发现错句、别扭译法或标签不准，欢迎提 issue。

---

## FAQ / 已知缺口

**Q：为什么有的句子在「自动」模式下总是男声（或总是女声）？**
A：语料里 155 句标了说话人性别限制（如 `俺`、`あたし` 或固定性别语气），这些句子只在 4 位同性别角色里轮换；筛选面板可以按「说话人限制」查看。

**Q：为什么我选了某位角色，徽章却提示「按句子标注换人」？**
A：所选角色与该句性别标注冲突，系统按标注回退到同性别的分配角色，不会让男声读 `あたし` 这类句子。

**Q：网页版的听力和进度存哪？**
A：全部在本地：进度与收藏在浏览器 storage（键 `earjap.v1`），网页录音在 IndexedDB。没有后端、不上传。

**Q：App 会偷偷联网、弹广告吗？**
A：App 的 `AndroidManifest.xml` 里没有 `INTERNET` 权限，禁用明文流量，CSP 只允许本域资源；没有任何广告 SDK 或统计 SDK。源码与 APK 都可自行核验。

**Q：为什么仓库里有 1.13 GB 音频？能不能不下？**
A：可以 `git clone --filter=blob:none --sparse` 稀疏检出只取部分角色，或使用 `MobileAPP` 构建的 Opus；母带是仓库主体，删减方法见上文「关于音频体积」。

**Q：还有哪些已知缺口？**
A：① 音调核标注只有 90 句（5.0%），声调训练闭环还不完整；② 音高曲线尚未绘制，目前只在备注中显示 `[n]`；③ 语法家族按关键词自动归组，仅作导航；④ 早期审校发现过 12 句「语音现象」列填了非标准值，页面归入「其他标注」，仍待人工细分；⑤ 旧 Edge 母带不随开源仓库分发（本地版历史残留）。

---

## 支持这个项目

如果「耳轮」对你的日语听说训练有一点帮助，欢迎扫码打赏，支持后续的语料补充、音色维护与更新。谢谢！

![支持耳轮](docs/sponsor.png)
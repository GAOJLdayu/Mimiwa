# audio/clips —— 母带目录

页面播放的第一优先级就是这个目录里的音频。文件名 = 句 ID + 音色后缀：

    JP-L1-0001.f1.mp3    # VOICEVOX 四国めたん（清爽女声）
    JP-L1-0001.f2.mp3    # VOICEVOX 春日部つむぎ（活泼女声）
    JP-L1-0001.f3.mp3    # VOICEVOX 九州そら（沉静女声）
    JP-L1-0001.f4.mp3    # VOICEVOX 波音リツ（低音女声）
    JP-L1-0001.m1.mp3    # VOICEVOX 玄野武宏（标准男声）
    JP-L1-0001.m2.mp3    # VOICEVOX 青山龍星（播音男声）
    JP-L1-0001.m3.mp3    # VOICEVOX 白上虎太郎（少年感男声）
    JP-L1-0001.m4.mp3    # VOICEVOX 剣崎雌雄（低沉男声）

8 位角色全部由 **VOICEVOX Engine 0.26.2** 本地合成。**各角色音声模型归原作者，遵循各自利用规约**——允许非商用/商用，但必须署名，见仓库根目录 `THIRD-PARTY-NOTICES.md` 与 `README.md`「声音许可与署名」一节：`VOICEVOX:四国めたん` / `春日部つむぎ` / `九州そら` / `波音リツ` / `玄野武宏` / `青山龍星` / `白上虎太郎` / `剣崎雌雄`。把音频交给别人用时，对方也要遵守这些规约。

本开源仓库只收录 VOICEVOX 的 13,764 条母带（1,798 句 × 各自允许的 8 位角色）；早期本地过渡用的 Edge TTS 母带没有纳入。

合成参数：默认 `speedScale=1.0`。仅 `f3` 九州そら 覆盖为 `speedScale=1.45, intonationScale=1.12`——她引擎默认语速约 0.20–0.21 秒/拍，比其他人（0.12–0.14）慢 1.5 倍，循环里听起来像被拖住；调速后回到 0.136 秒/拍，与其他人一致。改参数后需 `--voices f3 --force` 重生成该角色。

## 生成

先装好 VOICEVOX Engine 并让它跑在 `http://127.0.0.1:50021`（脚本在默认地址连不上时会尝试用 `--engine-exe` 指定的可执行文件拉起引擎；推荐直接手动启动引擎，然后加 `--no-autostart`）：

    python pipeline/04_voicevox_masters.py --no-autostart          # 全量 8 音色（13,764 条；已存在的跳过，可断点续跑）
    python pipeline/04_voicevox_masters.py --voices f1,m1          # 只补某几个音色
    python pipeline/04_voicevox_masters.py --levels L1             # 只补某几级
    python pipeline/04_voicevox_masters.py --limit 20              # 冒烟测试
    python pipeline/04_voicevox_masters.py --roster-only           # 只重写 web/data/voices.js

> `pipeline/04_voicevox_masters.py` 顶部的 `DEFAULT_ENGINE_EXE` 默认是个占位路径，只在脚本尝试自动拉起引擎时用到；请用 `--engine-exe <你的 run.exe>`、环境变量 `VOICEVOX_ENGINE_EXE`，或直接手动启动引擎后加 `--no-autostart`。

脚本读 `web/data/corpus.json`，按每句的 `tts` 字段发音（纯数字/拉丁词先换成假名读法）；句子 `male-only` 只生成男声、`female-only` 只生成女声、`any` 生成全部 8 位。**48 kHz 单声道 MP3 128 kbps（LAME q2，全量 13,764 条约 1.13 GB）**——引擎直接输出 48 kHz；最早试过 24 kHz / 56 kbps，高频段量化噪声大（4–8 kHz SNR 约 10 dB），四国めたん、白上虎太郎这类偏亮声线会有金属味杂音，已全量重编码替换。脚本依赖 `lameenc`（`pip install lameenc`），同时写出 `web/data/voices.js`（前端音色下拉的名册来源）。

## 播放时的选择规则

- 句子标 `male-only` → 只用男声角色；`female-only` → 只用女声角色；`any` → 8 位都能读。
- 设置「自动」（对标 EarLoop「自动·螺旋」）：同一句每循环一遍换一位允许的角色——首遍是该句哈希分配到的角色，之后把其余允许角色轮完再从头来（`any` 句 8 位、性别受限句 4 位）。
- 设置指定角色：首选该角色；若句子性别受限而选了异性角色，自动换回该句分配的男/女声角色，徽章提示「按句子标注换人」。
- 选择顺序：首选 → 同名册其余允许角色（哈希顺序）→ 另一性别角色 → 历史遗留的 `<ID>.f.mp3` / `<ID>.m.mp3`（本仓库没有这些文件）→ 无后缀 `<ID>.mp3`。
- 母带缺失才退到「本机录音」（网页内录的版本，优先级最高）→ 浏览器自带日语语音（「兜底语音」）。

换人/加人：改 `pipeline/04_voicevox_masters.py` 顶部的 `VOICES`（key、speaker id、gender、合成参数）→ 运行脚本生成新文件并重写 `web/data/voices.js`；App 端还需要重跑 `MobileAPP/scripts/build_mobile_audio.py` 与 `sync_web.py` 后重新打包。注意新角色的利用规约是否允许二次分发与商用，并在 `THIRD-PARTY-NOTICES.md` / `README.md` 补上署名。
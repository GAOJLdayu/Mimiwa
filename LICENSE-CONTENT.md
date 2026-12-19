# 语料许可（CC BY 4.0）

`web/data/corpus.json`、`web/data/corpus.js` 与 `corpus/` 目录中的 1,798 句日语训练语料，
以及其中文译文、注音（假名）、词汇解析、语法家族、音调/语音现象备注、场景标签数据，
采用 **Creative Commons Attribution 4.0 International（CC BY 4.0）** 授权。

你可以自由地复制、分发、改编、甚至商用，唯一义务是**署名**。建议署名格式：

> 语料来自「耳轮 EarJap-Mimiwa · 一句听十分钟」（https://github.com/GAOJLdayu/Mimiwa），
> 按 CC BY 4.0 授权使用。

许可全文：https://creativecommons.org/licenses/by/4.0/legalcode

---

## 关于语料的来源说明（重要）

这 1,798 句是**为日语听说训练专门撰写的原创短句**（L1 零基础启蒙 298 句、L2–L6 各 300 句），
不是任何教材、新闻或第三方语料库的原文摘录。编写流程：

1. 按 `corpus/japanese_10min_corpus_plan.md` 的分级定义与领域配额，由大模型分批起草日语短句、中文译文、假名注音与讲解备注；
2. 经多轮全量人工审校与修订（误译、不自然表达、说话人限制、敬语层级、重复句清理等）；
3. 由 `pipeline/01_build_corpus.py` 编译成前端使用的 `corpus.json` / `corpus.js`，并自动打上拍数、注音覆盖、领域、语法家族等标签。

语料内每条记录的 `src` 字段只是**来源批次文件名**（对应 `corpus/` 里的某一份 markdown），
方便回溯修改，不代表外部来源。

**发布者须知**：如果你所在司法辖区对 AI 辅助创作 / 汇编作品的独创性判定较严，或你计划商用分发，
建议再自行做一次原创性与表达复核；本仓库不对与任何第三方材料的相似性承担责任。
如果你不希望承担这个不确定性，最稳妥的做法是把语料换成完全原创的新句子，
按 `corpus.json` 现有字段结构重写一份即可，前端与合成脚本都不需要改。

## 标签词表

| 维度 | 取值 |
| :--- | :--- |
| 难度层级 `lv` | `L1` 零基础启蒙（N5 入门，设计 2–16 拍）/ `L2` 小学日常（N5，10–40 拍）/ `L3` 初中进阶（N4，20–55 拍）/ `L4` 高中论述（N3，30–70 拍）/ `L5` 大学抽象（N2，40–80 拍）/ `L6` 旅日实战（N1 / 实战，50–95 拍） |
| 领域 `domain` | work 职场, social 社交, daily 日常, food 饮食, tech 科技, culture 文化, transit 交通, health 健康, housing 居住, shopping 购物, campus 校园, admin 行政, civic 公共事务, finance 金融, media 传媒, medical 医疗 |
| 说话人限制 `gender` | any 不限（1,643 句）, male-only 限男性（84 句）, female-only 限女性（71 句） |
| 语域 `register` | casual 常体（1,166 句）, polite 敬体（446 句）, keigo 敬语（186 句） |
| 关系 `rel` | friends-family 朋友家人, stranger-service 陌生人/服务业, junior-to-senior 对上级, senior-to-junior 对下级, self-monologue 自言自语 |
| 语音现象 `speech` | pitch-accent 音调, vowel-devoicing 母音无声化, contraction 缩约, mora-timing 拍节奏, aizuchi-intonation 相槌语调, other 其他标注 |
| 语法家族 `gfamily` | 43 组（按关键词自动归组，仅作筛选导航，见 `pipeline/01_build_corpus.py` 的 `FAMILY_RE`） |

## 字段速查（`corpus.json` 的 `sentences[]`）

| 字段 | 含义 |
| :--- | :--- |
| `id` | 句子编号 `JP-L{级}-{四位序号}` |
| `jp` / `text` / `tts` | 展示用日文原句 / 纯文本 / 送入 TTS 的文本（含读音消歧） |
| `kana` | 假名读音 |
| `zh` | 中文译文 |
| `tokens` | 注音切分 `[{t: 词, r: 假名}]`，前端据此渲染 ruby |
| `terms` | 词汇卡 `[{w: 词, r: 读音, zh: 释义}]` |
| `note` | 讲解备注（语音现象、音调核 `[0]/[1]/[2]`、语法提示等） |
| `mora` / `chars` | 拍数 / 字符数（决定句间留白与分级校验） |
| `hasPitch` | 是否含音调标注 |
| `speechStd` | 规范化后的语音现象分类 |
| `src` | 来源批次文件 |

---

## 附：MIT 之外的授权范围

根目录 `LICENSE` 是标准 MIT 全文，**只覆盖本仓库的代码**（`web/js`、`web/css`、`web/index.html`、`pipeline/`、`MobileAPP/` 脚本与安卓壳等）。
仓库里另有几类内容按各自条款授权，不属于 MIT 范围：

1. **语料文本与标注**：`web/data/corpus.json`、`web/data/corpus.js`、`corpus/*.md`
   —— 按 CC BY 4.0 授权，详见本文件开头。
2. **语音母带音频**：`web/audio/clips/` 下的 13,764 条 MP3
   —— 由 VOICEVOX Engine 使用 8 位 VOICEVOX 角色音声合成，**不适用 MIT 或 CC BY 4.0**，
   使用与再分发须遵守各角色利用规约并保留署名，详见 `THIRD-PARTY-NOTICES.md` 与根目录 `README.md` 的「声音许可与署名」。
3. **字体**：`MobileAPP/build/NotoSerifJP.ttf` 与派生子集 `MobileAPP/build/font/EJSerifJP-sub.woff2`
   —— Noto Serif JP，SIL Open Font License 1.1，全文见 `MobileAPP/assets/OFL-NotoSerifJP.txt`。
4. **第三方依赖与引擎** —— 见 `THIRD-PARTY-NOTICES.md`。
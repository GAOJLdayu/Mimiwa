# 日语「一个句子听10分钟」听说内化项目：300小时全量语料规划与第1批（120句）

## 1. 项目定位与核心设计

本项目将「单句10分钟沉浸循环（高密度输入 → 语音习惯内化 → 脱口而出）」的方法论完整迁移至**现当代标准东京日语（標準語 / 共通語）**听说训练。

- **总训练体量**：**300 小时 = 1,800 句**（每句按 10 分钟完整变体循环计；同时导出 **5 分钟精简版** 与 **10 分钟标准版** MP3 包，支持碎片通勤与深度跟读）。
- **口音基准**：**100% 标准东京官话（標準語）**，严格遵循东京式高低音调（平板型 0、头高型 1、中高型 2~n、尾高型），不混入关西腔、博多腔等方言。
- **零起点 6 阶梯度**：每级 **300 句 / 50 小时**，模拟母语者从婴儿/幼儿高频短句到成年人独立在日本生活工作的自然习得路径。
- **日语专属硬约束**：在英语版多维标签基础上，强制新增 **`speaker_gender`（说话人性别限制）**、**`register`（礼貌/敬语等级）** 与 **`relationship`（说话人与听话人关系）**，并在语音合成脚本中硬编码拦截违规配音。
- **内容纯度与开源**：面向非商业开源与个人离线学习，离线本地 HTML 核心应用即可直接运行，零联网、零登录、零广告。

---

## 2. 六阶段难度梯度体系（L1–L6，共 1,798 句 / 约 300 小时）

| 等级 | 定位对标 | 句数 / 时长 | 句长（摩拉/词数） | 语速区间 | 核心听说目标与语法边界 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **L1** | 零基础母语启蒙 · N5 入门（0起点高频短句） | 298句 / 49.7h | 2–16 摩拉 / 1–3 词 | 0.80x–0.95x | 不背语法书直接听懂日常最高频寒暄、回应、点单、求助与简单偏好；建立清浊音、促音（っ）、长音（ー）和东京音调直觉。 |
| **L2** | 小学生水平 · N5（日常生活完整短句） | 300句 / 50h | 10–40 摩拉 / 3–6 词 | 0.90x–1.05x | 掌握基本助词（は/が/を/に/で/へ）、ます形/ない形/て形/た形、日常作息、交通购物与校园/家庭对话。 |
| **L3** | 初中水平 · N4（对标英语 L1，生存与社交） | 300句 / 50h | 20–55 摩拉 / 5–9 词 | 0.95x–1.10x | 熟练切换礼貌体（です・ます）与简体（だ・る），听懂高频口语缩约（〜てる、〜ちゃう、〜なきゃ）、可能态、授受动词与自然相槌（あいづち）。 |
| **L4** | 高中水平 · N3（对标英语 L2，情绪与观点） | 300句 / 50h | 30–70 摩拉 / 8–13 词 | 1.00x–1.15x | 掌握被动/使役/使役被动、条件句（たら/ば/なら/と）、传闻与推测（らしい/みたい/っぽい/わけだ），能自然聊职场吐槽、网购、租房与人际边界。 |
| **L5** | 大学水平 · N2（对标英语 L3，深度讨论与敬语） | 300句 / 50h | 40–80 摩拉 / 11–17 词 | 1.05x–1.20x | 系统驾驭尊敬语/谦让语/丁重语、长定语修饰、书面口语混用、新闻科技与社会议题讨论，适应真实东京快语速与元音无声化。 |
| **L6** | 旅日/母语实战 · N1（对标英语 L4，日本生活全场景） | 300句 / 50h | 50–95 摩拉 / 13–22 词 | 1.05x–1.25x | 攻克日本职场委婉拒绝（クッション言葉）、区役所/医院/不动产/银行实务、高语境潜台词（空気を読む）、嘈杂环境（电车/居酒屋/街头）听辨。 |

---

## 3. 日语专属多维标签体系（全量机器可解析规范）

每条语料均绑定以下 8 组结构化标签，既用于前端 HTML 应用的多维筛选，也直接驱动后端 GPU TTS 路由。

### 3.1 说话人性别硬约束（`speaker_gender`）——TTS 强制拦截字段

| 标签值 | 适用条件 | TTS 合成硬规则（违反即构建失败） |
| :--- | :--- | :--- |
| `any` | 绝大多数男女通用表达（占比约 80%–85%） | 均衡混用男声与女声池，锻炼跨声线适应力。 |
| `male-only` | 含明确男性自称/呼称（`俺 / 僕 / お前`）、男性专属生理/生活语境（如刮胡子）或当代东京仅男性高频使用的粗放终助词组合（如 `〜だぜ` 不收录，仅收录真实当代男性口语 `俺さ… / 〜じゃね？ / マジかよ` 强男性语境） | **严禁使用任何女性声线**，仅从 `MALE_SPEAKERS` 池抽取。 |
| `female-only` | 含明确女性自称（`あたし`）、女性专属生理/美妆生活语境（如痛经、补妆、美甲等）或当代东京明显偏向女性的语气/用词组合 | **严禁使用任何男性声线**，仅从 `FEMALE_SPEAKERS` 池抽取。 |

> **防刻板印象原则**：不收录动漫/昭和年代的夸张角色语（如 `〜わよ`、`〜かしら`、`〜だぜ`、`〜ぞ`）。只标注**2020 年代真实东京街头/职场/朋友间**确实存在性别边界的表达。

### 3.2 敬语等级（`register`）与人际关系（`relationship`）

- **`register`（语域/礼貌度）**：
  - `casual`（タメ口 / 简体）：朋友、家人、恋人、平辈熟人。
  - `polite`（丁寧語 / です・ます）：陌生人、店员、初识同事、普通服务场景。
  - `keigo`（尊敬語・謙譲語・ビジネス敬語）：上下级、客户、商务邮件口述、正式场合。
- **`relationship`（说话人与听话人关系）**：
  - `friends-family`（亲友/家人/恋人）
  - `stranger-service`（陌生人/店员/窗口办事）
  - `junior-to-senior`（晚辈对长辈 / 下属对上司 / 乙方对甲方）
  - `senior-to-junior`（长辈对晚辈 / 上司对下属 / 老师对学生）
  - `self-monologue`（自言自语 / 内心感叹，极高频用于母语思维内化）

### 3.3 领域、场景、语音现象、语法与来源标签

- **`domain`（12 大领域）**：`daily`（日常起居）、`food`（餐饮便利店）、`transit`（电车出行）、`shopping`（购物网购）、`social`（社交情绪）、`campus`（校园学习）、`work`（日本职场）、`tech`（数码互联网）、`health`（医疗健康）、`housing`（租房生活）、`admin`（区役所/银行/签证）、`culture`（娱乐/时事/思考）。
- **`speech`（日语核心语音现象）**：
  - `pitch-accent`（东京音调辨义：如 雨[1] vs 飴[0]、箸[1] vs 橋[2] vs 端[0]）
  - `vowel-devoicing`（元音无声化：如 `です` 的 u、`した` 的 i、`きく` 的 i 在清辅音间弱化）
  - `contraction`（高频口语缩约：`〜ている→〜てる`、`〜てしまう→〜ちゃう`、`〜なければ→〜なきゃ`、`〜ておく→〜とく`、`〜ではない→〜じゃない`、`〜の→〜ん`）
  - `mora-timing`（拍节/促音/长音/拨音：`きて` vs `きって`、`おばさん` vs `おばあさん`）
  - `aizuchi-intonation`（相槌、句尾升调、缓冲停顿与潜台词重音）
- **`grammar`（系统语法点）**：从 Batch 1 起显式标注（如 `copula-desu`, `particle-wa-ga`, `te-form`, `potential`, `passive`, `causative`, `keigo-kenjougo`, `conditional-tara`, `giving-receiving` 等），避免后期漏项。
- **`source`（语料血统）**：`minna-modern`（《大家的日语》结构现代化改写）、`biaori-modern`（《标准日本语》语法点当代化改写）、`native-real`（当代东京真实生活与职场原生表达）。

---

## 4. 现当代前沿日语红线（反过时教材原则）

1. **禁止滥用 `あなた`**：日语真实对话中称呼对方几乎不用 `あなた`（易显生硬或夫妻称呼），改用姓氏+さん、名字、职称或直接省略主语。
2. **禁止朋友间用 `さようなら`**：改用当代真实道别 `じゃあね`、`またね`、`バイバイ`、`お先に失礼します`、`お疲れ様でした`。
3. **禁止过时名词与旧时代生活场景**：淘汰「カセットテープ」「公衆電話」「ビデオ屋」「デパートで切符を買う」等，全面切换为 2020 年代东京日常：**PayPay / Suica / LINE / リモートワーク（リモワ） / コンビニ / メルカリ / Uber Eats / サブスク / マイナンバーカード / 区役所**。
4. **自然融入口语搭配与高频词块**：不教孤立单词，全部以东京人整块说出的固定搭配呈现（如 `気を使う`、`間に合う`、`割り勘にする`、`バタバタする`、`助かります`、`なるほどね`、`微妙だな`、`ワンチャン`）。

---

## 5. 全量 1,800 句（300小时）分批生产路线图

采用 **15 批 × 120 句 = 1,800 句**（每批均匀覆盖 L1–L6 各 20 句）的节奏推进，确保每批都能直接导入本地 HTML 应用与 TTS 流水线滚动测试：

| 批次 | 句数 | 累计句数 / 时长 | 主题与语法推进重点 |
| :--- | :--- | :--- | :--- |
| **Batch 01（本文）** | 120 | 120 / 20h | 全等级核心骨架 + 性别/敬语/关系标签样板 + 高频基础语法启动 |
| **Batch 02–05** | 480 | 600 / 100h | 日常起居、便利店餐饮、电车出行、购物支付、校园与基础社交全覆盖 |
| **Batch 06–09** | 480 | 1,080 / 180h | 日本职场沟通、远程办公、情绪表达、租房医疗、复合动词与口语缩约专项 |
| **Batch 10–13** | 480 | 1,560 / 260h | 区役所/银行/税务实务、高语境婉拒、敬语实战、新闻科技与观点辩论 |
| **Batch 14–15** | 240 | 1,800 / 300h | 全量语法查漏补缺 + 易混东京音调/长促音辨义专项 + 终审去重 |

---

## 6. Batch 01 首发核心语料（120 句：L1–L6 各 20 句）

> 说明：日文原句中括号标注关键汉字的平假名读音；音调数字 `[0/1/2...]` 标示东京标准音调核位置（`0` 为平板型，数字表示第 N 拍后音高下降）。

### L1｜零基础母语启蒙（0起点高频短句，20句）

| ID | 日文原句（含假名读音） | 中文意译 | 说话人与关系/性别限制（Gender / Register / Relationship） | 标签（Domain / Scenario / Speech / Grammar） | 核心搭配、音调与语法提示 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| JP-L1-0001 | おはようございます。 | 早上好。 | `any` / `polite` / `stranger-service` | `daily` / `greeting` / `vowel-devoicing` / `fixed-greeting` | `ございます` 句尾 `す` 元音无声化，听感接近 gozaimas。 |
| JP-L1-0002 | おはよう！ | 早啊！ | `any` / `casual` / `friends-family` | `daily` / `greeting` / `mora-timing` / `fixed-greeting` | 尾音 `う` 拉长为长音 `ohayō`，不要读成两个孤立短音。 |
| JP-L1-0003 | ありがとうございます。 | 非常感谢。 | `any` / `polite` / `stranger-service` | `daily` / `gratitude` / `vowel-devoicing` / `fixed-greeting` | `ありが[と]う` 音调核在 `と` 后下降；日常高频万能礼貌致谢。 |
| JP-L1-0004 | ありがとう！ | 谢谢！ | `any` / `casual` / `friends-family` | `daily` / `gratitude` / `pitch-accent` / `fixed-greeting` | 东京标准音调 `あ[り]がとう` [2]，注意不要读成平板。 |
| JP-L1-0005 | すみません。 | 不好意思 / 劳驾 / 抱歉。 | `any` / `polite` / `stranger-service` | `daily` / `apology` / `contraction` / `fixed-greeting` | 真实东京口语中常弱化为 `すいません`，两种读法均需听熟。 |
| JP-L1-0006 | ごめんね。 | 抱歉啦。 | `any` / `casual` / `friends-family` | `social` / `apology` / `aizuchi-intonation` / `particle-ne` | 熟人/亲友间轻微道歉；终助词 `ね` 柔和语气。 |
| JP-L1-0007 | お願（ねが）いします。 | 拜托您了 / 麻烦来这个。 | `any` / `polite` / `stranger-service` | `food` / `ordering` / `vowel-devoicing` / `fixed-request` | 点餐、递卡、求助万能句；`ます` 尾音无声化。 |
| JP-L1-0008 | 大丈夫（だいじょうぶ）です。 | 没关系 / 不用了 / 没事。 | `any` / `polite` / `stranger-service` | `shopping` / `declining` / `vowel-devoicing` / `copula-desu` | 便利店拒绝塑料袋或小票时最高频委婉拒绝：`大丈夫[3]です`。 |
| JP-L1-0009 | ちょっと待（ま）って。 | 等一下。 | `any` / `casual` / `friends-family` | `daily` / `waiting` / `mora-timing` / `te-form-request` | `ちょっと` 与 `待って` 均含促音 `っ`，必须停顿完整一拍。 |
| JP-L1-0010 | これ、ください。 | 请给我这个。 | `any` / `polite` / `stranger-service` | `shopping` / `ordering` / `pitch-accent` / `demonstrative-kore` | `これ[0]` 指近处物品，配合手势在餐厅/商店零障碍使用。 |
| JP-L1-0011 | わかります。 | 我明白 / 听得懂。 | `any` / `polite` / `stranger-service` | `campus` / `comprehension` / `vowel-devoicing` / `verb-masu` | `わか[り]ます`；对应否定 `わかりません`。 |
| JP-L1-0012 | わかんない。 | 不知道 / 搞不懂。 | `any` / `casual` / `friends-family` | `daily` / `comprehension` / `contraction` / `verb-nai-contraction` | `わからない` 在东京日常口语中极高频缩约为 `わかんない`。 |
| JP-L1-0013 | おいしい！ | 真好吃！ | `any` / `casual` / `friends-family` | `food` / `reaction` / `mora-timing` / `i-adjective` | 连续两个 `い` 形成长音 `oishī`，`おい[し]い[3]`。 |
| JP-L1-0014 | いいね！ | 真不错！ | `any` / `casual` / `friends-family` | `social` / `reaction` / `aizuchi-intonation` / `particle-ne` | 表达赞同与夸赞的母语级短反应，句尾轻微上扬或平缓。 |
| JP-L1-0015 | 本当（ほんとう）？ | 真的吗？ | `any` / `casual` / `friends-family` | `social` / `reaction` / `contraction` / `question-intonation` | 东京口语常读成 `ほんと？`（去掉长音 `う`），句尾升调表疑问。 |
| JP-L1-0016 | そうですか。 | 这样啊。 | `any` / `polite` / `stranger-service` | `social` / `aizuchi` / `aizuchi-intonation` / `particle-ka` | 句尾**降调**表示恍然/了解；若升调则带质疑意味，注意区分。 |
| JP-L1-0017 | ただいま。 | 我回来了。 | `any` / `casual` / `friends-family` | `daily` / `home` / `pitch-accent` / `fixed-greeting` | 回家进门固定表达，`ただ[い]ま[2]`；家人回应 `おかえり`。 |
| JP-L1-0018 | いってきます。 | 我出门了。 | `any` / `casual` / `friends-family` | `daily` / `home` / `mora-timing` / `fixed-greeting` | 含促音 `っ`（いって），出门固定语；回应为 `いってらっしゃい`。 |
| JP-L1-0019 | お疲（つか）れ様（さま）です。 | 辛苦了。 | `any` / `polite` / `junior-to-senior` | `work` / `greeting` / `vowel-devoicing` / `fixed-greeting` | 日本职场从早到晚最高频问候，下班道别也常用此句。 |
| JP-L1-0020 | またね！ | 回头见！ | `any` / `casual` / `friends-family` | `social` / `farewell` / `aizuchi-intonation` / `particle-ne` | 替代过时的 `さようなら`，当代朋友间最自然的道别。 |

---

### L2｜小学生水平（日常生活完整短句，20句）

| ID | 日文原句（含假名读音） | 中文意译 | 说话人与关系/性别限制（Gender / Register / Relationship） | 标签（Domain / Scenario / Speech / Grammar） | 核心搭配、音调与语法提示 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| JP-L2-0001 | 今日（きょう）はちょっと寒（さむ）いね。 | 今天有点冷呢。 | `any` / `casual` / `friends-family` | `daily` / `weather` / `mora-timing` / `particle-wa` | `今日[1]` 为长音 `kyō`；`ちょっと` 缓和程度，日常极常用。 |
| JP-L2-0002 | トイレはどこですか？ | 洗手间在哪里？ | `any` / `polite` / `stranger-service` | `transit` / `asking-way` / `vowel-devoicing` / `question-doko` | `トイレ[1]`，公共场所求助必备；更礼貌可用 `お手洗い`。 |
| JP-L2-0003 | レシートはいりません。 | 不需要小票。 | `any` / `polite` / `stranger-service` | `shopping` / `convenience-store` / `pitch-accent` / `verb-iru-need` | 动词 `要る（いる）` 为五段动词，否定是 `いりません`（非 `いません`）。 |
| JP-L2-0004 | PayPay（ペイペイ）で払（はら）えますか？ | 可以用 PayPay 付款吗？ | `any` / `polite` / `stranger-service` | `shopping` / `payment` / `pitch-accent` / `potential-form` | 2020年代日本高频移动支付句；助词 `で` 表支付手段。 |
| JP-L2-0005 | 袋（ふくろ）は一枚（いちまい）お願（ねが）いします。 | 请给我一个塑料袋。 | `any` / `polite` / `stranger-service` | `shopping` / `convenience-store` / `vowel-devoicing` / `counter-mai` | 日本便利店塑料袋收费，扁平物量词用 `枚（まい）`。 |
| JP-L2-0006 | 温（あたた）めますか？ | 需要帮您加热吗？ | `any` / `polite` / `stranger-service` | `food` / `convenience-store` / `aizuchi-intonation` / `verb-masu-ka` | 便利店买便当时店员必问句；回答 `お願いします` 或 `大丈夫です`。 |
| JP-L2-0007 | アイスコーヒーのS（エス）サイズください。 | 请给我一杯小杯冰美式。 | `any` / `polite` / `stranger-service` | `food` / `cafe` / `mora-timing` / `particle-no` | 咖啡馆/便利店点单真实句式；注意 `コーヒー` 两个长音节。 |
| JP-L2-0008 | 駅（えき）まで歩（ある）いて十分（じゅっぷん）くらいです。 | 走到车站大概十分钟。 | `any` / `polite` / `stranger-service` | `transit` / `commute` / `mora-timing` / `te-form-means` | `歩いて` 表步行方式；`10分` 读 `じゅっぷん`（含促音）。 |
| JP-L2-0009 | 今（いま）、家（いえ）を出（で）たよ。 | 我刚出门哦。 | `any` / `casual` / `friends-family` | `social` / `meetup` / `pitch-accent` / `ta-form-past` | `家を出る` 固定搭配表出门；`よ` 向对方告知新信息。 |
| JP-L2-0010 | お腹（なか）すいたなあ。 | 好饿啊。 | `any` / `casual` / `self-monologue` | `food` / `daily-feelings` / `aizuchi-intonation` / `ta-form-state` | 省略助词 `が`（原形 `お腹がすいた`）；`なあ` 表自然感叹。 |
| JP-L2-0011 | 昨日（きのう）はよく眠（ねむ）れなかった。 | 昨天没睡好。 | `any` / `casual` / `friends-family` | `health` / `sleep` / `pitch-accent` / `potential-negative` | `眠れる`（能睡着）的过去否定 `眠れなかった`，比 `寝なかった` 更地道。 |
| JP-L2-0012 | 写真（しゃしん）を撮（と）ってもいいですか？ | 可以拍张照吗？ | `any` / `polite` / `stranger-service` | `culture` / `travel` / `mora-timing` / `te-mo-ii` | `〜てもいいですか` 请求许可标准句型；`撮って` 含促音。 |
| JP-L2-0013 | もう一度（いちど）ゆっくり言（い）ってください。 | 请再慢一点说一遍。 | `any` / `polite` / `stranger-service` | `campus` / `communication` / `mora-timing` / `te-kudasai` | 听不懂时的救命句；`ゆっくり` 与 `言って` 均含促音。 |
| JP-L2-0014 | スマホの充電（じゅうでん）がもうすぐ切（き）れる。 | 手机电马上就没了。 | `any` / `casual` / `friends-family` | `tech` / `smartphone` / `mora-timing` / `collocation-kireru` | 电池耗尽固定用 `充電が切れる`，不要直译成「ない」。 |
| JP-L2-0015 | 週末（しゅうまつ）は何（なに）か予定（よてい）ある？ | 周末有什么安排吗？ | `any` / `casual` / `friends-family` | `social` / `weekend` / `aizuchi-intonation` / `indefinite-nanika` | 口语中省略 `予定がある？` 的 `が`，句尾升调。 |
| JP-L2-0016 | 僕（ぼく）、辛（から）いものあんまり得意（とくい）じゃないんだ。 | 我不太能吃辣。 | `male-only` / `casual` / `friends-family` | `food` / `preference` / `contraction` / `noda-explanatory` | 含男性常用自称 `僕`（`male-only`）；`あんまり〜ない` 缓和否定。 |
| JP-L2-0017 | 窓（まど）を開（あ）けてもいい？ | 可以开一下窗吗？ | `any` / `casual` / `friends-family` | `daily` / `home` / `aizuchi-intonation` / `te-mo-ii-casual` | 礼貌体 `〜てもいいですか` 的自然简体版本。 |
| JP-L2-0018 | 傘（かさ）を忘（わす）れちゃった。 | 把伞忘带了。 | `any` / `casual` / `friends-family` | `daily` / `weather` / `contraction` / `te-shimau-chau` | `忘れてしまった` 缩约为 `忘れちゃった`，带懊恼/遗憾语气。 |
| JP-L2-0019 | この電車（でんしゃ）、新宿（しんじゅく）に止（と）まりますか？ | 这趟电车在新宿停吗？ | `any` / `polite` / `stranger-service` | `transit` / `train` / `pitch-accent` / `particle-ni-stop` | 东京快车/急行分站停靠，上车前必问；`止まる` 配 `に`。 |
| JP-L2-0020 | ここはWi-Fi（ワイファイ）つながりますか？ | 这里连得上 Wi-Fi 吗？ | `any` / `polite` / `stranger-service` | `tech` / `cafe` / `vowel-devoicing` / `verb-tsunagaru` | 网络连通地道表达为 `つながる`，比 `使えますか` 更贴近日常。 |

---

### L3｜初中水平（对标英语 L1，生存与日常社交，20句）

| ID | 日文原句（含假名读音） | 中文意译 | 说话人与关系/性别限制（Gender / Register / Relationship） | 标签（Domain / Scenario / Speech / Grammar） | 核心搭配、音调与语法提示 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| JP-L3-0001 | ちょっと待（ま）って、今（いま）LINE（ライン）見（み）てるから。 | 等一下，我这会儿正看 LINE 呢。 | `any` / `casual` / `friends-family` | `tech` / `messaging` / `contraction` / `te-iru-teru` | `見ている` 缩约成 `見てる`；`〜から` 置于句尾说明理由。 |
| JP-L3-0002 | 明日（あした）までにこの資料（しりょう）まとめなきゃ。 | 明天之前必须把这份资料整理完。 | `any` / `casual` / `friends-family` | `work` / `deadline` / `contraction` / `nakereba-nakya` | `まとめなければ（ならない）` 缩约为 `まとめなきゃ`；`までに` 表截止期限。 |
| JP-L3-0003 | 俺（おれ）、今日（きょう）ちょっと遅（おく）れそうだから先（さき）に入（はい）ってて。 | 我今天可能会晚点，你们先进去吧。 | `male-only` / `casual` / `friends-family` | `social` / `meetup` / `contraction` / `souda-appearance` | 含男性自称 `俺`（`male-only`）；`入っていて` 缩约为 `入ってて`。 |
| JP-L3-0004 | あたし、昨日（きのう）ネイル変（か）えたんだ、見（み）て！ | 我昨天换了新美甲，快看！ | `female-only` / `casual` / `friends-family` | `social` / `beauty` / `aizuchi-intonation` / `noda-explanatory` | 含女性自称 `あたし` + 美甲语境（`female-only`）；`〜んだ` 表分享。 |
| JP-L3-0005 | お会計（かいけい）は別々（べつべつ）にできますか？ | 请问可以分开结账吗？ | `any` / `polite` / `stranger-service` | `food` / `restaurant` / `vowel-devoicing` / `ni-suru-dekiru` | 日本餐厅结账高频句；朋友间 AA 制也常用 `割り勘（わりかん）にする`。 |
| JP-L3-0006 | Suica（スイカ）の残高（ざんだか）が足（た）りなくて改札（かいさつ）で引っかかった。 | Suica 余额不够，在检票口被拦住了。 | `any` / `casual` / `friends-family` | `transit` / `train` / `mora-timing` / `te-form-cause` | `改札で引っかかる` 为东京通勤极高频地道搭配。 |
| JP-L3-0007 | さっきコンビニ寄（よ）ったついでに、お茶（ちゃ）買（か）っといたよ。 | 刚才顺路去便利店的时候，顺便把茶买好了。 | `any` / `casual` / `friends-family` | `daily` / `errands` / `contraction` / `te-oku-toku` | `〜ついでに` 表顺便；`買っておいた` 缩约为 `買っといた`（提前备好）。 |
| JP-L3-0008 | もしよかったら、今度（こんど）ランチでもどうですか？ | 如果方便的话，改天一起吃个午饭怎么样？ | `any` / `polite` / `stranger-service` | `social` / `invitation` / `aizuchi-intonation` / `demo-softener` | `もしよかったら` 缓冲邀请；`ランチでも` 的 `でも` 降低压迫感。 |
| JP-L3-0009 | 思（おも）ってたよりずっと広（ひろ）い部屋（へや）だね。 | 这房间比我想象的宽敞多了啊。 | `any` / `casual` / `friends-family` | `housing` / `apartment` / `contraction` / `comparison-yori` | `思っていたより` 缩约为 `思ってたより`；`ずっと` 强调差距大。 |
| JP-L3-0010 | せっかく予約（よやく）したのに、雨（あめ）降（ふ）ってきちゃった。 | 好不容易才预约的，结果下起雨来了。 | `any` / `casual` / `friends-family` | `daily` / `weather` / `contraction` / `noni-contrast` | `せっかく〜のに` 表达强烈惋惜；`降ってきてしまった→降ってきちゃった`。 |
| JP-L3-0011 | ちょっとメイク直（なお）してくるから、先（さき）に座（すわ）ってて。 | 我去补一下妆，你先坐着吧。 | `female-only` / `casual` / `friends-family` | `social` / `dining` / `contraction` / `te-kuru-return` | 女性日常补妆语境（`female-only`）；`〜てくる` 表去做某事再回来。 |
| JP-L3-0012 | 朝（あさ）バタバタしてて、ヒゲ剃（そ）るの忘（わす）れたわ。 | 早上太赶了，忘了刮胡子了。 | `male-only` / `casual` / `friends-family` | `daily` / `morning` / `contraction` / `nominalizer-no` | 刮胡子语境 + 关东男性日常轻感叹 `〜たわ`（降调，`male-only`）；`バタバタする` 表手忙脚乱。※句尾「わ」为降调（↓），勿读成上扬女性语；TTS 合成后需抽检音高曲线。 |
| JP-L3-0013 | メルカリで売（う）ったら、出品（しゅっぴん）して十分（じゅっぷん）で売（う）れたよ。 | 挂在 Mercari 上卖，刚上架十分钟就卖掉了。 | `any` / `casual` / `friends-family` | `shopping` / `secondhand` / `mora-timing` / `transitive-intransitive` | 区分他动词 `売る`（卖）与自动词 `売れる`（卖出去）；当代日本二手交易高频。 |
| JP-L3-0014 | 声（こえ）がちょっと遠（とお）いんですけど、聞（き）こえますか？ | 您这边声音有点远，能听见我说话吗？ | `any` / `polite` / `junior-to-senior` | `work` / `online-meeting` / `aizuchi-intonation` / `ndesu-kedo` | 线上会议必备；`〜んですけど` 委婉引出问题。 |
| JP-L3-0015 | この辺（へん）、夜（よる）でも人通（ひとどお）りが多（おお）くて安心（あんしん）だね。 | 这一带就算到了晚上行人也很多，挺让人放心的。 | `any` / `casual` / `friends-family` | `housing` / `neighborhood` / `pitch-accent` / `te-form-reason` | `人通りが多い` 为看房评价治安的地道固定搭配。 |
| JP-L3-0016 | 薬（くすり）を飲（の）んだら、だいぶ楽（らく）になりました。 | 吃了药之后，舒服多了。 | `any` / `polite` / `stranger-service` | `health` / `recovery` / `pitch-accent` / `conditional-tara` | `だいぶ`（相当/好多了）；`楽になる` 表疼痛或不适缓解。 |
| JP-L3-0017 | 荷物（にもつ）、宅配（たくはい）ボックスに入（い）れといてもらえますか？ | 快递能麻烦您放进快递柜吗？ | `any` / `polite` / `stranger-service` | `housing` / `delivery` / `contraction` / `te-morau-request` | `入れておいて` 缩约为 `入れといて` + `もらえますか` 礼貌请求。 |
| JP-L3-0018 | 最初（さいしょ）は難（むずか）しかったけど、慣（な）れたら案外（あんがい）シンプルだよ。 | 一开始挺难的，但习惯了之后意外地简单哦。 | `any` / `casual` / `friends-family` | `campus` / `learning` / `aizuchi-intonation` / `conditional-tara` | `案外（あんがい）` 表示“比预想中更……”，口语极自然。 |
| JP-L3-0019 | 先輩（せんぱい）、さっき教（おし）えてくれたやり方（かた）、めちゃくちゃ助（たす）かりました！ | 前辈，刚才教我的那个方法真的帮大忙了！ | `any` / `polite` / `junior-to-senior` | `work` / `gratitude` / `pitch-accent` / `giving-receiving-kureru` | `助かりました` 是日本职场最地道的致谢，比单纯 `ありがとう` 更显感谢具体帮助。 |
| JP-L3-0020 | 無理（むり）しないで、疲（つか）れたらすぐ休（やす）んでね。 | 别勉强自己，累了就赶紧休息哦。 | `any` / `casual` / `senior-to-junior` | `social` / `care` / `aizuchi-intonation` / `naide-request` | `〜ないで` 否定请求；长辈/前辈/朋友关心对方的高频暖心句。 |

---

### L4｜高中水平（对标英语 L2，情绪、观点与复杂句型，20句）

| ID | 日文原句（含假名读音） | 中文意译 | 说话人与关系/性别限制（Gender / Register / Relationship） | 标签（Domain / Scenario / Speech / Grammar） | 核心搭配、音调与语法提示 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| JP-L4-0001 | 締切（しめきり）ギリギリになっちゃったけど、なんとか間（ま）に合（あ）ったよ。 | 虽然拖到截止前最后一刻，但总算赶上了。 | `any` / `casual` / `friends-family` | `work` / `deadline` / `contraction` / `collocation-maniau` | `ギリギリ`（险些/卡点）、`なんとか`（总算）、`間に合う`（赶得上）三连高频词块。 |
| JP-L4-0002 | 彼（かれ）、見（み）た目（め）はクールだけど、話（はな）してみるとすごい気（き）さくだよ。 | 他看着挺高冷的，其实聊起来特别随和。 | `any` / `casual` / `friends-family` | `social` / `impression` / `aizuchi-intonation` / `te-miru-to` | `見た目（みため）` 表外表；`〜てみると` 表尝试后发现意外事实。 |
| JP-L4-0003 | 今日（きょう）は生理痛（せいりつう）がひどくて、午前中（ごぜんちゅう）リモワにさせてもらったんだ。 | 今天痛经太厉害了，上午就申请改成居家办公了。 | `female-only` / `casual` / `friends-family` | `health` / `remote-work` / `contraction` / `causative-morau` | 女性专属健康语境（`female-only`）；`させてもらう` 礼貌表达“获准做某事”；`リモワ` 为远程办公当代简称。 |
| JP-L4-0004 | お前（まえ）さ、それマジで言（い）ってんの？もうちょっと考（かんが）えたほうがいいって。 | 哥们你认真的吗？我觉得你还是再多想想比较好。 | `male-only` / `casual` / `friends-family` | `social` / `advice` / `contraction` / `hou-ga-ii` | 男性铁哥们间常用 `お前さ` + `言ってんの`（`male-only`）；`〜たほうがいい` 提建议。 |
| JP-L4-0005 | サブスクいくつも入（はい）ってて、使（つか）ってないやつ解約（かいやく）しなきゃと思（おも）いつつ放置（ほうち）してる。 | 我订了好几个会员，老想着把不用的退掉，结果一直拖着没管。 | `any` / `casual` / `friends-family` | `tech` / `subscription` / `contraction` / `tsutsu-while` | `サブスク`（订阅制）；`〜つつ`（一边想着…却…）与 `放置する` 构成当代生活高频吐槽。 |
| JP-L4-0006 | 急（きゅう）に予定（よてい）を変（か）えられると、こっちも段取（だんど）りが狂（くる）うんだよね。 | 突然被人改计划，我这边安排也会全被打乱啊。 | `any` / `casual` / `friends-family` | `work` / `frustration` / `aizuchi-intonation` / `passive-adversative` | 受害被动 `変えられる` + `段取りが狂う`（计划被打乱）+ `んだよね` 寻求共鸣。 |
| JP-L4-0007 | 駅（えき）から近（ちか）いのは魅力（みりょく）だけど、家賃（やちん）を考（かんが）えるとちょっと微妙（びみょう）かな。 | 离车站近确实挺吸引人，但考虑到房租就有点纠结了。 | `any` / `casual` / `friends-family` | `housing` / `renting` / `aizuchi-intonation` / `nominalizer-no` | 当代日语 `微妙（びみょう）` 广泛表示“不太行/说不上好/有点纠结”。 |
| JP-L4-0008 | 新（あたら）しい店（みせ）、SNS（エスエヌエス）でバズってるらしくて、平日（へいじつ）でも並（なら）んでるみたいだよ。 | 那家新店好像在社交媒体上火了，连工作日都要排队的样子。 | `any` / `casual` / `friends-family` | `food` / `trend` / `contraction` / `rashii-mitai` | `バズる`（爆火）；`らしい`（听说）与 `みたい`（好像）自然串联。 |
| JP-L4-0009 | せっかく日本（にほん）に住（す）んでるんだから、もっと現地（げんち）の人（ひと）と話（はな）す機会（きかい）を作（つく）りたいな。 | 既然都住在日本了，真想多创造些跟当地人聊天的机会啊。 | `any` / `casual` / `friends-family` | `culture` / `language-learning` / `contraction` / `ndakara-since` | `〜んだから` 强调“既然处于这个前提，就更应该……”。 |
| JP-L4-0010 | あの人（ひと）、気（き）を使（つか）いすぎて自分（じぶん）が疲（つか）れちゃうタイプだよね。 | 那个人属于太顾及别人感受、结果把自己搞得很累的类型呢。 | `any` / `casual` / `friends-family` | `social` / `personality` / `contraction` / `sugiru-too-much` | `気を使う`（费心/顾及他人）+ `〜すぎる`（过度）+ `ちゃう`。 |
| JP-L4-0011 | ダウンロードしたはずなのに、ファイルがどこに行（い）ったか見当（みあ）たらないんです。 | 明明已经下载了，却找不到文件跑到哪儿去了。 | `any` / `polite` / `junior-to-senior` | `tech` / `troubleshooting` / `vowel-devoicing` / `hazu-nanoni` | `〜はずなのに`（按理说应该…却…）；`見当たらない` 比 `見つからない` 更地道书面一点。 |
| JP-L4-0012 | うちの会社（かいしゃ）、服装（ふくそう）はわりと自由（じゆう）だからスーツ着（き）なくて済（す）むのが楽（らく）だよ。 | 我们公司着装还算自由，不用穿西装省事多了。 | `any` / `casual` / `friends-family` | `work` / `office-culture` / `pitch-accent` / `nakute-sumu` | `〜なくて済む`（免于/不用…就解决了），极实用中高级口语语法。 |
| JP-L4-0013 | 昨日（きのう）の会議（かいぎ）、結局（けっきょく）何（なに）も決（き）まらないまま終（お）わっちゃったね。 | 昨天的会议，结果什么也没定下来就结束了呢。 | `any` / `casual` / `friends-family` | `work` / `meeting` / `contraction` / `mama-state` | `〜ないまま`（保持未…的状态）；职场高频共鸣吐槽。 |
| JP-L4-0014 | 体調（たいちょう）が悪（わる）いなら、無理（むり）して出社（しゅっしゃ）しなくてもいいよ。 | 要是身体不舒服，不用硬撑着来公司哦。 | `any` / `casual` / `senior-to-junior` | `work` / `health` / `aizuchi-intonation` / `conditional-nara` | `〜なら` 承接对方情况给建议；`〜なくてもいい` 表不必。 |
| JP-L4-0015 | 電車（でんしゃ）が遅延（ちえん）してるせいで、乗（の）り換（か）えに間（ま）に合（あ）いそうにないです。 | 因为电车晚点，看样子赶不上换乘了。 | `any` / `polite` / `junior-to-senior` | `transit` / `delay` / `contraction` / `seide-negative-cause` | `〜せいで` 引出负面原因；`間に合いそうにない`（眼看赶不上了）。 |
| JP-L4-0016 | 買（か）う前（まえ）にレビューをちゃんと読（よ）んでおけばよかったって後悔（こうかい）してる。 | 我正后悔买之前要是好好看看评价就好了。 | `any` / `casual` / `friends-family` | `shopping` / `online-shopping` / `contraction` / `ba-yokatta` | `〜ておけばよかった`（当初要是提前做了就好了），后悔表达核心句型。 |
| JP-L4-0017 | そんなに深（ふか）く考（かんが）えなくても、やってみたら意外（いがい）とどうにかなるもんだよ。 | 不用想那么深，真上手做了之后，意外地总会有办法的。 | `any` / `casual` / `senior-to-junior` | `social` / `encouragement` / `aizuchi-intonation` / `mondai-monoda` | `どうにかなる`（船到桥头自然直）；`〜もんだよ`（`ものだ` 口语）表人生经验规律。 |
| JP-L4-0018 | 最初（さいしょ）は安（やす）いと思（おも）って契約（けいやく）したけど、オプション込（こ）みにすると結構（けっこう）高（たか）くなるんだよね。 | 一开始觉得便宜才签的约，把附加项算进去其实还挺贵的。 | `any` / `casual` / `friends-family` | `housing` / `contract` / `mora-timing` / `to-suru-condition` | `オプション込み`（含附加服务）；租房、办手机卡避坑高频句。 |
| JP-L4-0019 | 料理（りょうり）は嫌（きら）いじゃないんだけど、後片付（あとかたづ）けが面倒（めんどう）でついデリバリーに頼（たよ）っちゃう。 | 我倒不是讨厌做饭，就是收拾太麻烦，老忍不住点外卖。 | `any` / `casual` / `friends-family` | `food` / `delivery` / `contraction` / `tsui-unintentionally` | `つい〜ちゃう`（不知不觉/忍不住就…）；`デリバリー`（外卖）。 |
| JP-L4-0020 | ちょっと確認（かくにん）させてほしいんだけど、来週（らいしゅう）の発表（はっぴょう）って火曜（かよう）だっけ？ | 让我确认一下哈，下周的展示是周二来着吧？ | `any` / `casual` / `friends-family` | `campus` / `schedule` / `mora-timing` / `causative-hoshii-dakke` | `〜させてほしい`（请允许我…）；句尾 `だっけ` 表回忆确认。 |

---

### L5｜大学水平（对标英语 L3，深度讨论、敬语与快语速，20句）

| ID | 日文原句（含假名读音） | 中文意译 | 说话人与关系/性别限制（Gender / Register / Relationship） | 标签（Domain / Scenario / Speech / Grammar） | 核心搭配、音调与语法提示 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| JP-L5-0001 | お忙（いそが）しいところ恐縮（きょうしゅく）ですが、こちらの件（けん）、今週中（こんしゅうちゅう）にご確認（かくにん）いただけますでしょうか。 | 百忙之中打扰实在抱歉，这件事方便在本周内帮我确认一下吗？ | `any` / `keigo` / `junior-to-senior` | `work` / `business-request` / `vowel-devoicing` / `keigo-itadakeru` | `お忙しいところ恐縮ですが` 经典职场缓冲语；`ご確認いただけますでしょうか` 为高规格礼貌请求。 |
| JP-L5-0002 | 先（さき）ほどお送（おく）りした資料（しりょう）に一部（いちぶ）誤（あやま）りがございましたので、修正版（しゅうせいばん）を再送（さいそう）いたします。 | 刚才发给您的资料中有部分错误，我这边重新发送一版修正稿。 | `any` / `keigo` / `junior-to-senior` | `work` / `apology-correction` / `vowel-devoicing` / `keigo-kenjougo` | 丁重语 `ございます` + 谦让语 `いたします`；日本职场纠错标准口述/邮件语。 |
| JP-L5-0003 | AI（エーアイ）のおかげで単純作業（たんじゅんさぎょう）はかなり減（へ）った一方（いっぽう）で、判断（はんだん）の責任（せきにん）はむしろ重（おも）くなってる気（き）がする。 | 托 AI 的福简单重复工作少了很多，但另一方面，感觉做决策的责任反而更重了。 | `any` / `casual` / `friends-family` | `tech` / `ai-discussion` / `contraction` / `ippou-de-contrast` | `〜一方で`（另一方面对比）；`むしろ`（反而）；当代科技深度讨论高频句。 |
| JP-L5-0004 | 俺（おれ）の感覚（かんかく）だと、コスパだけ追（お）いすぎると結局（けっきょく）満足度（まんぞくど）が下（さ）がるんだよね。 | 按我的感觉，如果只盯着性价比，到头来满意度反而会下降。 | `male-only` / `casual` / `friends-family` | `culture` / `lifestyle` / `mora-timing` / `to-condition-general` | `俺の感覚だと`（`male-only`）；`コスパ`（性价比）为现代日语高频缩略词。 |
| JP-L5-0005 | データをぱっと見（み）た限（かぎ）りでは問題（もんだい）なさそうだけど、前提条件（ぜんていじょうけん）をもう一回（いっかい）洗（あら）い出（だ）したほうがいいかも。 | 粗看数据好像没什么问题，但或许还是再把前提条件重新梳理一遍比较好。 | `any` / `casual` / `friends-family` | `work` / `analysis` / `mora-timing` / `kagiri-dewa` | `〜た限りでは`（就…范围来看）；`洗い出す`（彻底排查梳理）。 |
| JP-L5-0006 | 彼（かれ）の言（い）いたいこともわからなくはないんだけど、あの言（い）い方（かた）だと誤解（ごかい）されやすいよね。 | 他想表达的意思也不是不能理解，但那种说法确实很容易让人误会。 | `any` / `casual` / `friends-family` | `social` / `conflict` / `aizuchi-intonation` / `double-negative-wakaranakuwanai` | 双重否定 `わからなくはない`（并非不能理解）委婉表达保留意见。 |
| JP-L5-0007 | こちらのご提案（ていあん）につきまして、社内（しゃない）で検討（けんとう）したうえ、改（あらた）めてご連絡（れんらく）いたします。 | 关于贵方的这份提案，我们在公司内部讨论后，会再另行与您联系。 | `any` / `keigo` / `junior-to-senior` | `work` / `negotiation` / `vowel-devoicing` / `ni-tsukimashite-uede` | `〜につきまして` + `〜したうえ` + `改めて` 构成标准商务暂缓答复句。 |
| JP-L5-0008 | 物価（ぶっか）がじわじわ上（あ）がってる割（わり）に、給料（きゅうりょう）はほとんど変（か）わらないから実感（じっかん）としてキツいよね。 | 物价一点点往上涨，工资却几乎没变，实际体感还是挺吃紧的。 | `any` / `casual` / `friends-family` | `culture` / `economy` / `contraction` / `warini-contrast` | `じわじわ`（悄然/逐渐）；`〜割に`（与…相比不成比例）；`キツい`（吃力/难受）。 |
| JP-L5-0009 | 念（ねん）のため伺（うかが）っておきたいのですが、キャンセル料（りょう）が発生（はっせい）するのは何日前（なんにちまえ）からでしょうか。 | 为保险起见我想确认一下，取消费用是从提前几天开始产生的呢？ | `any` / `keigo` / `stranger-service` | `shopping` / `booking` / `vowel-devoicing` / `keigo-ukagau` | `念のため`（以防万一）；`伺う` 为「聞く」的谦让语；预订酒店/餐厅/诊所高频。 |
| JP-L5-0010 | あたし、大人数（おおにんずう）の飲（の）み会（かい）より、仲（なか）いい子（こ）と二人（ふたり）でゆっくり喋（しゃべ）るほうが好（す）きなんだよね。 | 比起一大帮人的聚餐酒会，我还是更喜欢跟关系好的朋友两个人慢慢聊天。 | `female-only` / `casual` / `friends-family` | `social` / `friendship` / `mora-timing` / `yori-houga` | `あたし` + `仲いい子` 为当代东京年轻女性极高频自然表达（`female-only`）。 |
| JP-L5-0011 | 最初（さいしょ）から完璧（かんぺき）を目指（めざ）すより、まず動（うご）くものを作（つく）ってから直（なお）していくほうが圧倒的（あっとうてき）に早（はや）いよ。 | 与其一开始就追求完美，不如先做出能跑通的版本再慢慢改，那样快得多。 | `any` / `casual` / `senior-to-junior` | `tech` / `engineering` / `mora-timing` / `te-iku-process` | `〜ていく` 表持续推进过程；`圧倒的に`（压倒性地/明显地）。 |
| JP-L5-0012 | 在宅勤務（ざいたくきんむ）が増（ふ）えたことで、通勤（つうきん）のストレスは減（へ）ったけど、オンとオフの切（き）り替（か）えが難（むずか）しくなった。 | 居家办公变多之后，通勤压力是小了，但工作和休息的切换反而变难了。 | `any` / `casual` / `friends-family` | `work` / `remote-work` / `mora-timing` / `kotode-means` | `〜ことで`（由于/通过…）；`オンとオフの切り替え`（工作与生活状态切换）。 |
| JP-L5-0013 | せっかくお誘（さそ）いいただいたのに大変（たいへん）申（もう）し訳（わけ）ないのですが、その日（ひ）は先約（せんやく）がありまして。 | 承蒙您特意邀请实在非常抱歉，那天我已经有别的安排了。 | `any` / `keigo` / `junior-to-senior` | `social` / `declining` / `aizuchi-intonation` / `keigo-itadaku-mashi-te` | 句尾停在 `〜ありまして` 留白，是日语最高级、最自然的委婉拒绝方式。 |
| JP-L5-0014 | 説明（せつめい）を聞（き）いた時点（じてん）では納得（なっとく）したつもりだったのに、いざ自分（じぶん）でやろうとすると全然（ぜんぜん）手（て）が動（うご）かない。 | 听讲解的时候还以为自己听懂了，真轮到自己动手时却完全无从下手。 | `any` / `casual` / `friends-family` | `campus` / `learning` / `mora-timing` / `tsumori-iza` | `〜たつもり`（自以为…）；`いざ〜とすると`（真到了要…的时候）。 |
| JP-L5-0015 | 担当（たんとう）の佐藤（さとう）がただいま席（せき）を外（はず）しておりますので、戻（もど）り次第（しだい）折（お）り返（かえ）しご連絡（れんらく）させます。 | 负责此事的佐藤现在正好不在座位上，他一回来我就让他给您回电。 | `any` / `keigo` / `stranger-service` | `work` / `phone-etiquette` / `vowel-devoicing` / `shidai-as-soon-as` | `席を外す`（暂时离席）；`戻り次第`（一回来就）；对外称己方同事不加 `さん` 且用使役谦让 `連絡させます`。 |
| JP-L5-0016 | ニュースの見出（みだ）しだけ見（み）て判断（はんだん）しちゃうと、一次情報（いちじじょうほう）と全然（ぜんぜん）違（ちが）うことって結構（けっこう）あるよね。 | 如果光看新闻标题就下判断，跟一手信息完全对不上的情况其实挺多的。 | `any` / `casual` / `friends-family` | `culture` / `media-literacy` / `contraction` / `koto-tte-aru` | `一次情報`（一手信源）；`〜ことってある`（经常会有…的情况）。 |
| JP-L5-0017 | 病院（びょういん）で診（み）てもらったところ、特（とく）に異常（いじょう）はなくてストレスから来（き）てるんじゃないかと言（い）われました。 | 去医院让医生看了一下，说没什么器质性异常，可能是压力引起的。 | `any` / `polite` / `junior-to-senior` | `health` / `clinic` / `contraction` / `ta-tokoro-result` | `〜たところ`（做了某事之后得到的结果）；`〜から来ている`（由…引起）。 |
| JP-L5-0018 | 意見（いけん）が割（わ）れるのは当然（とうぜん）なので、まずは優先順位（ゆうせんじゅんい）の基準（きじゅん）から揃（そろ）えていきましょう。 | 意见出现分歧是很正常的，咱们先把优先级的评判标准对齐吧。 | `any` / `polite` / `senior-to-junior` | `work` / `facilitation` / `pitch-accent` / `node-te-ikimashou` | `意見が割れる`（意见分歧）；`基準を揃える`（对齐标准），带团队开会核心表达。 |
| JP-L5-0019 | 悪気（わるぎ）があって言（い）ったわけじゃないのはわかってるけど、やっぱりちょっとモヤモヤするな。 | 我知道对方并不是带着恶意才这么说的，但心里还是有点膈应。 | `any` / `casual` / `friends-family` | `social` / `emotion` / `contraction` / `wake-janai` | `〜わけではない`（并非…）；`モヤモヤする`（心里憋闷/说不清的膈应感）。 |
| JP-L5-0020 | 予算（よさん）の制約（せいやく）を踏（ふ）まえると、今回（こんかい）は機能（きのう）を絞（しぼ）ってリリースするのが現実的（げんじつてき）だと思（おも）います。 | 考虑到预算限制，我觉得这次先精简功能上线是比较现实的做法。 | `any` / `polite` / `junior-to-senior` | `work` / `product-decision` / `pitch-accent` / `o-fumaete` | `〜を踏まえると`（基于/考虑到…）；`機能を絞る`（聚焦/精简功能）。 |

---

### L6｜旅日/母语实战（对标英语 L4，日本生活与高语境全场景，20句）

| ID | 日文原句（含假名读音） | 中文意译 | 说话人与关系/性别限制（Gender / Register / Relationship） | 标签（Domain / Scenario / Speech / Grammar） | 核心搭配、音调与语法提示 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| JP-L6-0001 | 転入届（てんにゅうとどけ）を出（だ）しに来（き）たんですが、マイナンバーカードの住所変更（じゅうしょへんこう）も一緒（いっしょ）に手続（てつづ）きできますか？ | 我是来办迁入登记的，请问个人编号卡的地址变更也能一并办理吗？ | `any` / `polite` / `stranger-service` | `admin` / `ward-office` / `vowel-devoicing` / `ni-kuru-purpose` | 在日搬家区役所必办实务：`転入届` + `マイナンバーカード住所変更`。 |
| JP-L6-0002 | 初期費用（しょきひよう）の内訳（うちわけ）を見（み）せていただきたいんですが、礼金（れいきん）や仲介手数料（ちゅうかいてすうりょう）の交渉（こうしょう）って余地（よち）ありますか？ | 我想看一下初期费用的明细，请问礼金和中介费还有商量的余地吗？ | `any` / `polite` / `stranger-service` | `housing` / `real-estate` / `mora-timing` / `te-itadakitai` | 日本租房实战防坑句：`内訳`（明细）、`礼金`、`仲介手数料`、`交渉の余地`。 |
| JP-L6-0003 | おっしゃる通（とお）りだと存（ぞん）じておりますが、現行（げんこう）のスケジュールですと品質面（ひんしつめん）でのリスクが拭（ぬぐ）えない状況（じょうきょう）です。 | 您说的我都非常明白，不过按目前的排期，质量方面的风险确实无法完全消除。 | `any` / `keigo` / `junior-to-senior` | `work` / `pushback` / `vowel-devoicing` / `keigo-ossharu-sonji` | 先用 `おっしゃる通り` 肯定对方，再以客观状况委婉顶回不合理排期的日式高阶沟通。`存じております` 是 `思っています／承知しています` 的谦让表达，语气更柔和。 |
| JP-L6-0004 | 確定申告（かくていしんこく）って毎年（まいとし）ギリギリになって焦（あせ）るから、今年（ことし）こそ領収書（りょうしゅうしょ）を月（つき）ごとに仕分（しわ）けしとこうと思（おも）って。 | 每年报税都是拖到最后关头才手忙脚乱，今年我决定一定按月把发票分类收好。 | `any` / `casual` / `friends-family` | `admin` / `tax` / `contraction` / `koso-emphasis-teoku` | `確定申告`（日本个人年度报税）；`今年こそ`（今年一定）；`仕分けしとく` 缩约。 |
| JP-L6-0005 | ちょっと言いづらいんだけど、さっきの件（けん）、先方（せんぽう）の温度感（おんどかん）を見る限（かぎ）り、あんまり前向（まえむ）きじゃなさそうだったよ。 | 这话有点不好开口，但就刚才那事来看，从对方的态度温度判断，好像不太积极啊。 | `any` / `casual` / `friends-family` | `work` / `reading-air` / `aizuchi-intonation` / `zurai-kagiri` | `温度感`（日本职场高频词，指对方的热情度/意愿强弱）；`前向きじゃない`（不积极/大概率黄了）。 |
| JP-L6-0006 | もし差（さ）し支（つか）えなければ、今回（こんかい）見送（みおく）りとなった主（おも）な要因（よういん）について、今後（こんご）の参考（さんこう）までに伺（うかが）えますでしょうか。 | 如果方便的话，关于这次未能推进的主要原因，能否请教一下作为我们今后的参考？ | `any` / `keigo` / `junior-to-senior` | `work` / `feedback` / `vowel-devoicing` / `keigo-sashitsukae` | `見送り`（婉转表示被拒/搁置）；`参考までに` 降低对方戒备，争取真实复盘反馈。 |
| JP-L6-0007 | 俺（おれ）も昔（むかし）は「空気（くうき）を読（よ）まなきゃ」ってビクビクしてたけど、結局（けっきょく）言（い）うべきことは丁寧（ていねい）に言語化（げんごか）したほうが信頼（しんらい）されるんだよね。 | 我以前也老战战兢兢想着“必须察言观色”，后来发现该说的话礼貌且清晰地表达出来，反而更赢得信任。 | `male-only` / `casual` / `friends-family` | `culture` / `cross-cultural` / `contraction` / `beki-should` | `俺も昔は`（`male-only`）；`言語化する`（把想法清晰表达成语言，当代日本极高频词）。 |
| JP-L6-0008 | あたし、こういう場（ば）で無理（むり）に愛想笑（あいそわら）いするのもう疲（つか）れちゃって、最近（さいきん）は適度（てきど）に距離（きょり）を取（と）るようにしてるんだ。 | 我实在受够了在这种场合硬挤假笑，最近都刻意保持适度距离了。 | `female-only` / `casual` / `friends-family` | `social` / `boundaries` / `contraction` / `you-ni-shiteiru` | `あたし` + 社交边界语境（`female-only`）；`愛想笑い`（客套假笑）；`〜ようにしている`（刻意养成习惯）。 |
| JP-L6-0009 | 紹介状（しょうかいじょう）なしで大学病院（だいがくびょういん）に行（い）くと選定療養費（せんていりょうようひ）がかかるから、まず近所（きんじょ）のクリニックで診（み）てもらったほうがいいよ。 | 没带转诊介绍信直接去大学医院会被收额外初诊费，还是先去家附近诊所看看比较好。 | `any` / `casual` / `friends-family` | `health` / `medical-system` / `mora-timing` / `to-condition-system` | 旅日生活硬核常识：`紹介状`、`選定療養費`（无介绍信去大医院的数千日元附加费）。 |
| JP-L6-0010 | 本件（ほんけん）、関係部署（かんけいぶしょ）との調整（ちょうせい）に想定以上（そうていいじょう）の時間を要（よう）しており、ご迷惑（めいわく）をおかけして誠（まこと）に申（もう）し訳（わけ）ございません。 | 此事与相关部门的协调耗时超出预期，给您添麻烦了，实在万分抱歉。 | `any` / `keigo` / `junior-to-senior` | `work` / `escalation` / `vowel-devoicing` / `keigo-formal-apology` | 正式商务延期致歉模板：`時間を要する`、`ご迷惑をおかけして誠に申し訳ございません`。 |
| JP-L6-0011 | 契約更新（けいやくこうしん）の案内（あんない）が届（とど）いたんだけど、更新料（こうしんりょう）が一（いっ）ヶ月分（かげつぶん）かかるなら、いっそ引（ひ）っ越（こ）すのもアリかなって思（おも）い始（はじ）めてる。 | 收到续约通知了，一想续约费要收一个月房租，我开始觉得干脆搬家也未尝不可。 | `any` / `casual` / `friends-family` | `housing` / `renewal` / `mora-timing` / `isso-ari` | 日本租房两年一续常见 `更新料`；`いっそ〜のもアリ`（干脆…也行）。 |
| JP-L6-0012 | すみません、今（いま）人身事故（じんしんじこ）の影響（えいきょう）で山手線（やまのてせん）が止（と）まってしまい、到着（とうちゃく）が二十分（にじゅっぷん）ほど遅（おく）れそうです。 | 不好意思，刚才因为人身事故影响山手线停运了，我大概会晚到二十分钟左右。 | `any` / `polite` / `junior-to-senior` | `transit` / `emergency-delay` / `mora-timing` / `te-shimau-souda` | 东京通勤高频突发状况报备：`人身事故`、`〜の影響で`、`到着が〜ほど遅れそうです`。 |
| JP-L6-0013 | 表面上（ひょうめんじょう）は「前向（まえむ）きに検討（けんとう）します」って言（い）われたけど、日本（にほん）のビジネスだとそれ、実質（じっしつ）お断（ことわ）りに近（ちか）いんだよね。 | 表面上对方说“会积极考虑”，但在日本商界，那基本就等于委婉拒绝了。 | `any` / `casual` / `friends-family` | `work` / `high-context` / `aizuchi-intonation` / `to-iwareru-passive` | 拆解日本高语境职场黑话：`前向きに検討します` ≈ 礼貌退回；`実質`（实质上）。 |
| JP-L6-0014 | 振込先（ふりこみさき）の名義（めいぎ）がカタカナとアルファベットで一致（いっち）してないとエラーになることがあるので、口座登録（こうざとうろく）の際（さい）にご注意（ちゅうい）ください。 | 如果汇款账户名义的片假名和英文字母不一致，有时会报错，登记账户时请多留意。 | `any` / `keigo` / `stranger-service` | `admin` / `banking` / `vowel-devoicing` / `no-sai-ni` | 在日外国人银行开户/工资卡高频痛点：`名義`、`一致しない`、`〜の際に`。 |
| JP-L6-0015 | 災害時（さいがいじ）の避難場所（ひなんばしょ）とハザードマップくらいは、引（ひ）っ越（こ）したタイミングで確認（かくにん）しといたほうがいいよ。 | 至少灾害时的避难场所和防灾地图，搬家的时候就顺手确认一下比较好。 | `any` / `casual` / `friends-family` | `housing` / `disaster-prep` / `contraction` / `kurai-wa-teoku` | 日本生活必知防灾词：`避難場所`、`ハザードマップ`（灾害风险图）；`確認しとく`。 |
| JP-L6-0016 | あえて反対意見（はんたいいけん）を言（い）わせてもらうと、短期（たんき）の数字（すうじ）だけ追（お）うとブランドへの信頼（しんらい）を損（そこ）ねる恐（おそ）れがあります。 | 容我刻意唱个反调，如果只追短期数据，恐怕会损害大家对品牌的信任。 | `any` / `polite` / `junior-to-senior` | `work` / `debate` / `pitch-accent` / `aete-osore-ga-aru` | `あえて〜させてもらう`（冒昧刻意提出）；`〜恐れがある`（存在…风险）。 |
| JP-L6-0017 | ふるさと納税（のうぜい）のワンストップ特例（とくれい）、期限（きげん）過（す）ぎると確定申告（かくていしんこく）が必要（ひつよう）になるから気（き）をつけてね。 | 故乡纳税的一站式特例申请要是过了期限就得自己去做确定申告了，记得留意啊。 | `any` / `casual` / `friends-family` | `admin` / `tax` / `mora-timing` / `to-consequence` | 在日上班族年度必聊话题：`ふるさと納税`、`ワンストップ特例`。 |
| JP-L6-0018 | こちら側（がわ）の認識（にんしき）に齟齬（そご）がないよう、決定事項（けっていじこう）を議事録（ぎじろく）にまとめて本日中（ほんじつちゅう）に共有（きょうゆう）いたします。 | 为了避免我们双方的理解出现偏差，我把敲定的事项整理成会议纪要，今天内发给大家。 | `any` / `keigo` / `junior-to-senior` | `work` / `meeting-followup` / `vowel-devoicing` / `you-ni-purpose` | `認識の齟齬（そご）`（理解偏差）、`決定事項`、`議事録`、`本日中に`。 |
| JP-L6-0019 | 住（す）み始（はじ）めたころはゴミの分別（ぶんべつ）ルールが細（こま）かすぎて戸惑（とまど）ったけど、慣（な）れれば街（まち）がきれいな理由（りゆう）も納得（なっとく）できるんだよね。 | 刚搬来的时候觉得垃圾分类规则细得让人发懵，习惯之后也能理解街道为什么这么干净了。 | `any` / `casual` / `friends-family` | `housing` / `daily-culture` / `aizuchi-intonation` / `sugiru-ba-conditional` | `ゴミの分別`（垃圾分类）；`戸惑う`（不知所措/发懵）；`納得できる`。 |
| JP-L6-0020 | 結論（けつろん）を急（いそ）ぐ必要（ひつよう）はないので、メリットとデメリットをフラットに並（なら）べたうえで、一番（いちばん）納得感（なっとくかん）のある選択（せんたく）をしましょう。 | 没必要急着下结论，咱们把利弊客观摆出来，再选一个最让人踏实信服的方案吧。 | `any` / `polite` / `senior-to-junior` | `work` / `decision-making` / `mora-timing` / `ta-uede` | `フラットに`（客观中立地）；`納得感`（信服感/心里踏实感）；`〜たうえで`。 |

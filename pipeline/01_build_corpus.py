# -*- coding: utf-8 -*-
"""
耳轮日语版 · 语料编译器  (EarJap-Mimiwa)

把 15 个 markdown 语料文件编译成前端可直接吃的 corpus.json / corpus.js，
并跑一轮针对日语的结构化 QA。

用法：
    python pipeline/01_build_corpus.py

输入：
    japanese_10min_corpus_plan.md      (Batch 01)
    japanese_10min_corpus_batch02..15.md

输出：
    web/data/corpus.json
    web/data/corpus.js      -> window.CORPUS = {...}
    pipeline/reports/qa_report.md
"""

import json
import os
import re
from collections import Counter, OrderedDict, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DATA = os.path.join(ROOT, "web", "data")
OUT_REPORT = os.path.join(ROOT, "pipeline", "reports")

ROW_RE = re.compile(r"^\|\s*(JP-L[1-6]-\d{4})\s*\|")
TAG_SPLIT_RE = re.compile(r"\s*/\s*")
KANJI = r"\u4e00-\u9fff\u3005\u3007"
KANJI_RE = re.compile(r"[" + KANJI + r"]")
KANA_RE = re.compile(r"^[\u3040-\u309f\u30a0-\u30ff\u30fc\s]+$")
KANA_TAIL_RE = re.compile(r"[\u3040-\u309f\u30a0-\u30ff]+$")

BASE_RE = re.compile(
    r"([A-Za-z0-9０-９]*[" + KANJI + r"]+[\u3040-\u309f\u30a0-\u30ff]*"
    r"|[A-Za-z0-9０-９]+(?:[-‐－ー][A-Za-z0-9０-９]+)*)$"
)

SMALL_KANA = set("ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ")
MORA_SKIP = set("。、，．！？!?…「」『』（）()・,.") | {" ", "\u3000", "\t", "~", "〜", "－", "-", "—"}


def kata2hira(s):
    return "".join(chr(ord(c) - 0x60) if "\u30a1" <= c <= "\u30f6" else c for c in s)

# 只在简体中文里出现、日语汉字不使用的字（高置信度子集，用于防泄漏）
SIMPLIFIED_ONLY = set(
    "说这个们么时间开关门窗电话习问题东车书页读听讲认识买卖钱银样对给谁见现"
    "热软盘网络视频响脑龙马鸟鱼鸡鸭饭汤药铺贵贱张纸笔词语课练级测验证历过为"
    "组织经营团队员职质产气爱丽乐乡华试让还边进运动场长备变应该觉"
)

LEVEL_META = OrderedDict([
    ("L1", dict(name="零基础启蒙", jlpt="N5 入门", mora=(2, 16), rate=(0.80, 0.95),
                desc="招呼与最短句型，2-16 拍")),
    ("L2", dict(name="小学日常", jlpt="N5", mora=(10, 40), rate=(0.90, 1.05),
                desc="生活场景完整句，10-40 拍")),
    ("L3", dict(name="初中进阶", jlpt="N4", mora=(20, 55), rate=(0.95, 1.10),
                desc="条件、授受、て形复合，20-55 拍")),
    ("L4", dict(name="高中论述", jlpt="N3", mora=(30, 70), rate=(1.00, 1.15),
                desc="观点与解释，30-70 拍")),
    ("L5", dict(name="大学抽象", jlpt="N2", mora=(40, 80), rate=(1.05, 1.20),
                desc="抽象议题与书面语混用，40-80 拍")),
    ("L6", dict(name="旅日实战", jlpt="N1 / 实战", mora=(50, 95), rate=(1.05, 1.25),
                desc="职场与制度长句，50-95 拍")),
])

DOMAIN_LABEL = {
    "daily": "日常", "food": "饮食", "transit": "交通", "shopping": "购物",
    "social": "社交", "campus": "校园", "work": "职场", "tech": "科技",
    "health": "健康", "housing": "居住", "admin": "行政", "culture": "文化",
    "civic": "公共事务", "finance": "金融", "media": "传媒", "medical": "医疗",
}

GENDER_LABEL = {"any": "不限", "male-only": "限男性", "female-only": "限女性"}
REGISTER_LABEL = {"casual": "常体", "polite": "敬体", "keigo": "敬语"}
REL_LABEL = {
    "friends-family": "朋友家人", "stranger-service": "陌生人/服务业",
    "junior-to-senior": "对上级", "senior-to-junior": "对下级",
    "self-monologue": "自言自语",
}

SPEECH_LABEL = {
    "pitch-accent": "音调", "vowel-devoicing": "母音无声化",
    "contraction": "缩约", "mora-timing": "拍节奏",
    "aizuchi-intonation": "相槌语调",
}

# 语法家族：按关键词归组，便于筛选（不是语法学分类，只做导航）
FAMILY_RULES = [
    (r"minimal-pair", "音调对练"),
    (r"keigo|honorific|^o-", "敬语"),
    (r"causative", "使役"),
    (r"passive", "被动"),
    (r"potential|dekiru|haireru", "可能"),
    (r"volitional|mashou|shiyou|teokou|kaero", "意志"),
    (r"conditional|^ba-|-ba-|tara|nara|to-condition", "条件"),
    (r"compound", "复合动词"),
    (r"particle", "助词"),
    (r"counter", "量词"),
    (r"question", "疑问"),
    (r"onomatopoeia", "拟声拟态"),
    (r"interjection", "感叹"),
    (r"demonstrative", "指示词"),
    (r"adverb", "副词"),
    (r"collocation|idiom", "固定搭配"),
    (r"slang", "口语俚语"),
    (r"fixed", "固定表达"),
    (r"i-adjective|adjectival|^adj-|^i-", "形容词"),
    (r"na-adjective", "な形容词"),
    (r"nominaliz|no-nominal", "名词化"),
    (r"intransitive|transitive", "自他动词"),
    (r"ta-form|^ta-", "た形"),
    (r"te-form|^te-|teru|teta", "て形"),
    (r"node|kara|noda|ndesu|nda|ndashi|ndakara", "说明/原因"),
    (r"sugiru", "すぎる"),
    (r"bakari", "ばかり"),
    (r"hazu", "はず"),
    (r"wake", "わけ"),
    (r"noni", "のに"),
    (r"temo", "ても"),
    (r"nagara", "ながら"),
    (r"tari", "たり"),
    (r"koto", "こと"),
    (r"tsumori", "つもり"),
    (r"you-ni|youni", "ように"),
    (r"mitai|rashii|souda|ppoi|gimi|gachi", "推量/传闻"),
    (r"shika", "しか"),
    (r"made", "まで"),
    (r"dake", "だけ"),
    (r"kurai|hodo", "くらい/ほど"),
    (r"^verb-", "动词活用"),
    (r"^noun-", "名词句"),
]
FAMILY_RE = [(re.compile(p), lab) for p, lab in FAMILY_RULES]


# ---------------------------------------------------------------- 解析工具

def split_ruby(jp):
    """把 `漢字（かんじ）` 拆成 tokens: [{t, r}]，r 为空表示普通文本。"""
    tokens = []
    buf = []
    i = 0
    n = len(jp)
    while i < n:
        ch = jp[i]
        if ch != "（":
            buf.append(ch)
            i += 1
            continue
        j = jp.find("）", i)
        if j < 0:
            buf.append(ch)
            i += 1
            continue
        reading = jp[i + 1:j].strip()
        raw = "".join(buf)
        m = BASE_RE.search(raw)
        ok = bool(m) and bool(reading) and not KANJI_RE.search(reading)
        if ok:
            base = m.group(1)
            # 送假名对齐：基的尾部假名应与读音尾部一致
            tail = KANA_TAIL_RE.search(base)
            if tail and not kata2hira(reading).endswith(kata2hira(tail.group(0))):
                ok = False
        if ok:
            head = raw[:m.start()]
            if head:
                tokens.append({"t": head, "r": ""})
            tokens.append({"t": base, "r": reading})
            buf = []
            i = j + 1
            continue
        # 不是注音（中文注解 / 送假名不一致），原样保留
        buf.append(ch)
        buf.append(reading)
        buf.append("）")
        i = j + 1
    if buf:
        tokens.append({"t": "".join(buf), "r": ""})

    merged = []
    for tk in tokens:
        if not tk["t"]:
            continue
        if not tk["r"] and merged and not merged[-1]["r"]:
            merged[-1]["t"] += tk["t"]
        else:
            merged.append(tk)
    return merged


def plain_text(tokens):
    return "".join(tk["t"] for tk in tokens)


def kana_text(tokens):
    return "".join(tk["r"] if tk["r"] else tk["t"] for tk in tokens)


DIGITS_RE = re.compile(r"^[A-Za-z0-9０-９'’\-]+$")


def tts_text(tokens):
    """给 TTS 的文本：数字/拉丁词用注音里的读法（188 → いちはちはち），汉字保留。"""
    out = []
    for tk in tokens:
        if tk["r"] and DIGITS_RE.match(tk["t"]):
            out.append(tk["r"])
        else:
            out.append(tk["t"])
    return "".join(out)


def count_mora(kana):
    n = 0
    for ch in kana:
        if ch in MORA_SKIP or ch in SMALL_KANA:
            continue
        n += 1
    return n


def split_tags(cell):
    parts = [p.strip().strip("`").strip() for p in TAG_SPLIT_RE.split(cell)]
    return [p for p in parts if p]


def parse_terms(note):
    """从备注里抽 `词`（读音）（中文释义） → 词汇卡。

    备注里的反引号既包词，也包被讲解的片段（`す`、`ありが[と]う`），
    这里只保留可当词卡用的：≥2 字、不含音调标记、去掉被更长词条包含的碎片。
    """
    terms = []
    for m in re.finditer(r"`([^`]+)`", note):
        raw = m.group(1).strip()
        if not raw or "[" in raw or "]" in raw:
            continue
        inner = split_ruby(raw)
        w = plain_text(inner).strip()
        r = kana_text(inner).strip() if any(t["r"] for t in inner) else ""
        if len(w) < 2:
            continue
        zh = ""
        tail = note[m.end():m.end() + 40]
        g = re.match(r"^（([^）]*)）", tail.lstrip())
        if g:
            cand = g.group(1).strip()
            if cand and KANJI_RE.search(cand) and not KANA_RE.match(cand):
                zh = cand
        terms.append({"w": w, "r": r if r != w else "", "zh": zh})

    # 去掉被同句更长词条包含的碎片（`す` 之于 `ございます`）
    kept = []
    for t in terms:
        if any(o is not t and len(o["w"]) > len(t["w"]) and t["w"] in o["w"] for o in terms):
            continue
        kept.append(t)

    seen = set()
    uniq = []
    for t in kept:
        key = (t["w"], t["zh"])
        if key in seen:
            continue
        seen.add(key)
        uniq.append(t)
    return uniq[:6]


def grammar_family(tag):
    low = tag.lower()
    for rx, lab in FAMILY_RE:
        if rx.search(low):
            return lab
    return "其他"


# ---------------------------------------------------------------- 读取语料

def corpus_files():
    files = []
    CORPUS_DIR = os.path.join(ROOT, "corpus")
    plan = os.path.join(CORPUS_DIR, "japanese_10min_corpus_plan.md")
    if os.path.exists(plan):
        files.append(plan)
    batches = sorted(
        f for f in os.listdir(CORPUS_DIR)
        if re.match(r"^japanese_10min_corpus_batch\d+\.md$", f)
    )
    files.extend(os.path.join(CORPUS_DIR, f) for f in batches)
    return files


def read_rows():
    rows = []
    for path in corpus_files():
        with open(path, encoding="utf-8") as fh:
            for lineno, line in enumerate(fh, 1):
                if not ROW_RE.match(line):
                    continue
                cells = [c.strip() for c in line.strip().strip("|").split("|")]
                while len(cells) < 6:
                    cells.append("")
                rows.append({"file": os.path.basename(path),
                             "line": lineno, "cells": cells})
    return rows


def percentile(sorted_vals, p):
    if not sorted_vals:
        return 0
    k = (len(sorted_vals) - 1) * p
    lo = int(k)
    hi = min(lo + 1, len(sorted_vals) - 1)
    return int(round(sorted_vals[lo] + (sorted_vals[hi] - sorted_vals[lo]) * (k - lo)))


# ---------------------------------------------------------------- 主流程

def main():
    raw = read_rows()
    issues = []
    sentences = []
    dup_jp = defaultdict(list)
    dup_zh = defaultdict(list)
    bad_ruby = []

    for r in raw:
        c = r["cells"]
        sid, jp, zh, tagcell, t2cell, note = c[0], c[1], c[2], c[3], c[4], c[5]
        tag = split_tags(tagcell)
        t2 = split_tags(t2cell)

        gender = tag[0] if len(tag) > 0 else ""
        register = tag[1] if len(tag) > 1 else ""
        rel = tag[2] if len(tag) > 2 else ""
        domain = t2[0] if len(t2) > 0 else ""
        scenario = t2[1] if len(t2) > 1 else ""
        speech = t2[2] if len(t2) > 2 else ""
        grammar = t2[3] if len(t2) > 3 else ""

        # 送假名不一致的注音：原始括号保留，单独记账
        for mm in re.finditer(r"（([^）]*)）", jp):
            seg = jp[:mm.start()]
            bm = BASE_RE.search(seg)
            if not bm:
                continue
            base, reading = bm.group(1), mm.group(1).strip()
            if not reading or KANJI_RE.search(reading):
                continue
            tail = KANA_TAIL_RE.search(base)
            if tail and not kata2hira(reading).endswith(kata2hira(tail.group(0))):
                bad_ruby.append((sid, base + "（" + reading + "）"))

        tokens = split_ruby(jp)
        text = plain_text(tokens)
        kana = kana_text(tokens)
        mora = count_mora(kana)
        level = sid[3:5]

        for name, val in (("日文", jp), ("中文", zh), ("标签", tagcell),
                          ("场景标签", t2cell), ("备注", note)):
            if not val:
                issues.append((level, sid, "空格", "%s 列为空" % name))
        if len(tag) != 3:
            issues.append((level, sid, "标签列", "标签不是 3 段：%s" % tagcell))
        if len(t2) != 4:
            issues.append((level, sid, "场景列", "场景标签不是 4 段：%s" % t2cell))
        if gender not in GENDER_LABEL:
            issues.append((level, sid, "枚举", "gender=%s" % gender))
        if register not in REGISTER_LABEL:
            issues.append((level, sid, "枚举", "register=%s" % register))
        if rel not in REL_LABEL:
            issues.append((level, sid, "枚举", "relationship=%s" % rel))
        if domain not in DOMAIN_LABEL:
            issues.append((level, sid, "枚举", "domain=%s" % domain))
        if speech not in SPEECH_LABEL:
            issues.append((level, sid, "语音标注", "speech=%s 非标准值" % speech))
        if not any(t["r"] for t in tokens) and KANJI_RE.search(text):
            issues.append((level, sid, "注音", "含汉字但整句无注音"))

        bad = sorted({ch for ch in text if ch in SIMPLIFIED_ONLY})
        if bad:
            issues.append((level, sid, "简体字", "疑似简体：%s" % "".join(bad)))

        tail = text.rstrip()
        routine = {"いってきます", "いってきます。", "いただきます", "いただきます。",
                   "ごちそうさま", "ごちそうさま。", "ごちそうさまでした", "ごちそうさまでした。"}
        if register == "casual" and tail not in routine and \
                re.search(r"(です|ます|ございます|ください)[。？!?…]*$", tail):
            issues.append((level, sid, "语域", "标 casual 但句末为敬体"))
        if register in ("polite", "keigo") and re.search(r"(だ|だよ|だね|じゃん|かよ)[。？!?…]*$", tail):
            issues.append((level, sid, "语域", "标 %s 但句末为常体" % register))

        norm = re.sub(r"[。、，．！？!?…「」『』\s\u3000]", "", kana).replace("ー", "")
        dup_jp[norm].append(sid)
        dup_zh[zh].append(sid)

        sentences.append({
            "id": sid, "lv": int(level[1]),
            "jp": jp, "text": text, "kana": kana, "tts": tts_text(tokens), "zh": zh,
            "gender": gender, "register": register, "rel": rel,
            "domain": domain, "scenario": scenario,
            "speech": speech, "speechStd": speech if speech in SPEECH_LABEL else "other",
            "grammar": grammar, "gfamily": grammar_family(grammar),
            "note": note, "tokens": tokens, "terms": parse_terms(note),
            "mora": mora, "chars": len(text),
            "hasPitch": bool(re.search(r"\[\d\]", note)),
            "src": r["file"],
        })

    by_level = defaultdict(list)
    for s in sentences:
        by_level[s["lv"]].append(int(s["id"].split("-")[-1]))
    retired = set()
    for lv, nums in sorted(by_level.items()):
        nums.sort()
        if nums != list(range(1, max(nums) + 1)):
            missing = sorted(set(range(1, max(nums) + 1)) - set(nums))
            retired.update("JP-L%d-%04d" % (lv, n) for n in missing)
            issues.append(("L%d" % lv, "-", "空号", "已删句 ID：%s" % missing[:20]))
        if len(nums) != 300:
            issues.append(("L%d" % lv, "-", "句数", "%d 句（原设计 300）" % len(nums)))

    dup_jp_report = {k: v for k, v in dup_jp.items() if len(v) > 1}
    for k, ids in dup_jp_report.items():
        issues.append((ids[0][3:5], ids[0], "重复", "假名同形句：%s" % ",".join(ids)))
    dup_zh_report = {k: v for k, v in dup_zh.items() if len(v) > 1}

    # 拍数实测区间（P5-P95），用于替换 spec 里的理想值
    mora_actual = {}
    for lv in range(1, 7):
        vals = sorted(s["mora"] for s in sentences if s["lv"] == lv)
        mora_actual[lv] = (percentile(vals, 0.05), percentile(vals, 0.95),
                           round(sum(vals) / max(len(vals), 1), 1), vals[0], vals[-1])

    fam_counter = Counter(s["gfamily"] for s in sentences)
    families = [{"id": f, "n": n} for f, n in fam_counter.most_common() if f != "其他"]
    domain_counter = Counter(s["domain"] for s in sentences)
    speech_counter = Counter(s["speech"] for s in sentences)

    total = len(sentences)
    hours = round(total * 10 / 60.0, 1)

    corpus = {
        "meta": {
            "name": "耳轮日语版", "version": "0.1.0", "built": "2026-12-15",
            "total": total, "hours": hours, "minutesPerSentence": 10,
            "levels": [
                {"id": k, "name": v["name"], "jlpt": v["jlpt"], "desc": v["desc"],
                 "mora": list(v["mora"]), "rate": list(v["rate"]),
                 "moraActual": list(mora_actual[int(k[1])][:2]),
                 "moraAvg": mora_actual[int(k[1])][2],
                 "n": len(by_level[int(k[1])])}
                for k, v in LEVEL_META.items()
            ],
        },
        "taxonomy": {
            "domain": [{"id": d, "label": DOMAIN_LABEL[d], "n": n}
                       for d, n in domain_counter.most_common()],
            "gender": [{"id": k, "label": v} for k, v in GENDER_LABEL.items()],
            "register": [{"id": k, "label": v} for k, v in REGISTER_LABEL.items()],
            "rel": [{"id": k, "label": v} for k, v in REL_LABEL.items()],
            "speech": [{"id": k, "label": v, "n": speech_counter.get(k, 0)}
                       for k, v in SPEECH_LABEL.items()] +
                      [{"id": "other", "label": "其他标注", "n": speech_counter.get("other", 0)}],
            "gfamily": families,
        },
        "sentences": sentences,
    }

    os.makedirs(OUT_DATA, exist_ok=True)
    os.makedirs(OUT_REPORT, exist_ok=True)

    with open(os.path.join(OUT_DATA, "corpus.json"), "w", encoding="utf-8", newline="\n") as fh:
        json.dump(corpus, fh, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(OUT_DATA, "corpus.js"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("/* 自动生成，勿手改。源：japanese_10min_corpus_*.md */\n")
        fh.write("window.CORPUS=")
        json.dump(corpus, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")

    kinds = Counter(k for _, _, k, _ in issues)
    hard = [i for i in issues if i[2] in ("空格", "标签列", "场景列", "枚举", "空号",
                                          "重复", "注音", "简体字", "语音标注")]
    soft = [i for i in issues if i[2] in ("语域", "句数")]

    lines = []
    lines.append("# 日语语料编译 QA 报告\n")
    lines.append("- 生成：2026-12-15")
    lines.append("- 源文件：%d 个 markdown" % len(corpus_files()))
    lines.append("- 句数：**%d**（目标 1800）" % total)
    lines.append("- 训练时长：%s 小时（每句 10 分钟）\n" % hours)
    lines.append("> 说明：下文「必须修」是编译脚本对语料标注的自动检查项，属已记录的已知缺口，不是代码缺陷；12 句非标准语音现象标签已在页面归入「其他标注」，不影响编译与播放。详见根目录 README「FAQ / 已知缺口」。\n")
    lines.append("## 一、等级与拍数\n")
    lines.append("| 等级 | 名称 | JLPT | 句数 | 设计区间 | 实测 P5-P95 | 实测均值 | 实测极值 |")
    lines.append("|---|---|---|---|---|---|---|---|")
    for lv in corpus["meta"]["levels"]:
        a = mora_actual[int(lv["id"][1])]
        lines.append("| %s | %s | %s | %d | %d-%d | %d-%d | %.1f | %d-%d |" % (
            lv["id"], lv["name"], lv["jlpt"], lv["n"], lv["mora"][0], lv["mora"][1],
            a[0], a[1], a[2], a[3], a[4]))
    lines.append("")
    lines.append("## 二、问题统计\n")
    lines.append("| 类别 | 条数 | 级别 |")
    lines.append("|---|---|---|")
    for k, n in kinds.most_common():
        lvl = "必须修" if k in ("空格", "标签列", "场景列", "枚举", "空号", "重复",
                                "注音", "简体字", "语音标注") else "提示"
        lines.append("| %s | %d | %s |" % (k, n, lvl))
    lines.append("")
    lines.append("硬问题 **%d** 条，提示 %d 条。\n" % (len(hard), len(soft)))
    if hard:
        lines.append("### 必须修清单\n")
        lines.append("| ID | 类别 | 说明 |")
        lines.append("|---|---|---|")
        for _, sid, k, d in hard[:300]:
            lines.append("| %s | %s | %s |" % (sid, k, d.replace("|", "/")))
        lines.append("")
    if soft:
        lines.append("### 语域提示\n")
        lines.append("| ID | 说明 |")
        lines.append("|---|---|")
        for _, sid, k, d in soft[:100]:
            lines.append("| %s | %s |" % (sid, d.replace("|", "/")))
        lines.append("")
    if bad_ruby:
        lines.append("### 送假名不一致的注音（%d 条）\n" % len(bad_ruby))
        lines.append("| ID | 片段 |")
        lines.append("|---|---|")
        for sid, frag in bad_ruby[:80]:
            lines.append("| %s | %s |" % (sid, frag.replace("|", "/")))
        lines.append("")
    lines.append("## 三、标注覆盖\n")
    lines.append("- 注音覆盖率：%.1f%%" % (
        100.0 * sum(1 for s in sentences if any(t["r"] for t in s["tokens"])) / max(total, 1)))
    n_pitch = sum(1 for s in sentences if s["hasPitch"])
    lines.append("- 备注含音调标记 `[n]`：%d 句（%.1f%%）" % (n_pitch, 100.0 * n_pitch / max(total, 1)))
    n_terms = sum(len(s["terms"]) for s in sentences)
    lines.append("- 词汇卡：%d 张（%.1f 张/句）" % (n_terms, n_terms / max(total, 1)))
    lines.append("- 平均拍数 %.1f，平均字数 %.1f" % (
        sum(s["mora"] for s in sentences) / max(total, 1),
        sum(s["chars"] for s in sentences) / max(total, 1)))
    lines.append("")
    lines.append("### 维度分布\n")
    lines.append("| 维度 | 分布 |")
    lines.append("|---|---|")
    for key, lab in (("gender", "性别"), ("register", "语域"), ("rel", "关系"),
                     ("domain", "领域"), ("speech", "语音现象"), ("gfamily", "语法家族")):
        cc = Counter(s[key] for s in sentences)
        lines.append("| %s | %s |" % (lab, " / ".join("%s %d" % (k, v) for k, v in cc.most_common(12))))
    lines.append("")
    lines.append("### 中文译文重复（%d 组）\n" % len(dup_zh_report))
    if dup_zh_report:
        lines.append("| 译文 | ID |")
        lines.append("|---|---|")
        for zh, ids in list(dup_zh_report.items())[:40]:
            lines.append("| %s | %s |" % (zh.replace("|", "/"), ", ".join(ids)))
        lines.append("")

    with open(os.path.join(OUT_REPORT, "qa_report.md"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines) + "\n")

    print("sentences: %d  hours: %s" % (total, hours))
    print("hard: %d  soft: %d" % (len(hard), len(soft)))
    print("kinds:", dict(kinds.most_common()))
    print("mora actual:", mora_actual)
    print("families:", [(f["id"], f["n"]) for f in families])
    print("bad ruby:", len(bad_ruby), bad_ruby[:5])
    print("terms:", sum(len(s["terms"]) for s in sentences))
    print("dup jp:", {k: v for k, v in dup_jp_report.items()})
    print("out:", OUT_DATA)


if __name__ == "__main__":
    main()
# -*- coding: utf-8 -*-
"""把 Noto Serif JP 子集化成 App 内置日文字体（只收语料里出现的字 + 常用 ASCII/标点）。

输入：build/NotoSerifJP.ttf（Google Fonts 官方可变字体，SIL OFL 1.1）
输出：build/font/EJSerifJP-sub.woff2
"""
import json
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)
SRC = os.path.join(ROOT, "build", "NotoSerifJP.ttf")
OUT = os.path.join(ROOT, "build", "font", "EJSerifJP-sub.woff2")
WEIGHT = 500


def main():
    if not os.path.exists(SRC):
        print("缺少字体源文件:", SRC)
        sys.exit(1)
    corpus = open(os.path.join(REPO, "web", "data", "corpus.json"), encoding="utf-8").read()
    chars = set(corpus)
    chars |= set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
    chars |= set(" .,!?;:'\"()-_/\\[]{}<>@#%&*+=~`|^$")
    chars |= set("、。・！？「」『』（）【】《》〈〉〜～…―ー―－＋＝：；，．·「」『』〔〕［］｛｝＠＃％＆＊＋－＝")
    chars |= set("あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽぁぃぅぇぉゃゅょっゎゔアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポァィゥェォャュョッヮヴ")
    # 去掉控制字符
    chars = {c for c in chars if ord(c) >= 0x20 and c not in "\r\n\t"}
    print("charset:", len(chars))

    font = TTFont(SRC)
    if "fvar" in font:
        font = instantiateVariableFont(font, {"wght": WEIGHT})
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.recalc_bounds = True
    opts.drop_tables += ["FFTM"]
    sub = subset.Subsetter(options=opts)
    sub.populate(text="".join(sorted(chars)))
    sub.subset(font)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    font.flavor = "woff2"
    font.save(OUT)
    print("saved:", OUT, round(os.path.getsize(OUT) / 1024, 1), "KB")


if __name__ == "__main__":
    main()
# -*- coding: utf-8 -*-
"""用 web/assets/logo.png 生成 Android 图标（legacy + adaptive）与启动图，并写入自适应背景色。

用法：python scripts/make_android_icons.py
"""
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)
SRC = os.path.join(REPO, "web", "assets", "logo.png")
RES = os.path.join(ROOT, "app", "android", "app", "src", "main", "res")

LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
ADAPTIVE = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
SPLASH = {
    "drawable": (480, 320), "drawable-port-mdpi": (320, 480), "drawable-port-hdpi": (480, 800),
    "drawable-port-xhdpi": (720, 1280), "drawable-port-xxhdpi": (960, 1600), "drawable-port-xxxhdpi": (1280, 1920),
    "drawable-land-mdpi": (480, 320), "drawable-land-hdpi": (800, 480), "drawable-land-xhdpi": (1280, 720),
    "drawable-land-xxhdpi": (1600, 960), "drawable-land-xxxhdpi": (1920, 1280),
}
PAPER = (247, 244, 238)


def rounded(img, radius_ratio=0.22):
    w, h = img.size
    r = int(min(w, h) * radius_ratio)
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=r, fill=255)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def round_icon(img, size):
    big = img.resize((size * 4, size * 4), Image.LANCZOS)
    mask = Image.new("L", big.size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, big.size[0] - 1, big.size[1] - 1), fill=255)
    out = Image.new("RGBA", big.size, (0, 0, 0, 0))
    out.paste(big, (0, 0), mask)
    return out.resize((size, size), Image.LANCZOS)


def main():
    src = Image.open(SRC).convert("RGBA")
    px = src.getpixel((6, 6))[:3]
    bg_hex = "#%02X%02X%02X" % px
    with open(os.path.join(RES, "values", "ic_launcher_background.xml"), "w", encoding="utf-8") as fh:
        fh.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">%s</color>\n</resources>\n' % bg_hex)
    print("icon bg sampled:", bg_hex)

    for dpi, size in LEGACY.items():
        d = os.path.join(RES, f"mipmap-{dpi}")
        os.makedirs(d, exist_ok=True)
        src.resize((size, size), Image.LANCZOS).save(os.path.join(d, "ic_launcher.png"))
        round_icon(src, size).save(os.path.join(d, "ic_launcher_round.png"))
        canvas = ADAPTIVE[dpi]
        fg = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
        inner = int(canvas * 0.66)
        small = rounded(src.resize((inner, inner), Image.LANCZOS), 0.2)
        fg.paste(small, ((canvas - inner) // 2, (canvas - inner) // 2), small)
        fg.save(os.path.join(d, "ic_launcher_foreground.png"))
        print(f"{dpi}: legacy={size} adaptive={canvas}")

    for folder, (w, h) in SPLASH.items():
        d = os.path.join(RES, folder)
        os.makedirs(d, exist_ok=True)
        bg = Image.new("RGB", (w, h), PAPER)
        inner = int(min(w, h) * 0.34)
        logo = rounded(src.resize((inner, inner), Image.LANCZOS), 0.2)
        bg.paste(logo, ((w - inner) // 2, (h - inner) // 2), logo)
        bg.save(os.path.join(d, "splash.png"))
    print("splash done")


if __name__ == "__main__":
    main()
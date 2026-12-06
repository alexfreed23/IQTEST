"""Іконка IQ Test Pro: золотий напис IQ на темному тлі з дугою-шкалою."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
S = 256
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([8, 8, S - 8, S - 8], radius=52, fill="#1B1F2B", outline="#C9A227", width=8)
d.arc([40, 52, S - 40, S - 28], start=200, end=340, fill="#5D89D6", width=14)
d.arc([40, 52, S - 40, S - 28], start=200, end=290, fill="#E8C55B", width=14)
try:
    font = ImageFont.truetype("georgiab.ttf", 112)
except OSError:
    font = ImageFont.truetype("arialbd.ttf", 112)
bb = d.textbbox((0, 0), "IQ", font=font)
d.text(((S - (bb[2] - bb[0])) / 2 - bb[0], 150 - (bb[3] - bb[1]) / 2 - bb[1]), "IQ", font=font, fill="#E8C55B")
img.save(ROOT / "iqtest.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
img.save(ROOT / "packaging" / "icon_preview.png")
print("icon ->", ROOT / "iqtest.ico")

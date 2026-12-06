# -*- coding: utf-8 -*-
"""
generate_assets.py
Процедурно генерує зображення для завдань на просторове мислення
(матриці за принципом Равена). Кожне зображення містить сітку 3x3
з відсутньою коміркою (позначена "?") та рядок варіантів відповіді.

Запуск:  python generate_assets.py
Результат: файли .png у теці assets/
"""

import math
import os
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
os.makedirs(OUT_DIR, exist_ok=True)

# Кольори (узгоджені з темною темою застосунку)
BG = (23, 27, 36)
PANEL = (30, 35, 46)
INK = (232, 230, 223)
GOLD = (201, 162, 39)
BLUE = (78, 122, 199)
GRID_LINE = (60, 67, 82)
MUTED = (139, 147, 167)

CELL = 120
PAD = 14
GRID_SIZE = CELL * 3 + PAD * 4


def font(size, bold=False):
    # DejaVu (Linux або з matplotlib) чи Segoe UI / Arial (Windows) — усі з кирилицею
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    candidates = [os.path.join("/usr/share/fonts/truetype/dejavu", name)]
    try:
        import matplotlib
        candidates.append(os.path.join(os.path.dirname(matplotlib.__file__), "mpl-data", "fonts", "ttf", name))
    except ImportError:
        pass
    win = os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts")
    candidates += [os.path.join(win, "segoeuib.ttf" if bold else "segoeui.ttf"),
                   os.path.join(win, "arialbd.ttf" if bold else "arial.ttf")]
    for c in candidates:
        if os.path.exists(c):
            return ImageFont.truetype(c, size)
    raise RuntimeError("Не знайдено шрифту з кирилицею для генерації зображень")


def new_canvas(w, h):
    img = Image.new("RGB", (w, h), BG)
    return img, ImageDraw.Draw(img)


def cell_box(r, c, x0, y0):
    x = x0 + PAD + c * (CELL + PAD)
    y = y0 + PAD + r * (CELL + PAD)
    return x, y, x + CELL, y + CELL


def draw_panel(draw, box):
    draw.rounded_rectangle(box, radius=10, fill=PANEL, outline=GRID_LINE, width=2)


def draw_shape(draw, cx, cy, size, kind, fill, rotation=0, count=1, gap=18):
    """Малює одну або декілька копій фігури kind із заданим заповненням/поворотом."""
    positions = []
    if count == 1:
        positions = [(cx, cy)]
    else:
        total_w = (count - 1) * gap
        start = cx - total_w / 2
        positions = [(start + i * gap, cy) for i in range(count)]

    for (px, py) in positions:
        if kind == "circle":
            r = size / 2
            draw.ellipse([px - r, py - r, px + r, py + r], fill=fill, outline=INK, width=2)
        elif kind == "square":
            r = size / 2
            draw.rectangle([px - r, py - r, px + r, py + r], fill=fill, outline=INK, width=2)
        elif kind == "triangle":
            r = size / 2
            pts = [(px, py - r), (px - r, py + r), (px + r, py + r)]
            pts = rotate_points(pts, (px, py), rotation)
            draw.polygon(pts, fill=fill, outline=INK, width=2)
        elif kind == "arrow":
            draw_arrow(draw, px, py, size, rotation, fill)


def rotate_points(pts, center, angle_deg):
    a = math.radians(angle_deg)
    cx, cy = center
    out = []
    for x, y in pts:
        dx, dy = x - cx, y - cy
        nx = dx * math.cos(a) - dy * math.sin(a)
        ny = dx * math.sin(a) + dy * math.cos(a)
        out.append((cx + nx, cy + ny))
    return out


def draw_arrow(draw, cx, cy, size, angle_deg, fill):
    r = size / 2
    pts = [(cx, cy - r), (cx - r * 0.55, cy + r * 0.35), (cx, cy + r * 0.05), (cx + r * 0.55, cy + r * 0.35)]
    pts = rotate_points(pts, (cx, cy), angle_deg)
    draw.polygon(pts, fill=fill, outline=INK, width=2)


def label(draw, xy, text, size=22, color=INK, bold=True, anchor="mm"):
    draw.text(xy, text, font=font(size, bold), fill=color, anchor=anchor)


def build_puzzle(filename, title, grid_rule, option_rules, correct_index):
    """
    grid_rule(r, c) -> (kind, fill, rotation, count)  для комірок сітки (r,c у 0..2)
    комірка (2,2) НЕ малюється (це шукана комірка, позначена «?»)
    option_rules: список з 6 елементів (kind, fill, rotation, count) — варіанти відповіді
    correct_index: індекс (0..5) правильного варіанта у option_rules
    """
    # Сітка ліворуч, 6 варіантів — двома стовпцями праворуч (раніше варіанти в один рядок
    # не вміщались у ширину зображення: «А» та «Е» обрізались).
    opt_size = 100
    gap = 16
    label_h = 26
    opts_w = 2 * opt_size + gap
    W = 20 + GRID_SIZE + 36 + opts_w + 20
    H = 20 + GRID_SIZE + 52
    img, draw = new_canvas(W, H)

    x0, y0 = 20, 20
    grid_box = (x0, y0, x0 + GRID_SIZE, y0 + GRID_SIZE)
    draw_panel(draw, grid_box)

    for r in range(3):
        for c in range(3):
            box = cell_box(r, c, x0, y0)
            if r == 2 and c == 2:
                draw.rounded_rectangle(box, radius=8, fill=(20, 23, 30), outline=GOLD, width=2)
                cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
                label(draw, (cx, cy), "?", size=48, color=GOLD)
                continue
            draw.rounded_rectangle(box, radius=8, fill=(38, 43, 55), outline=GRID_LINE, width=1)
            cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
            kind, fill, rot, cnt = grid_rule(r, c)
            draw_shape(draw, cx, cy, 46, kind, fill, rotation=rot, count=cnt, gap=26)

    label(draw, (W / 2, y0 + GRID_SIZE + 28), title, size=17, color=MUTED, bold=False)

    # Варіанти відповіді: 3 рядки × 2 стовпці
    ox0 = x0 + GRID_SIZE + 36
    row_h = opt_size + label_h
    oy0 = y0 + (GRID_SIZE - 3 * row_h + 10) / 2
    letters = "АБВГДЕ"
    for i, (kind, fill, rot, cnt) in enumerate(option_rules):
        ox = ox0 + (i % 2) * (opt_size + gap)
        oy = oy0 + (i // 2) * row_h
        box = (ox, oy, ox + opt_size, oy + opt_size)
        draw.rounded_rectangle(box, radius=8, fill=(38, 43, 55), outline=GRID_LINE, width=1)
        cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
        draw_shape(draw, cx, cy, 34, kind, fill, rotation=rot, count=cnt, gap=20)
        label(draw, ((box[0] + box[2]) / 2, box[3] + 13), letters[i], size=16, color=GOLD)

    path = os.path.join(OUT_DIR, filename)
    img.save(path)
    print("saved", path, "correct:", letters[correct_index])
    return path


# ---------------------------------------------------------------------------
# Пазл 1: прогресія КІЛЬКОСТІ фігур (кіл). Кількість = r + c + 1
def rule1(r, c):
    return ("circle", BLUE, 0, r + c + 1)


opts1 = [
    ("circle", BLUE, 0, 3),
    ("circle", BLUE, 0, 4),
    ("circle", BLUE, 0, 6),
    ("circle", BLUE, 0, 5),   # correct: r+c+1 = 2+2+1 = 5
    ("circle", BLUE, 0, 2),
    ("circle", BLUE, 0, 7),
]
build_puzzle("puzzle_1_count.png", "Визначте закономірність і оберіть відсутню комірку",
             rule1, opts1, correct_index=3)

# ---------------------------------------------------------------------------
# Пазл 2: прогресія ПОВОРОТУ стрілки. Поворот = (r*3+c)*45 % 360
def rule2(r, c):
    return ("arrow", GOLD, (r * 3 + c) * 45 % 360, 1)


opts2 = [
    ("arrow", GOLD, 45, 1),
    ("arrow", GOLD, 90, 1),
    ("arrow", GOLD, 0, 1),     # correct: (2*3+2)*45 %360 = 360%360 = 0
    ("arrow", GOLD, 180, 1),
    ("arrow", GOLD, 270, 1),
    ("arrow", GOLD, 135, 1),
]
build_puzzle("puzzle_2_rotation.png", "Визначте закономірність повороту та оберіть відсутню комірку",
             rule2, opts2, correct_index=2)

# ---------------------------------------------------------------------------
# Пазл 3: фігура залежить від стовпця, заповнення (тон) — від рядка
SHAPES3 = ["circle", "square", "triangle"]
FILLS3 = [(90, 96, 110), (150, 110, 40), GOLD]  # світлий/середній/темний-акцент по рядку


def rule3(r, c):
    return (SHAPES3[c], FILLS3[r], 0, 1)


opts3 = [
    ("triangle", FILLS3[0], 0, 1),
    ("circle", GOLD, 0, 1),
    ("square", GOLD, 0, 1),
    ("triangle", FILLS3[1], 0, 1),
    ("triangle", GOLD, 0, 1),   # correct: c=2 -> triangle, r=2 -> GOLD
    ("square", FILLS3[1], 0, 1),
]
build_puzzle("puzzle_3_shape_shade.png", "Визначте закономірність форми та тону, оберіть відсутню комірку",
             rule3, opts3, correct_index=4)

# ---------------------------------------------------------------------------
# Пазл 4: розмір/кількість квадратів зростає по рядку (r+1 штук), тон - по стовпцю
FILLS4 = [(90, 96, 110), BLUE, GOLD]


def rule4(r, c):
    return ("square", FILLS4[c], 0, r + 1)


opts4 = [
    ("square", GOLD, 0, 2),
    ("square", GOLD, 0, 1),
    ("square", BLUE, 0, 3),
    ("square", GOLD, 0, 4),
    ("square", GOLD, 0, 3),   # correct: r=2 -> 3 шт, c=2 -> GOLD
    ("square", FILLS4[0], 0, 3),
]
build_puzzle("puzzle_4_size_progression.png", "Визначте закономірність кількості та кольору, оберіть відсутню комірку",
             rule4, opts4, correct_index=4)

print("Готово. Усі зображення збережено у:", OUT_DIR)

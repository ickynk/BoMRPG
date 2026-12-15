"""Makes the placeholder art the game needs beyond the character templates.

Run from the repo folder:  python3 tools/make_art.py

It writes:
  assets/tiles/tileset.png         map tiles, 32 x 32 each, 8 per row
  assets/tiles/tileset_guide.png   the same tiles at 3x with their numbers
  assets/characters/townsfolk/*    recolored walk sheets for townspeople
  assets/fx/glow.png, book.png     light and book used in the vision scene
  assets/enemies/*.png             enemy battle sprites (128 x 64: idle, hurt)

Running it again OVERWRITES those files. If you have drawn your own tileset,
do not run this script (or move your file somewhere safe first).
Needs Pillow:  pip install pillow
"""
import os
import random
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = 32
COLS = 8

OUT = (30, 25, 25)


def tile():
    return Image.new("RGBA", (T, T), (0, 0, 0, 0))


def noise(img, base, spread, rng, box=None):
    x0, y0, x1, y1 = box or (0, 0, T, T)
    px = img.load()
    for y in range(y0, y1):
        for x in range(x0, x1):
            d = rng.randint(-spread, spread)
            px[x, y] = tuple(max(0, min(255, c + d)) for c in base) + (255,)


def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)


# ---------- base surfaces ----------

def floor_plaster(rng):
    im = tile()
    base = (200, 176, 140)
    noise(im, base, 6, rng)
    d = ImageDraw.Draw(im)
    for y in (0, 16):
        d.line([(0, y), (31, y)], fill=shade(base, 0.85))
    for x in (0, 16):
        d.line([(x, 0), (x, 31)], fill=shade(base, 0.88))
    return im


def wall_face(rng, window=False, shelf=False):
    im = tile()
    base = (176, 140, 98)
    noise(im, base, 7, rng)
    d = ImageDraw.Draw(im)
    for i, y in enumerate(range(0, 32, 8)):
        d.line([(0, y), (31, y)], fill=shade(base, 0.75))
        off = 0 if i % 2 == 0 else 8
        for x in range(off, 32, 16):
            d.line([(x, y), (x, y + 7)], fill=shade(base, 0.75))
    d.rectangle([0, 28, 31, 31], fill=shade(base, 0.6))  # baseboard shadow
    if window:
        d.rectangle([9, 6, 22, 20], fill=(60, 50, 40))
        d.rectangle([10, 7, 21, 19], fill=(150, 200, 230))
        d.line([(15, 7), (15, 19)], fill=(90, 70, 50))
        d.line([(10, 13), (21, 13)], fill=(90, 70, 50))
    if shelf:
        d.rectangle([3, 8, 28, 10], fill=(110, 75, 45))
        d.rectangle([3, 20, 28, 22], fill=(110, 75, 45))
        for x in range(5, 27, 5):
            d.rectangle([x, 3, x + 3, 7], fill=(225, 210, 170))
            d.line([(x, 5), (x + 3, 5)], fill=(150, 110, 60))
            d.rectangle([x, 15, x + 3, 19], fill=(215, 200, 160))
    return im


def wall_top(rng):
    im = tile()
    noise(im, (92, 66, 44), 5, rng)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 31, 31], outline=(70, 50, 34))
    return im


def void(rng):
    im = tile()
    ImageDraw.Draw(im).rectangle([0, 0, 31, 31], fill=(12, 10, 10))
    return im


def rug(rng):
    im = floor_plaster(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 31, 31], fill=(150, 50, 40))
    d.rectangle([3, 3, 28, 28], outline=(220, 170, 70))
    d.rectangle([8, 8, 23, 23], outline=(220, 170, 70))
    d.rectangle([13, 13, 18, 18], fill=(40, 60, 110))
    return im


def bed(rng, top):
    im = floor_plaster(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([2, 0 if not top else 2, 29, 31 if top else 28], fill=(120, 85, 55), outline=OUT)
    if top:
        d.rectangle([5, 5, 26, 16], fill=(235, 228, 210), outline=(170, 160, 140))
        d.rectangle([4, 20, 27, 31], fill=(70, 100, 140))
    else:
        d.rectangle([4, 0, 27, 24], fill=(70, 100, 140))
        d.line([(4, 12), (27, 12)], fill=(55, 80, 115))
    return im


def table(rng):
    im = floor_plaster(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([2, 6, 29, 24], fill=(130, 90, 55), outline=OUT)
    d.line([(3, 12), (28, 12)], fill=(110, 75, 45))
    d.line([(3, 18), (28, 18)], fill=(110, 75, 45))
    d.rectangle([4, 25, 7, 29], fill=(100, 65, 40))
    d.rectangle([24, 25, 27, 29], fill=(100, 65, 40))
    d.ellipse([12, 8, 19, 13], fill=(230, 220, 200), outline=OUT)  # bread bowl
    return im


def jar(rng, under=None):
    im = under(rng) if under else floor_plaster(rng)
    d = ImageDraw.Draw(im)
    d.ellipse([8, 8, 24, 29], fill=(176, 96, 56), outline=OUT)
    d.rectangle([12, 4, 20, 10], fill=(160, 85, 50), outline=OUT)
    d.line([(10, 16), (22, 16)], fill=(120, 60, 35))
    return im


def door_int(rng):
    im = floor_plaster(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 31, 31], fill=(60, 45, 35))
    d.rectangle([0, 24, 31, 31], fill=(150, 130, 100))
    return im


def cobble(rng):
    im = tile()
    noise(im, (150, 140, 125), 6, rng)
    d = ImageDraw.Draw(im)
    for y in range(0, 32, 8):
        off = rng.randint(0, 7)
        for x in range(-8 + off, 32, 10):
            d.rectangle([x + 1, y + 1, x + 8, y + 6], fill=shade((165, 155, 138), rng.uniform(0.9, 1.08)))
    return im


def dirt(rng):
    im = tile()
    noise(im, (196, 170, 120), 8, rng)
    px = im.load()
    for _ in range(6):
        x, y = rng.randint(0, 31), rng.randint(0, 31)
        px[x, y] = (150, 125, 90, 255)
    return im


def grass(rng):
    im = tile()
    noise(im, (120, 140, 70), 10, rng)
    px = im.load()
    for _ in range(14):
        x, y = rng.randint(0, 31), rng.randint(1, 31)
        px[x, y] = (90, 115, 50, 255)
        px[x, y - 1] = (100, 128, 55, 255)
    return im


def bldg_wall(rng, window=False, door=False):
    im = tile()
    base = (220, 205, 170)
    noise(im, base, 6, rng)
    d = ImageDraw.Draw(im)
    for i, y in enumerate(range(0, 32, 10)):
        d.line([(0, y), (31, y)], fill=shade(base, 0.8))
        off = 0 if i % 2 == 0 else 10
        for x in range(off, 32, 20):
            d.line([(x, y), (x, y + 9)], fill=shade(base, 0.8))
    if window:
        d.rectangle([10, 6, 21, 18], fill=(40, 32, 28))
        d.rectangle([9, 18, 22, 20], fill=(180, 165, 130))
    if door:
        d.rectangle([7, 4, 24, 31], fill=(110, 70, 40), outline=OUT)
        d.line([(15, 5), (15, 31)], fill=(85, 55, 30))
        d.point((20, 18), fill=(220, 190, 80))
    return im


def roof(rng):
    im = tile()
    base = (232, 220, 190)
    noise(im, base, 4, rng)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 28, 31, 31], fill=(190, 172, 135))  # parapet edge
    return im


def stall(rng):
    im = cobble(rng)
    d = ImageDraw.Draw(im)
    for i in range(0, 32, 8):
        d.rectangle([i, 0, i + 3, 14], fill=(200, 60, 50))
        d.rectangle([i + 4, 0, i + 7, 14], fill=(240, 230, 200))
    d.rectangle([2, 15, 29, 27], fill=(130, 90, 55), outline=OUT)
    for x in (5, 13, 21):
        d.ellipse([x, 17, x + 6, 23], fill=rng.choice([(220, 150, 40), (120, 160, 60), (160, 60, 120)]))
    return im


def well(rng):
    im = cobble(rng)
    d = ImageDraw.Draw(im)
    d.ellipse([3, 5, 28, 30], fill=(150, 145, 140), outline=OUT)
    d.ellipse([8, 10, 23, 25], fill=(40, 70, 110), outline=(90, 90, 90))
    d.ellipse([12, 14, 17, 18], fill=(90, 130, 180))
    return im


def tree(rng, under):
    im = under(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([14, 20, 18, 31], fill=(100, 70, 45))
    d.ellipse([3, 1, 28, 24], fill=(100, 125, 80), outline=(60, 80, 45))
    for _ in range(10):
        x, y = rng.randint(7, 24), rng.randint(5, 19)
        d.point((x, y), fill=(140, 160, 110))
    return im


def crates(rng):
    im = cobble(rng)
    d = ImageDraw.Draw(im)
    for (x0, y0) in ((2, 12), (16, 12), (9, 1)):
        d.rectangle([x0, y0, x0 + 13, y0 + 13], fill=(160, 115, 70), outline=OUT)
        d.line([(x0, y0), (x0 + 13, y0 + 13)], fill=(120, 85, 50))
    return im


def city_wall(rng):
    im = tile()
    base = (190, 175, 140)
    noise(im, base, 6, rng)
    d = ImageDraw.Draw(im)
    for i, y in enumerate(range(0, 32, 16)):
        d.line([(0, y), (31, y)], fill=shade(base, 0.7))
        off = 0 if i % 2 == 0 else 12
        for x in range(off, 32, 24):
            d.line([(x, y), (x, y + 15)], fill=shade(base, 0.7))
    return im


def gate(rng):
    im = city_wall(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([2, 2, 29, 31], fill=(95, 60, 35), outline=OUT)
    for x in range(6, 29, 6):
        d.line([(x, 3), (x, 31)], fill=(70, 45, 25))
    d.line([(3, 12), (28, 12)], fill=(50, 50, 50))
    d.line([(3, 24), (28, 24)], fill=(50, 50, 50))
    return im


def big_rock(rng):
    im = grass(rng)
    d = ImageDraw.Draw(im)
    d.polygon([(2, 30), (5, 9), (14, 3), (25, 6), (30, 18), (29, 30)], fill=(140, 132, 120), outline=OUT)
    d.line([(8, 14), (16, 9)], fill=(175, 168, 155))
    d.line([(18, 18), (25, 22)], fill=(110, 104, 95))
    return im


def hearth(rng):
    im = wall_face(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([4, 10, 27, 31], fill=(110, 100, 95), outline=OUT)
    d.rectangle([9, 17, 22, 31], fill=(30, 22, 18))
    d.polygon([(11, 31), (15, 21), (17, 26), (20, 31)], fill=(240, 140, 40))
    d.polygon([(13, 31), (16, 25), (18, 31)], fill=(255, 220, 90))
    return im


def bush(rng):
    im = grass(rng)
    d = ImageDraw.Draw(im)
    d.ellipse([4, 8, 28, 30], fill=(80, 110, 60), outline=(50, 75, 40))
    return im


def path(rng):
    im = dirt(rng)
    d = ImageDraw.Draw(im)
    for _ in range(4):
        x, y = rng.randint(2, 26), rng.randint(2, 26)
        d.ellipse([x, y, x + 4, y + 3], fill=(170, 160, 140))
    return im


def plant_pot(rng):
    im = floor_plaster(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([10, 18, 21, 29], fill=(176, 96, 56), outline=OUT)
    d.ellipse([6, 3, 25, 20], fill=(90, 130, 70), outline=(55, 85, 45))
    return im


def bench(rng):
    im = cobble(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([2, 12, 29, 19], fill=(140, 100, 60), outline=OUT)
    d.rectangle([4, 20, 7, 27], fill=(100, 70, 40))
    d.rectangle([24, 20, 27, 27], fill=(100, 70, 40))
    return im


def wall_shadow_floor(rng):
    im = floor_plaster(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 31, 4], fill=(170, 148, 115))
    return im



# ---------- part 2: packing, wilderness and camp ----------

def tent_bundle(rng):
    im = floor_plaster(rng)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([3, 10, 28, 27], radius=6, fill=(150, 110, 70), outline=OUT)
    for x in (9, 16, 23):
        d.line([(x, 10), (x, 27)], fill=(110, 75, 45))
    d.line([(3, 18), (28, 18)], fill=(200, 170, 120))
    return im


def chest(rng):
    im = floor_plaster(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([4, 10, 27, 27], fill=(120, 75, 40), outline=OUT)
    d.rectangle([4, 10, 27, 15], fill=(140, 90, 50), outline=OUT)
    for x, c in ((8, (240, 200, 60)), (14, (210, 210, 220)), (20, (240, 200, 60))):
        d.ellipse([x, 5, x + 5, 10], fill=c, outline=(120, 90, 20))
    d.rectangle([14, 16, 17, 20], fill=(220, 190, 80))
    return im


def sand(rng):
    im = tile()
    noise(im, (214, 190, 140), 6, rng)
    d = ImageDraw.Draw(im)
    for _ in range(2):
        y = rng.randint(4, 28)
        x = rng.randint(0, 16)
        d.arc([x, y, x + 14, y + 6], 200, 340, fill=(190, 165, 115))
    return im


def desert_rock(rng):
    im = sand(rng)
    d = ImageDraw.Draw(im)
    d.polygon([(3, 29), (6, 14), (13, 8), (24, 10), (29, 20), (28, 29)], fill=(165, 140, 110), outline=OUT)
    d.line([(9, 16), (15, 12)], fill=(195, 175, 145))
    return im


def palm(rng):
    im = sand(rng)
    d = ImageDraw.Draw(im)
    d.line([(16, 31), (15, 12)], fill=(120, 85, 50), width=3)
    for (x1, y1) in ((2, 12), (30, 12), (6, 2), (26, 3), (16, 0)):
        d.line([(16, 10), (x1, y1)], fill=(70, 120, 55), width=3)
    d.ellipse([12, 7, 20, 14], fill=(90, 140, 60))
    return im


def shrub(rng):
    im = sand(rng)
    d = ImageDraw.Draw(im)
    for _ in range(5):
        x, y = rng.randint(6, 20), rng.randint(10, 20)
        d.ellipse([x, y, x + 9, y + 8], fill=(120, 130, 70), outline=(85, 95, 50))
    return im


def tent_part(rng, part):
    im = sand(rng)
    d = ImageDraw.Draw(im)
    cloth, dark = (165, 120, 80), (120, 85, 55)
    if part == "tl":
        d.polygon([(31, 4), (31, 31), (4, 31)], fill=cloth, outline=OUT)
        d.line([(31, 4), (12, 31)], fill=dark)
    elif part == "tr":
        d.polygon([(0, 4), (27, 31), (0, 31)], fill=cloth, outline=OUT)
        d.line([(0, 4), (19, 31)], fill=dark)
    elif part == "bl":
        d.rectangle([4, 0, 31, 26], fill=cloth, outline=OUT)
        d.polygon([(22, 0), (31, 0), (31, 26), (18, 26)], fill=(60, 40, 30))
    else:
        d.rectangle([0, 0, 27, 26], fill=cloth, outline=OUT)
        d.polygon([(0, 0), (9, 0), (13, 26), (0, 26)], fill=(60, 40, 30))
    return im


def water(rng):
    im = tile()
    noise(im, (60, 110, 160), 6, rng)
    d = ImageDraw.Draw(im)
    for _ in range(3):
        x, y = rng.randint(0, 24), rng.randint(2, 28)
        d.line([(x, y), (x + 6, y)], fill=(150, 190, 220))
    return im


def altar(rng):
    im = sand(rng)
    d = ImageDraw.Draw(im)
    for (x, y) in ((4, 18), (13, 18), (22, 18), (8, 10), (17, 10), (12, 3)):
        d.rounded_rectangle([x, y, x + 8, y + 8], radius=2, fill=(160, 150, 135), outline=OUT)
    return im


def campfire(rng):
    im = sand(rng)
    d = ImageDraw.Draw(im)
    for a in range(0, 360, 45):
        import math
        x = 16 + int(11 * math.cos(math.radians(a)))
        y = 20 + int(7 * math.sin(math.radians(a)))
        d.ellipse([x - 3, y - 2, x + 3, y + 2], fill=(130, 125, 115), outline=OUT)
    d.polygon([(10, 22), (16, 6), (22, 22)], fill=(240, 140, 40))
    d.polygon([(13, 22), (16, 12), (19, 22)], fill=(255, 220, 90))
    return im


def spring(rng):
    im = sand(rng)
    d = ImageDraw.Draw(im)
    d.ellipse([3, 6, 28, 28], fill=(60, 110, 160), outline=(120, 110, 90))
    d.line([(10, 15), (18, 15)], fill=(150, 190, 220))
    return im


def cliff(rng):
    im = sand(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 31, 26], fill=(150, 128, 100))
    for _ in range(5):
        x, y = rng.randint(0, 26), rng.randint(0, 22)
        d.line([(x, y), (x + rng.randint(3, 8), y + rng.randint(-2, 2))], fill=(120, 100, 78))
    d.line([(0, 26), (31, 26)], fill=OUT)
    return im


def cave_mouth(rng):
    im = cliff(rng)
    d = ImageDraw.Draw(im)
    d.pieslice([4, 6, 28, 46], 180, 360, fill=(28, 22, 20), outline=OUT)
    d.rectangle([4, 26, 28, 31], fill=(28, 22, 20))
    return im


def field(rng):
    im = tile()
    noise(im, (176, 160, 90), 6, rng)
    d = ImageDraw.Draw(im)
    for y in (4, 12, 20, 28):
        d.line([(0, y), (31, y)], fill=(140, 120, 60))
        for x in range(1, 32, 4):
            d.line([(x, y - 3), (x, y)], fill=(210, 190, 110))
    return im


def marble(rng):
    im = tile()
    for y in range(2):
        for x in range(2):
            c = (222, 214, 198) if (x + y) % 2 == 0 else (180, 168, 150)
            ImageDraw.Draw(im).rectangle([x * 16, y * 16, x * 16 + 15, y * 16 + 15], fill=c)
    return im


def pillar(rng):
    im = marble(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([8, 0, 23, 29], fill=(232, 226, 210), outline=OUT)
    d.line([(12, 2), (12, 27)], fill=(200, 192, 176))
    d.line([(19, 2), (19, 27)], fill=(200, 192, 176))
    d.rectangle([5, 26, 26, 31], fill=(210, 200, 182), outline=OUT)
    return im


def stone_step(rng, blood=False):
    im = cobble(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([2, 6, 29, 25], fill=(172, 164, 150), outline=OUT)
    d.line([(3, 7), (28, 7)], fill=(205, 198, 186))
    d.line([(3, 24), (28, 24)], fill=(130, 124, 114))
    if blood:
        d.polygon([(14, 7), (18, 7), (19, 16), (17, 25), (15, 31), (13, 25), (13, 15)], fill=(110, 12, 14))
        d.line([(15, 8), (15, 22)], fill=(150, 25, 25))
    return im


def ore_vein(rng):
    im = cliff(rng)
    d = ImageDraw.Draw(im)
    for _ in range(9):
        x, y = rng.randint(3, 26), rng.randint(3, 21)
        col = rng.choice([(214, 170, 60), (190, 110, 60), (230, 210, 120)])
        d.polygon([(x, y), (x + 3, y + 1), (x + 2, y + 4), (x - 1, y + 3)], fill=col, outline=(90, 60, 30))
    return im


def forge(rng):
    im = sand(rng)
    d = ImageDraw.Draw(im)
    # a stone furnace with fire in its mouth, and a leather bellows beside it
    d.rounded_rectangle([3, 6, 24, 29], radius=4, fill=(140, 132, 120), outline=OUT)
    for (x, y) in ((6, 10), (14, 9), (8, 17), (17, 16)):
        d.line([(x, y), (x + 5, y)], fill=(110, 104, 96))
    d.ellipse([8, 18, 19, 28], fill=(40, 25, 20), outline=OUT)
    d.polygon([(10, 27), (13, 19), (17, 27)], fill=(240, 140, 40))
    d.polygon([(12, 27), (13, 22), (15, 27)], fill=(255, 220, 90))
    d.polygon([(24, 22), (31, 18), (31, 29), (24, 26)], fill=(150, 100, 60), outline=OUT)
    return im


def deck(rng):
    im = tile()
    noise(im, (150, 108, 68), 6, rng)
    d = ImageDraw.Draw(im)
    for y in (7, 15, 23, 31):
        d.line([(0, y), (31, y)], fill=(105, 72, 42))
    for (x, y) in ((6, 3), (22, 11), (12, 19), (27, 27)):
        d.point((x, y), fill=(80, 55, 30))
    return im


def rail(rng):
    im = deck(rng)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 10, 31, 21], fill=(110, 75, 42), outline=OUT)
    d.line([(1, 12), (30, 12)], fill=(160, 118, 75))
    return im


def mast_base(rng):
    im = deck(rng)
    d = ImageDraw.Draw(im)
    d.ellipse([8, 8, 24, 24], fill=(95, 64, 36), outline=OUT)
    d.ellipse([12, 11, 18, 16], fill=(130, 92, 55))
    for a, b in (((4, 4), (9, 9)), ((28, 4), (23, 9)), ((4, 28), (9, 23)), ((28, 28), (23, 23))):
        d.line([a, b], fill=(70, 50, 30))
    return im


def open_sea(rng):
    im = tile()
    noise(im, (45, 90, 145), 6, rng)
    d = ImageDraw.Draw(im)
    for _ in range(2):
        x, y = rng.randint(0, 22), rng.randint(3, 27)
        d.arc([x, y, x + 9, y + 5], 200, 340, fill=(140, 180, 215))
    return im


def reef(rng):
    im = open_sea(rng)
    d = ImageDraw.Draw(im)
    d.polygon([(4, 26), (8, 12), (16, 7), (25, 11), (28, 26)], fill=(110, 105, 95), outline=OUT)
    d.line([(3, 27), (29, 27)], fill=(220, 235, 245), width=2)
    return im


TILES = [
    # index: (name, drawer)  -- keep this order; data/tiles.json uses these numbers
    ("void", void),                      # 0
    ("floor", floor_plaster),            # 1
    ("wall_face", wall_face),            # 2
    ("wall_top", wall_top),              # 3
    ("rug", rug),                        # 4
    ("bed_top", lambda r: bed(r, True)), # 5
    ("bed_bottom", lambda r: bed(r, False)),  # 6
    ("table", table),                    # 7
    ("jar", jar),                        # 8
    ("door_inside", door_int),           # 9
    ("cobble", cobble),                  # 10
    ("dirt", dirt),                      # 11
    ("bldg_wall", bldg_wall),            # 12
    ("roof", roof),                      # 13
    ("stall", stall),                    # 14
    ("well", well),                      # 15
    ("olive_tree", lambda r: tree(r, cobble)),  # 16
    ("bldg_window", lambda r: bldg_wall(r, window=True)),  # 17
    ("crates", crates),                  # 18
    ("city_wall", city_wall),            # 19
    ("gate", gate),                      # 20
    ("grass", grass),                    # 21
    ("big_rock", big_rock),              # 22
    ("bldg_door", lambda r: bldg_wall(r, door=True)),  # 23
    ("wall_shelf", lambda r: wall_face(r, shelf=True)),  # 24
    ("hearth", hearth),                  # 25
    ("bush", bush),                      # 26
    ("path", path),                      # 27
    ("plant_pot", plant_pot),            # 28
    ("bench", bench),                    # 29
    ("wall_window", lambda r: wall_face(r, window=True)),  # 30
    ("hill_tree", lambda r: tree(r, grass)),  # 31
    ("floor_shadow", wall_shadow_floor), # 32
    ("street_jar", lambda r: jar(r, cobble)),  # 33
    ("tent_bundle", tent_bundle),        # 34
    ("chest_gold", chest),               # 35
    ("desert_rock", desert_rock),        # 36
    ("sand", sand),                      # 37
    ("palm", palm),                      # 38
    ("shrub", shrub),                    # 39
    ("tent_tl", lambda r: tent_part(r, "tl")),  # 40
    ("tent_tr", lambda r: tent_part(r, "tr")),  # 41
    ("water", water),                    # 42
    ("altar", altar),                    # 43
    ("campfire", campfire),              # 44
    ("spring", spring),                  # 45
    ("tent_bl", lambda r: tent_part(r, "bl")),  # 46
    ("tent_br", lambda r: tent_part(r, "br")),  # 47
    ("cliff", cliff),                    # 48
    ("cave_mouth", cave_mouth),          # 49
    ("field", field),                    # 50
    ("marble", marble),                  # 51
    ("pillar", pillar),                  # 52
    ("step", stone_step),                # 53
    ("step_blood", lambda r: stone_step(r, True)),  # 54
    ("ore_vein", ore_vein),              # 55
    ("forge", forge),                    # 56
    ("deck", deck),                      # 57
    ("rail", rail),                      # 58
    ("mast", mast_base),                 # 59
    ("open_sea", open_sea),              # 60
    ("reef", reef),                      # 61
]


def make_tileset():
    rows = (len(TILES) + COLS - 1) // COLS
    sheet = Image.new("RGBA", (COLS * T, rows * T), (0, 0, 0, 0))
    for i, (name, fn) in enumerate(TILES):
        rng = random.Random(1000 + i)
        sheet.paste(fn(rng), ((i % COLS) * T, (i // COLS) * T))
    sheet.save(os.path.join(ROOT, "assets/tiles/tileset.png"))

    # guide: 3x with numbers and names
    S = 3
    g = sheet.resize((sheet.width * S, sheet.height * S), Image.NEAREST)
    d = ImageDraw.Draw(g)
    font = ImageFont.load_default()
    for i, (name, _) in enumerate(TILES):
        x, y = (i % COLS) * T * S, (i // COLS) * T * S
        d.rectangle([x, y, x + T * S - 1, y + T * S - 1], outline=(255, 0, 255))
        d.rectangle([x + 1, y + 1, x + 60, y + 12], fill=(0, 0, 0))
        d.text((x + 3, y + 1), f"{i} {name}"[:11], fill=(255, 255, 255), font=font)
    g.save(os.path.join(ROOT, "assets/tiles/tileset_guide.png"))


# ---------- townsfolk: recolor Nephi's walk template ----------
ROBE, HAIR, SKIN, BELT = (70, 110, 170), (60, 40, 25), (196, 150, 110), (200, 170, 90)
TOWNSFOLK = {
    "townsman": {ROBE: (140, 106, 70), HAIR: (42, 30, 20), BELT: (200, 180, 140)},
    "townswoman": {ROBE: (180, 110, 60), HAIR: (30, 20, 16), BELT: (230, 220, 200), SKIN: (200, 155, 115)},
    "merchant": {ROBE: (60, 120, 120), HAIR: (60, 40, 25), BELT: (200, 170, 90)},
    "elder": {ROBE: (230, 224, 208), HAIR: (216, 216, 216), BELT: (140, 106, 70)},
    "guard": {ROBE: (90, 90, 100), HAIR: (30, 25, 25), BELT: (150, 60, 50)},
    "servant": {ROBE: (120, 40, 40), HAIR: (30, 25, 25), BELT: (60, 50, 45)},
    "nephi_laban": {ROBE: (100, 45, 120), BELT: (210, 180, 70)},
    "ishmael": {ROBE: (110, 90, 130), HAIR: (200, 200, 200), BELT: (180, 150, 90)},
    "ishmael_wife": {ROBE: (150, 70, 90), HAIR: (120, 110, 100), BELT: (220, 210, 190), SKIN: (200, 155, 115)},
    "ishmael_son": {ROBE: (80, 110, 70), HAIR: (40, 28, 20), BELT: (170, 140, 90)},
    "ishmael_daughter": {ROBE: (190, 150, 80), HAIR: (35, 24, 18), BELT: (240, 230, 210), SKIN: (200, 155, 115)},
}


def make_townsfolk():
    src = Image.open(os.path.join(ROOT, "assets/characters/nephi/nephi_walk.png")).convert("RGBA")
    out_dir = os.path.join(ROOT, "assets/characters/townsfolk")
    os.makedirs(out_dir, exist_ok=True)
    for name, remap in TOWNSFOLK.items():
        im = src.copy()
        px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                if (r, g, b) in remap and a == 255:
                    px[x, y] = remap[(r, g, b)] + (255,)
        im.save(os.path.join(out_dir, f"{name}_walk.png"))


# ---------- children: Nephi's walk template shrunk and recolored ----------
CHILDREN = {
    "jacob": {ROBE: (170, 130, 80), BELT: (230, 220, 200)},
    "joseph": {ROBE: (110, 140, 90), BELT: (220, 200, 150)},
    "child_boy": {ROBE: (90, 120, 150), BELT: (210, 190, 140)},
    "child_girl": {ROBE: (190, 120, 120), BELT: (240, 230, 210), SKIN: (200, 155, 115)},
}


def make_children():
    src = Image.open(os.path.join(ROOT, "assets/characters/nephi/nephi_walk.png")).convert("RGBA")
    out_dir = os.path.join(ROOT, "assets/characters/townsfolk")
    for name, remap in CHILDREN.items():
        im = src.copy()
        px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                if (r, g, b) in remap and a == 255:
                    px[x, y] = remap[(r, g, b)] + (255,)
        out = Image.new("RGBA", im.size, (0, 0, 0, 0))
        for fy in range(4):
            for fx in range(3):
                fr = im.crop((fx * 32, fy * 48, fx * 32 + 32, fy * 48 + 48)).resize((22, 33), Image.NEAREST)
                out.paste(fr, (fx * 32 + 5, fy * 48 + 15), fr)
        out.save(os.path.join(out_dir, f"{name}_walk.png"))


# ---------- the ship Nephi builds (1 Nephi 18:1-4), drawn in 3 stages, 192 x 128 ----------
WOOD, WOOD_D, WOOD_L = (130, 90, 55), (90, 60, 35), (170, 125, 80)


def ship_image(stage):
    im = Image.new("RGBA", (192, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if stage < 4:
        for x in (30, 70, 110, 150):  # wooden stocks on the sand
            d.rectangle([x, 112, x + 14, 124], fill=(120, 100, 80), outline=OUT)
    if stage == 1 or stage == 2:
        d.rectangle([14, 100, 180, 111], fill=WOOD, outline=OUT)            # keel
        d.polygon([(172, 100), (184, 58), (190, 60), (181, 104)], fill=WOOD, outline=OUT)  # stem
        d.polygon([(14, 100), (6, 66), (12, 64), (22, 100)], fill=WOOD, outline=OUT)      # sternpost
    if stage == 2:
        for i, x in enumerate(range(30, 172, 16)):
            h = 34 - abs(i - 4) * 3
            d.line([(x, 100), (x - 4, 100 - h // 2), (x - 2, 100 - h)], fill=WOOD_D, width=4)
            d.line([(x, 100), (x - 4, 100 - h // 2), (x - 2, 100 - h)], fill=WOOD_L, width=2)
        d.line([(24, 70), (176, 70)], fill=WOOD_D, width=3)
    if stage >= 3:
        hull = [(4, 62), (188, 54), (178, 92), (160, 110), (30, 110), (12, 94)]
        d.polygon(hull, fill=WOOD, outline=OUT)
        for y in (70, 80, 90, 100):
            d.line([(10, y), (182, y - 6 + (y - 70) // 6)], fill=WOOD_D)
        d.line([(4, 62), (188, 54)], fill=WOOD_L, width=3)
        d.rectangle([94, 2, 99, 62], fill=WOOD_D, outline=OUT)             # mast
        d.polygon([(70, 10), (124, 10), (128, 52), (66, 52)], fill=(236, 226, 196), outline=OUT)  # sail
        d.line([(97, 10), (97, 52)], fill=(200, 190, 160))
        d.line([(97, 2), (8, 60)], fill=(80, 60, 40))
        d.line([(97, 2), (186, 54)], fill=(80, 60, 40))
    return im


def small_ship_frame(direction, bob):
    """One 32 x 48 frame of the ship seen from above, for sailing (1 Nephi 18:22)."""
    im = Image.new("RGBA", (32, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    y0 = 14 + bob
    if direction in ("left", "right"):
        hull = [(2, y0 + 16), (30, y0 + 16), (26, y0 + 28), (6, y0 + 28)]
        if direction == "right":
            hull[1] = (31, y0 + 13)
        else:
            hull[0] = (1, y0 + 13)
        d.polygon(hull, fill=WOOD, outline=OUT)
        d.line([(4, y0 + 20), (28, y0 + 20)], fill=WOOD_D)
        d.rectangle([15, y0 - 8, 16, y0 + 16], fill=WOOD_D)
        d.polygon([(9, y0 - 6), (23, y0 - 6), (24, y0 + 12), (8, y0 + 12)], fill=(236, 226, 196), outline=OUT)
    else:
        d.polygon([(16, y0 - 2), (25, y0 + 10), (24, y0 + 30), (8, y0 + 30), (7, y0 + 10)], fill=WOOD, outline=OUT)
        d.line([(16, y0 + 2), (16, y0 + 28)], fill=WOOD_D)
        d.rectangle([5, y0 + 12, 27, y0 + 15], fill=(236, 226, 196), outline=OUT)
    d.arc([0, y0 + 26, 31, y0 + 34], 0, 180, fill=(220, 235, 245))
    return im


def make_ship():
    for st in (1, 2, 3, 4):
        ship_image(st).save(os.path.join(ROOT, f"assets/fx/ship{st}.png"))
    sheet = Image.new("RGBA", (96, 192), (0, 0, 0, 0))
    for row, direction in enumerate(("down", "left", "right", "up")):
        for col, bob in enumerate((0, 1, 0)):
            sheet.paste(small_ship_frame(direction, bob), (col * 32, row * 48))
    sheet.save(os.path.join(ROOT, "assets/fx/ship_small_walk.png"))


def make_fx():
    size = 64
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = glow.load()
    c = (size - 1) / 2
    for y in range(size):
        for x in range(size):
            d = ((x - c) ** 2 + (y - c) ** 2) ** 0.5 / c
            a = max(0.0, 1 - d) ** 2
            px[x, y] = (255, 255, 255, int(255 * a))
    glow.save(os.path.join(ROOT, "assets/fx/glow.png"))

    book = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(book)
    d.rectangle([3, 7, 28, 26], fill=(120, 70, 40), outline=OUT)
    d.rectangle([5, 8, 15, 24], fill=(245, 235, 205))
    d.rectangle([16, 8, 26, 24], fill=(245, 235, 205))
    d.line([(15, 8), (15, 25)], fill=(150, 120, 80))
    for y in range(11, 23, 3):
        d.line([(7, y), (13, y)], fill=(150, 130, 100))
        d.line([(18, y), (24, y)], fill=(150, 130, 100))
    book.save(os.path.join(ROOT, "assets/fx/book.png"))


# ---------- battle: enemies (face RIGHT, toward the party) ----------
# Each enemy sheet is 128 x 64: 2 frames of 64 x 64 (idle, hurt).

def quadruped(d, ox, body, dark, hurt=False):
    dy = 2 if hurt else 0
    # legs
    for x in (14, 22, 38, 46):
        d.rectangle([ox + x, 44 + dy, ox + x + 4, 58], fill=dark, outline=OUT)
    # tail
    d.polygon([(ox + 10, 34 + dy), (ox + 1, 26 + dy), (ox + 4, 38 + dy)], fill=body, outline=OUT)
    # body
    d.ellipse([ox + 8, 28 + dy, ox + 52, 48 + dy], fill=body, outline=OUT)
    # head
    d.ellipse([ox + 42, 18 + dy, ox + 60, 34 + dy], fill=body, outline=OUT)
    d.polygon([(ox + 54, 26 + dy), (ox + 63, 29 + dy), (ox + 55, 32 + dy)], fill=body, outline=OUT)
    d.polygon([(ox + 45, 20 + dy), (ox + 47, 10 + dy), (ox + 51, 19 + dy)], fill=dark, outline=OUT)
    d.point((ox + 53, 24 + dy), fill=(20, 20, 20))
    d.ellipse([ox + 14, 58, ox + 50, 62], fill=(0, 0, 0, 70))


def make_enemies():
    out_dir = os.path.join(ROOT, "assets/enemies")
    os.makedirs(out_dir, exist_ok=True)
    for name, body, dark in (("jackal", (196, 150, 90), (140, 100, 60)), ("wolf", (140, 140, 145), (90, 90, 95)),
                             ("ibex", (170, 130, 90), (110, 80, 50))):
        im = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        quadruped(d, 0, body, dark)
        quadruped(d, 64, shade(body, 0.85), dark, hurt=True)
        im.save(os.path.join(out_dir, f"{name}.png"))

    # Road robber: Laman's battle template recolored, flipped to face right.
    src = Image.open(os.path.join(ROOT, "assets/characters/laman/laman_battle.png")).convert("RGBA")
    remap = {(150, 60, 50): (70, 60, 55), (90, 60, 40): (150, 40, 40), (30, 25, 20): (40, 35, 30)}
    px = src.load()
    for y in range(src.height):
        for x in range(src.width):
            r, g, b, a = px[x, y]
            if a == 255 and (r, g, b) in remap:
                px[x, y] = remap[(r, g, b)] + (255,)
    sheet = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    for i, f in enumerate((0, 3)):
        frame = src.crop((f * 64, 0, f * 64 + 64, 64)).transpose(Image.FLIP_LEFT_RIGHT)
        sheet.paste(frame, (i * 64, 0))
    sheet.save(os.path.join(out_dir, "robber.png"))

    # Laman and Lemuel as opponents (only in the cave, 1 Nephi 3:28): their battle templates flipped.
    for who in ("laman", "lemuel"):
        src2 = Image.open(os.path.join(ROOT, f"assets/characters/{who}/{who}_battle.png")).convert("RGBA")
        sh = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
        for i, f in enumerate((2, 3)):
            sh.paste(src2.crop((f * 64, 0, f * 64 + 64, 64)).transpose(Image.FLIP_LEFT_RIGHT), (i * 64, 0))
        sh.save(os.path.join(out_dir, f"{who}_foe.png"))

    # Laban (the short fight in 1 Nephi 3:13, where Laman only defends and flees):
    # Laman's battle template recolored in rich purple and gold, flipped.
    src3 = Image.open(os.path.join(ROOT, "assets/characters/laman/laman_battle.png")).convert("RGBA")
    remap3 = {(150, 60, 50): (100, 45, 120), (90, 60, 40): (210, 180, 70), (30, 25, 20): (70, 66, 62)}
    px3 = src3.load()
    for y in range(src3.height):
        for x in range(src3.width):
            r, g, b, a = px3[x, y]
            if a == 255 and (r, g, b) in remap3:
                px3[x, y] = remap3[(r, g, b)] + (255,)
    sh = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    for i, f in enumerate((2, 3)):
        sh.paste(src3.crop((f * 64, 0, f * 64 + 64, 64)).transpose(Image.FLIP_LEFT_RIGHT), (i * 64, 0))
    sh.save(os.path.join(out_dir, "laban_foe.png"))

    # Laban's servant: the robber recolored in Laban's dark red.
    im = sheet.copy()
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 255 and (r, g, b) == (70, 60, 55):
                px[x, y] = (120, 40, 40, 255)
            elif a == 255 and (r, g, b) == (150, 40, 40):
                px[x, y] = (60, 50, 45, 255)
    im.save(os.path.join(out_dir, "servant.png"))


# ---------- the tempter (Temptation battles, symbolic) ----------
# A dark robed figure whose face is always hidden in the hood. 64 x 96, one frame.

def make_tempter():
    im = Image.new("RGBA", (64, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    robe, edge, fold = (34, 22, 40), (88, 64, 104), (22, 14, 28)
    # robe, wide at the hem, ragged bottom edge
    hem = [(8, 92), (14, 88), (20, 93), (27, 88), (33, 94), (39, 88), (45, 93), (51, 88), (56, 92)]
    d.polygon([(22, 30), (42, 30), (50, 60), (56, 92)] + hem[::-1][1:-1] + [(8, 92), (14, 60)], fill=robe, outline=edge)
    for x0, x1 in ((26, 20), (32, 32), (38, 44)):
        d.line([(x0, 40), (x1, 88)], fill=fold)
    # sleeves, hands hidden
    d.polygon([(22, 34), (12, 58), (20, 62), (27, 44)], fill=robe, outline=edge)
    d.polygon([(42, 34), (52, 58), (44, 62), (37, 44)], fill=robe, outline=edge)
    # hood
    d.polygon([(32, 4), (46, 14), (48, 32), (40, 38), (24, 38), (16, 32), (18, 14)], fill=robe, outline=edge)
    # the opening of the hood: only darkness, no face
    d.ellipse([23, 14, 41, 36], fill=(4, 2, 6))
    d.arc([22, 13, 42, 37], 200, 340, fill=edge)
    im.save(os.path.join(ROOT, "assets/enemies/tempter.png"))


if __name__ == "__main__":
    make_tileset()
    make_townsfolk()
    make_children()
    make_ship()
    make_fx()
    make_enemies()
    make_tempter()
    print("Done. Wrote tileset, townsfolk sprites and fx images.")

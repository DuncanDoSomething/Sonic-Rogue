"""Effecten die alle characters delen, uit officiele sheets: atlas 'battlefx', en de kleine plaatjes 'heart' en 'star'.

Gebruik: python tools/build_battle_fx.py <sonic_battle_effects.png> <sa2_effects.png> src/assets
Bronnen (The Spriters Resource):
- "Sonic Battle - Miscellaneous Effects", ripped by QuadFactor: klappen, de Guard-ring (schokgolf) en de One-shot K.O. (bliksem)
- "Sonic Advance 2 - All Effects", ripped by Spitfya: hartjes, sterren, vonken, vlammetjes en het net van vonken
De naam met een g (btg_...) is in grijstinten: die kleurt de game zelf (setTint), zodat Tails gele bliksem heeft en Shadow rode.
"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from _label import dilate, label
from _moveatlas import MoveAtlas

SB, SA2, OUT = sys.argv[1:4]
sb, sa = (Image.open(p).convert('RGBA') for p in (SB, SA2))
SBG, SAG = (0, 72, 72), (116, 18, 142)


def clean(im, bg):
    c = np.array(im); c[(np.abs(c[:, :, :3].astype(int) - np.array(bg)).sum(axis=2) < 8)] = 0; return Image.fromarray(c)


def row(y, h, w, n): return [clean(sb.crop((5 + i * (w + 1), y, 5 + i * (w + 1) + w, y + h)), SBG) for i in range(n)]


def grey(im, floor=.35):
    """Grijstinten: het lichtste punt wordt wit, het donkerste `floor`."""
    q = np.array(im); m = q[:, :, 3] > 0
    if not m.any(): return im
    v = q[:, :, :3].astype(float) @ [.3, .59, .11]; lo, hi = v[m].min(), v[m].max(); g = floor + (1 - floor) * (v - lo) / (hi - lo) if hi - lo > 12 else np.ones(v.shape); q[:, :, :3][m] = np.clip(g[m] * 255, 0, 255).astype(np.uint8)[:, None]; return Image.fromarray(q)


# ---------------------------------------------------------------- vakken van het SA2-blad: alles wat niet zwart is, per rij
A = np.array(sa); solid = A[:, :, :3].max(axis=2) > 0; lab, n = label(solid); boxes = []
for k in range(1, n + 1):
    ys, xs = np.nonzero(lab == k)
    if len(xs) > 60: boxes.append((ys.min(), xs.min(), ys.max() + 1, xs.max() + 1))


def at(y, x, count=1):
    """De vakken vanaf het vak dat (x, y) bevat, naar rechts."""
    b = next(q for q in boxes if q[0] <= y < q[2] and q[1] <= x < q[3]); r = sorted((q for q in boxes if abs(q[0] - b[0]) < 4 and q[1] >= b[1]), key=lambda q: q[1])[:count]
    return [clean(sa.crop((q[1], q[0], q[3], q[2])), SAG) for q in r]


X = MoveAtlas()
for name, y, w, cnt, ms in (('light', 24, 32, 5, 38), ('heavy', 59, 32, 7, 36), ('wall', 94, 64, 7, 40)):
    f = row(y, 32 if w == 32 else 64, w, cnt); X.fx('bt_' + name, f, ms); X.fx('btg_' + name, [grey(i, .55) for i in f], ms)
rings = [grey(i, .6) for i in row(196, 64, 64, 10)]; X.fx('btg_ring', rings, [30, 30, 35, 40, 40, 45, 50, 55, 55, 55])
X.fx('btg_wave', rings[4:], [60, 65, 70, 80, 80, 80])  # voor grote schokgolven: alleen de dunne ringen
ko = row(521, 96, 64, 10); X.fx('btg_ko', [grey(i, .7) for i in ko], [40, 40, 40, 60, 40, 40, 60, 60, 60, 60]); seg = []
# de dikke schicht linksboven in de laatste plaatjes: rij voor rij opgeschoven, zodat hij recht naar beneden loopt
for f, (x0, y0), (x1, y1) in ((6, (4, 5), (31, 42)), (7, (3, 3), (30, 44)), (5, (12, 18), (30, 43))):
    q = np.array(ko[f]); c = np.zeros((y1 - y0 + 3, 21, 4), np.uint8)
    for y in range(y0, y1 + 1):
        mid = x0 + (x1 - x0) * (y - y0) / (y1 - y0)
        for x in range(0, x1 + 1):
            k = int(round(x - mid)) + 10
            if q[y, x, 3] and 1 <= k < 20: c[y - y0 + 1, k] = q[y, x]
    seg.append(grey(Image.fromarray(c), .8))
X.fx('btg_seg', seg, 50, -1)
def fat(im):
    q = np.array(im); m = dilate(q[:, :, 3] > 0); q[m] = 255; return Image.fromarray(q)
X.fx('btg_edge', [fat(i) for i in seg], 50, -1)  # dezelfde schicht, 1 pixel dikker: de gekleurde rand
X.fx('btg_net', [grey(i, .7) for i in at(1430, 40, 2)], 50, -1)
# (de coordinaten zijn een punt in het eerste vak van de rij)
X.fx('bt_fire', at(390, 18, 10), 42)
X.fx('btg_twinkle', [grey(i, .6) for i in at(668, 20, 6)], 45)
X.save(OUT, 'battlefx', 'Sonic Battle - Miscellaneous Effects, ripped by QuadFactor. Sonic Advance 2 - All Effects, ripped by Spitfya.')


def biggest(im):
    q = np.array(im); l2, n2 = label(q[:, :, 3] > 0); k = max(range(1, n2 + 1), key=lambda t: (l2 == t).sum()); q[l2 != k] = 0; b = Image.fromarray(q); return b.crop(b.getbbox())


heart, star = grey(biggest(at(1745, 18, 3)[2]), .5), grey(biggest(at(1930, 20, 2)[1]), .55); print('hart', heart.size, 'ster', star.size)
heart.save(os.path.join(OUT, 'menu', 'heart.png')); star.save(os.path.join(OUT, 'menu', 'star.png'))

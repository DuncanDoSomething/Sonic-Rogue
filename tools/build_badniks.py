"""Snijdt badniks + explosie uit de enemy-sheets en bouwt één Phaser atlas.

Gebruik: python3 build_badniks.py <advance3_enemies.png> <advance2_enemies.png> <advance1_enemies.png> <out_dir>

Elke animatie is een 'strip': een rechthoek (x0, y0, x1, y1) op de sheet. Binnen die
rechthoek wordt de achtergrond weggehaald (alleen achtergrond die met de rand verbonden is,
zodat witte highlights in sprites blijven) en worden de losse sprites van links naar rechts
als frames gepakt. Frames krijgen per vijand dezelfde celgrootte, onderaan gecentreerd.
"""
import json, os, sys
import numpy as np
from PIL import Image
try:
    from scipy import ndimage
except ImportError:  # geen scipy (Python 3.7 hier): een kleine vervanger met dezelfde 4-buren-labels
    class ndimage:  # noqa: N801
        @staticmethod
        def label(mask):
            h, w = mask.shape
            lab = np.zeros((h, w), np.int32)
            n = 0
            for y0, x0 in zip(*np.nonzero(mask)):
                if lab[y0, x0]:
                    continue
                n += 1
                lab[y0, x0] = n
                stack = [(y0, x0)]
                while stack:
                    y, x = stack.pop()
                    for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                        if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not lab[yy, xx]:
                            lab[yy, xx] = n
                            stack.append((yy, xx))
            return lab, n

        @staticmethod
        def find_objects(lab):
            out = []
            for i in range(1, lab.max() + 1):
                ys, xs = np.nonzero(lab == i)
                out.append((slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)) if len(ys) else None)
            return out

        @staticmethod
        def sum(mask, lab, index):
            return [int(mask[lab == i].sum()) for i in index]

adv3_path, adv2_path, adv1_path, out_dir = sys.argv[1:5]
SHEETS = {'adv3': np.array(Image.open(adv3_path).convert('RGBA')),
          'adv2': np.array(Image.open(adv2_path).convert('RGBA')),
          'adv1': np.array(Image.open(adv1_path).convert('RGBA'))}
# Sonic Advance 1 (rip van Spitfya en Techokami): elke sprite in een eigen lichtblauw vakje
BG = {'adv3': [(255, 255, 255)], 'adv2': [(88, 200, 80)], 'adv1': [(110, 225, 255)]}

# id -> {anim: (sheet, rect, keep)}; keep = welke frames (indexen) te gebruiken, None = alle
ENEMIES = {
    'beetle':   {'idle':   ('adv3', (38, 2, 132, 34), None)},
    'sharkjet': {'idle':   ('adv3', (238, 30, 600, 58), [0, 1, 2]),
                 'attack': ('adv3', (238, 30, 600, 58), [3, 4, 5, 6])},
    'octo':     {'idle':   ('adv3', (245, 140, 492, 190), [0, 1, 2, 3, 4]),
                 'attack': ('adv3', (245, 140, 492, 190), [5, 6, 7])},
    'frog':     {'idle':   ('adv3', (38, 290, 104, 330), None),
                 'attack': ('adv3', (88, 323, 258, 358), None)},
    'bee':      {'idle':   ('adv3', (66, 492, 266, 534), [0, 1, 2, 3]),
                 'attack': ('adv3', (62, 455, 280, 492), None)},
    'snowman':  {'idle':   ('adv3', (598, 54, 640, 88), None),
                 'attack': ('adv3', (640, 54, 922, 88), None)},
    'pig':      {'idle':   ('adv3', (298, 326, 478, 356), None)},
    'soldier':  {'idle':   ('adv3', (298, 358, 478, 394), None),
                 'attack': ('adv3', (298, 396, 478, 432), [0, 1, 2, 3, 4, 5])},
    'penguin':  {'idle':   ('adv3', (628, 14, 752, 54), None)},
    'mine':     {'idle':   ('adv3', (792, 93, 922, 122), None),
                 'attack': ('adv3', (790, 124, 925, 163), None)},
    'turtle':   {'idle':   ('adv2', (10, 222, 182, 268), None),
                 'attack': ('adv2', (182, 222, 228, 268), None)},
    # Sonic Advance 1: per vakje een frame
    'kiki':     {'idle':   ('adv1', [(32, 32, 64, 72), (80, 32, 112, 72), (114, 32, 146, 72), (148, 32, 180, 72)], None),
                 'attack': ('adv1', [(192, 32, 224, 72), (226, 32, 258, 72), (260, 32, 292, 72)], None)},
    'bomb':     {'idle':   ('adv1', [(304, 32, 320, 48)], None)},
    'slot':     {'idle':   ('adv1', [(32, 496, 80, 536), (82, 496, 130, 536), (132, 496, 180, 536)], None),
                 'attack': ('adv1', [(192, 496, 240, 536), (242, 496, 290, 536), (292, 496, 340, 536)], None)},
    'mirror':   {'idle':   ('adv1', [(32, 1088, 64, 1120), (66, 1088, 98, 1120), (100, 1088, 132, 1120)], None),
                 'attack': ('adv1', [(144, 1088, 184, 1120), (186, 1088, 226, 1120), (228, 1088, 268, 1120)], None)},
    # ---- extra badniks (dec 2026): bijna alle Advance-badniks, elk in (of zo dicht mogelijk bij) hun eigen zone
    # Sonic Advance 3
    'catcopter': {'idle':  ('adv3', (5, 124, 245, 158), [0, 1, 2]),
                  'attack': ('adv3', (5, 124, 245, 158), [3, 4, 5])},
    # vaste vakjes: de vlammetjes onder de jet mogen hem niet op en neer laten springen
    'purplejet': {'idle':  ('adv3', [(16, 164, 64, 197), (66, 164, 112, 197), (116, 164, 162, 197)], None, 'fixed'),
                  'attack': ('adv3', [(60, 232, 104, 268), (110, 232, 154, 268), (160, 232, 206, 268)], None, 'fixed')},
    'toycar':    {'idle':  ('adv3', (300, 292, 515, 322), [0, 1, 2, 3, 4, 5]),
                  'attack': ('adv3', (300, 292, 515, 322), [6])},
    'treetank':  {'idle':  ('adv3', (618, 116, 772, 152), [0, 1]),
                  'attack': ('adv3', (618, 116, 772, 152), [2])},
    'seaweed':   {'idle':  ('adv3', (245, 70, 437, 93), None)},
    'clam':      {'idle':  ('adv3', (618, 226, 807, 262), [0, 1]),
                  'attack': ('adv3', (618, 226, 807, 262), [2, 3, 4, 5])},
    'crane':     {'idle':  ('adv3', (618, 268, 742, 317), [0]),
                  'attack': ('adv3', (618, 268, 742, 317), [1, 2, 3])},
    'mantis':    {'idle':  ('adv3', (628, 350, 902, 386), [0, 1, 2]),
                  'attack': ('adv3', (628, 350, 902, 386), [3, 4, 5, 6])},
    # Sonic Advance 2
    'fireball':  {'idle':  ('adv2', (10, 178, 122, 209), [0, 1, 2, 3])},
    'domecannon': {'idle': ('adv2', (128, 180, 227, 206), [0]),
                   'attack': ('adv2', (128, 180, 227, 206), [1, 2])},
    'jelly':     {'idle':  ('adv2', (228, 183, 395, 211), [0, 1]),
                  'attack': ('adv2', (228, 183, 395, 211), [2])},
    'bell':      {'idle':  ('adv2', (410, 218, 752, 255), [0, 1, 11, 12]),
                  'attack': ('adv2', (410, 218, 752, 255), [2, 3, 4, 5, 6, 7, 8, 9, 10])},
    'rabbit':    {'idle':  ('adv2', (410, 260, 527, 306), [0, 1]),
                  'attack': ('adv2', (410, 260, 527, 306), [2, 3])},
    'mole':      {'idle':  ('adv2', (563, 325, 732, 357), [0, 1]),
                  'attack': ('adv2', (563, 325, 732, 357), [2, 3, 4])},
    'mouse':     {'idle':  ('adv2', (408, 133, 590, 157), [0, 1, 2]),
                  'attack': ('adv2', (408, 133, 590, 157), [3, 4])},
    'redwalker': {'idle':  ('adv2', (3, 333, 312, 375), [0, 1, 2, 3, 4]),
                  'attack': ('adv2', (3, 333, 312, 375), [5, 6, 7, 8])},
    'hammerhead': {'idle': ('adv2', (3, 373, 145, 420), None)},
    'seal':      {'idle':  ('adv2', (45, 420, 222, 450), [0]),
                  'attack': ('adv2', (45, 420, 222, 450), [1, 2, 3])},
    'star':      {'idle':  ('adv2', (628, 56, 927, 100), [0, 1, 2, 3]),
                  'attack': ('adv2', (628, 56, 927, 100), [4, 5, 6, 7])},
    'greybat':   {'idle':  ('adv2', (628, 103, 892, 137), [0, 1, 2]),
                  'attack': ('adv2', (628, 103, 892, 137), [3, 4, 5])},
    'spikeorb':  {'idle':  ('adv2', (800, 145, 922, 175), None)},
    'shellwheel': {'idle': ('adv2', (318, 375, 577, 407), [0, 1, 2]),
                   'attack': ('adv2', (318, 375, 577, 407), [3, 4, 5, 6, 7])},
    'mosquito':  {'idle':  ('adv2', (575, 375, 662, 407), None)},
    # Sonic Advance 1: per vakje een frame
    'gamigami':  {'idle':  ('adv1', [(32, 96, 80, 136), (82, 96, 130, 136), (132, 96, 180, 136), (182, 96, 230, 136)], None),
                  'attack': ('adv1', [(240, 96, 288, 136), (290, 96, 338, 136)], None)},
    'rhinotank': {'idle':  ('adv1', [(32, 160, 72, 192), (74, 160, 114, 192)], None),
                  'attack': ('adv1', [(116, 160, 156, 192), (168, 160, 208, 192), (210, 160, 250, 192)], None)},
    'tentou':    {'idle':  ('adv1', [(32, 352, 64, 384), (160, 352, 192, 384)], None),
                  'attack': ('adv1', [(80, 352, 112, 384), (114, 352, 146, 384)], None)},
    'hanabii':   {'idle':  ('adv1', [(32, 400, 64, 464), (66, 400, 98, 464)], None),
                  'attack': ('adv1', [(112, 400, 144, 464), (146, 400, 178, 464), (180, 400, 212, 464)], None)},
    'pierrot':   {'idle':  ('adv1', [(32, 560, 80, 608), (82, 560, 130, 608), (132, 560, 180, 608), (182, 560, 230, 608)], None)},
    'kuraa':     {'idle':  ('adv1', [(32, 848, 64, 888), (66, 848, 98, 888), (100, 848, 132, 888)], None),
                  'attack': ('adv1', [(194, 848, 242, 888), (244, 848, 292, 888)], None)},
    'senbon':    {'idle':  ('adv1', [(32, 912, 64, 944), (66, 912, 98, 944)], None),
                  'attack': ('adv1', [(112, 912, 144, 944), (146, 912, 178, 944)], None)},
    'leon':      {'idle':  ('adv1', [(32, 976, 80, 1000), (82, 976, 130, 1000), (132, 976, 180, 1000), (182, 976, 230, 1000)], None),
                  'attack': ('adv1', [(240, 976, 304, 1000), (306, 976, 370, 1000), (372, 976, 436, 1000), (438, 976, 502, 1000), (504, 976, 568, 1000)], None)},
    'mogu':      {'idle':  ('adv1', [(99, 1216, 131, 1248), (133, 1216, 165, 1248)], None),
                  'attack': ('adv1', [(176, 1216, 208, 1248)], None)},
    # losse rechthoeken: deze frames staan te dicht op elkaar om automatisch te splitsen
    'explosion': {'idle':  ('adv3', [(310, 440, 342, 482), (342, 440, 374, 482), (375, 440, 408, 482),
                                     (409, 440, 441, 482), (443, 440, 474, 482)], None)},
}


def strip_frames(sheet, rect, fixed=False):
    if isinstance(rect, list):  # lijst van losse frame-rechthoeken
        return [f for r in rect for f in strip_frames(sheet, r, fixed)[:1]]
    x0, y0, x1, y1 = rect
    a = SHEETS[sheet][y0:y1, x0:x1].copy()
    rgb = a[:, :, :3]
    is_bg_color = np.zeros(rgb.shape[:2], bool)
    for c in BG[sheet]:
        is_bg_color |= np.all(rgb == c, axis=2)
    is_bg_color |= a[:, :, 3] == 0
    # achtergrond = bg-kleur die met de rand van de strip verbonden is
    lab, _ = ndimage.label(is_bg_color)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    a[bg] = 0
    fg = a[:, :, 3] > 0
    # kaderlijnen van de sheet weghalen (lange dunne stukken)
    lab2, _ = ndimage.label(fg)
    for i, s in enumerate(ndimage.find_objects(lab2)):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        if (w <= 2 and h > 15) or (h <= 2 and w > 15):
            fg[s][lab2[s] == i + 1] = False
    # losse snippers (<15 px) van naburige sprites weghalen
    lab3, n3 = ndimage.label(fg)
    if n3:
        sizes3 = ndimage.sum(fg, lab3, range(1, n3 + 1))
        for i, sz in enumerate(sizes3):
            if sz < 15:
                fg[lab3 == i + 1] = False
    a[~fg] = 0
    # frames splitsen op lege kolommen (vuurtjes/propellers onder een sprite blijven zo bij die sprite)
    cols = fg.any(axis=0)
    frames, start = [], None
    for x in range(len(cols) + 1):
        filled = x < len(cols) and cols[x]
        if filled and start is None:
            start = x
        elif not filled and start is not None:
            part = fg[:, start:x]
            if part.sum() >= 60 and x - start >= 8:
                ys = np.nonzero(part.any(axis=1))[0]
                # fixed: de hele hoogte van het vakje houden (anders springt een sprite met vlammetjes eronder op en neer)
                y0f, y1f = (0, a.shape[0]) if fixed else (ys.min(), ys.max() + 1)
                frames.append((start, Image.fromarray(a[y0f:y1f, start:x])))
            start = None
    frames.sort(key=lambda f: f[0])
    return [f[1] for f in frames]


os.makedirs(out_dir, exist_ok=True)
images, anims, sizes = [], {}, {}
for eid, an in ENEMIES.items():
    for name, spec in an.items():
        sheet, rect, keep = spec[:3]
        fr = strip_frames(sheet, rect, len(spec) > 3 and spec[3] == 'fixed')
        if keep is not None:
            fr = [fr[i] for i in keep]
        anims[f'{eid}_{name}'] = []
        for i, im in enumerate(fr):
            key = f'{eid}_{name}_{i}'
            images.append((eid, key, im))
            anims[f'{eid}_{name}'].append(key)
        print(f'{eid}_{name}: {len(fr)} frames', [im.size for im in fr])

# celgrootte per vijand
for eid in ENEMIES:
    ims = [im for e, _, im in images if e == eid]
    sizes[eid] = (max(i.width for i in ims) + 2, max(i.height for i in ims) + 2)

# simpel shelf-packen
ATLAS_W = 512
x = y = row_h = 0
placed = []
for eid, key, im in images:
    cw, ch = sizes[eid]
    if x + cw > ATLAS_W:
        x, y, row_h = 0, y + row_h, 0
    placed.append((key, x, y, cw, ch, im))
    x += cw
    row_h = max(row_h, ch)
atlas = Image.new('RGBA', (ATLAS_W, y + row_h), (0, 0, 0, 0))
frames = {}
for key, px, py, cw, ch, im in placed:
    atlas.alpha_composite(im, (px + (cw - im.width) // 2, py + ch - 1 - im.height))
    frames[key] = {'frame': {'x': px, 'y': py, 'w': cw, 'h': ch}, 'rotated': False, 'trimmed': False,
                   'spriteSourceSize': {'x': 0, 'y': 0, 'w': cw, 'h': ch}, 'sourceSize': {'w': cw, 'h': ch}}
atlas.save(os.path.join(out_dir, 'badniks.png'))
json.dump({'frames': frames, 'meta': {'image': 'badniks.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1',
           'credits': 'Sonic Advance 3 enemies ripped by SkyLights; Sonic Advance 2 enemies ripped by Fatazz (Turtle474); Sonic Advance enemies ripped by Spitfya and Techokami'}},
          open(os.path.join(out_dir, 'badniks.json'), 'w'), indent=1)
json.dump(anims, open(os.path.join(out_dir, 'badnik_anims.json'), 'w'), indent=1)
print('atlas', atlas.size)

"""Knipt de kogels, vlammen en losse poses van de badniks uit de enemy-sheets (voor src/scenes/badnikMoves.ts).

Gebruik: python tools/build_badnik_fx.py <advance1_enemies.png> <advance2_enemies.png> <advance3_enemies.png> <out_dir>
Dezelfde sheets als build_badniks.py. Elk frame is een rechthoek (x0, y0, x1, y1); de achtergrondkleur gaat eruit.
'part': alleen het zoveelste losse stuk in de rechthoek (van groot naar klein), bijv. een losse stekel.
"""
import json, os, sys
import numpy as np
from PIL import Image

SHEETS = {n: np.array(Image.open(p).convert('RGBA')) for n, p in zip((1, 2, 3), sys.argv[1:4])}
BG = {1: [(110, 225, 255), (0, 0, 0)], 2: [(88, 200, 80)], 3: [(255, 255, 255)]}
cells = lambda xs, y0, y1, w: [(x, y0, x + w, y1) for x in xs]

# naam -> (sheet, rechthoeken, opties). anchor: 'mid' (kogels) of 'foot' (poses: onderaan gecentreerd)
ANIMS = {
    # Sonic Advance 1
    'boom': (1, cells((336, 370, 404, 438), 32, 64, 32), {}),
    'puff': (1, cells((32, 66, 100, 134), 1280, 1312, 32), {}),
    'shot': (1, cells((352, 370), 96, 112, 16), {}),
    'flame': (1, cells((256, 290, 324), 352, 384, 32), {}),
    'flameout': (1, cells((368, 402), 352, 376, 32), {}),
    'spark': (1, cells((224, 242), 400, 416, 16), {}),
    'firework': (1, cells((272, 338, 404, 470, 536), 400, 464, 64), {'cell': True}),
    'coin': (1, cells((352,), 496, 512, 16), {}),
    'orb': (1, cells((272, 290), 1088, 1104, 16), {}),
    'hole': (1, cells((32, 66), 1216, 1248, 32), {'foot': True}),
    # Sonic Advance 2
    'shell': (2, [(215, 192, 225, 202), (207, 193, 215, 202)], {}),
    'lava': (2, [(318, 189, 333, 206), (334, 189, 349, 206), (350, 189, 365, 206), (366, 189, 381, 206)], {}),
    'dome': (2, [(234, 219, 259, 243), (275, 222, 300, 243)], {}),
    'domeoff': (2, [(318, 220, 342, 236)], {}),
    'turtleopen': (2, [(223, 243, 263, 262)], {'foot': True}),
    'laser': (2, [(296, 346, 304, 362), (304, 345, 311, 364)], {}),
    'petal': (2, [(854, 58, 891, 98)], {'part': 1}),
    # Sonic Advance 3
    'snowball': (3, [(611, 96, 622, 107)], {}),
    'splash': (3, [(629, 93, 647, 112), (661, 92, 683, 113), (686, 93, 711, 113)], {}),
    'tree': (3, [(717, 99, 736, 128), (736, 99, 755, 130)], {}),
    'treeless': (3, [(711, 136, 741, 150), (741, 136, 772, 150)], {'foot': True}),
    'spike': (3, [(877, 164, 917, 217)], {'part': 1}),
    'minebare': (3, [(877, 164, 917, 217)], {'part': 0}),
    'frogjump': (3, [(110, 277, 139, 322), (146, 277, 175, 314), (183, 281, 212, 317), (222, 297, 254, 322), (262, 298, 292, 319)], {'foot': True}),
    'jetroll': (3, [(26, 196, 72, 222), (79, 194, 124, 230), (128, 196, 175, 223), (181, 196, 231, 222)], {'fixed': True}),
    'jetbomb': (3, [(220, 250, 230, 264)], {}),
    'redball': (3, [(504, 404, 514, 415)], {}),
    'scythe': (3, [(630, 360, 643, 371)], {}),
    'buzzshot': (3, [(247, 529, 254, 537), (255, 529, 263, 537)], {}),
}


def label(mask):
    """Losse stukken (8 buren): lijst van maskers, van groot naar klein."""
    seen, out = np.zeros(mask.shape, bool), []
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]:
            continue
        m, stack = np.zeros(mask.shape, bool), [(y0, x0)]
        seen[y0, x0] = True
        while stack:
            y, x = stack.pop()
            m[y, x] = True
            for yy in range(max(0, y - 1), min(mask.shape[0], y + 2)):
                for xx in range(max(0, x - 1), min(mask.shape[1], x + 2)):
                    if mask[yy, xx] and not seen[yy, xx]:
                        seen[yy, xx] = True
                        stack.append((yy, xx))
        out.append(m)
    return sorted(out, key=lambda m: -m.sum())


def cut(sheet, rect, o):
    x0, y0, x1, y1 = rect
    a = SHEETS[sheet][y0:y1, x0:x1].copy()
    bg = a[:, :, 3] == 0
    for c in (BG[sheet][:1] if sheet == 1 else BG[sheet]):
        hit = np.all(a[:, :, :3] == c, axis=2)
        if sheet == 3:   # wit hoort ook bij de sprite: alleen wit dat aan de rand vastzit
            edge = np.zeros(hit.shape, bool)
            edge[0], edge[-1], edge[:, 0], edge[:, -1] = hit[0], hit[-1], hit[:, 0], hit[:, -1]
            while True:
                grow = edge.copy()
                grow[1:] |= edge[:-1]; grow[:-1] |= edge[1:]; grow[:, 1:] |= edge[:, :-1]; grow[:, :-1] |= edge[:, 1:]
                grow &= hit
                if (grow == edge).all():
                    break
                edge = grow
            hit = edge
        bg |= hit
    if 'part' in o:
        parts = label(~bg)
        bg = ~parts[o['part']]
    a[bg] = 0
    if o.get('cell'):
        return Image.fromarray(a)
    ys, xs = np.nonzero(a[:, :, 3])
    return Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])


out_dir = sys.argv[4]
placed, frames, anims = [], {}, {}
W = 256
x = y = row = 0
for name, (sheet, rects, o) in ANIMS.items():
    ims = [cut(sheet, r, o) for r in rects]
    cw, ch = max(i.width for i in ims) + 2, max(i.height for i in ims) + 2
    anims[f'bfx_{name}'] = []
    for i, im in enumerate(ims):
        if x + cw > W:
            x, y, row = 0, y + row, 0
        key = f'bfx_{name}_{i}'
        oy = ch - 1 - im.height if o.get('foot') else (ch - im.height) // 2
        placed.append((im, x + (cw - im.width) // 2, y + oy))
        frames[key] = {'frame': {'x': x, 'y': y, 'w': cw, 'h': ch}, 'rotated': False, 'trimmed': False,
                       'spriteSourceSize': {'x': 0, 'y': 0, 'w': cw, 'h': ch}, 'sourceSize': {'w': cw, 'h': ch}}
        anims[f'bfx_{name}'].append(key)
        x, row = x + cw, max(row, ch)
    print(name, [i.size for i in ims])
atlas = Image.new('RGBA', (W, y + row), (0, 0, 0, 0))
for im, px, py in placed:
    atlas.alpha_composite(im, (px, py))
atlas.save(os.path.join(out_dir, 'badnikfx.png'))
json.dump({'frames': frames, 'meta': {'image': 'badnikfx.png', 'size': {'w': W, 'h': atlas.height}, 'scale': '1',
           'credits': 'Sonic Advance 3 enemies ripped by SkyLights; Sonic Advance 2 enemies ripped by Fatazz (Turtle474); Sonic Advance enemies ripped by Spitfya and Techokami'}},
          open(os.path.join(out_dir, 'badnikfx.json'), 'w'), indent=1)
json.dump(anims, open(os.path.join(out_dir, 'badnikfx_anims.json'), 'w'), indent=1)
print('atlas', atlas.size)

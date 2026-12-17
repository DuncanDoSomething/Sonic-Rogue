"""Atlas bouwen voor de moves van een character: frames uit officiele sheets knippen, uitlijnen en inpakken.

Gebruikt door build_tails_moves.py (en de characters die nog komen). Alle characters kijken daarna naar LINKS en staan met hun
voeten onderaan de cel (origin 0.5, 1); effecten staan in het midden, of met kind 'bottom' op de grond.
"""
import json, os
import numpy as np
from PIL import Image
from _label import dilate, label


def load(path, bgs=()):
    a = np.array(Image.open(path).convert('RGBA'))
    for c in bgs:
        a[np.all(a[:, :, :3] == c, axis=2)] = 0
    return a


def cut(a, x, y, w, h, mirror=False, one=False):
    """Vak uit een sheet, strak bijgesneden. `one` = alleen het grootste stuk (als er een buurman in het vak steekt)."""
    spr = a[y:y + h, x:x + w].copy()
    if one:
        lab, n = label(dilate(spr[:, :, 3] > 0))
        big = max(range(1, n + 1), key=lambda k: int(((lab == k) & (spr[:, :, 3] > 0)).sum()))
        spr[lab != big] = 0
    ys, xs = np.nonzero(spr[:, :, 3])
    spr = spr[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return Image.fromarray(np.ascontiguousarray(spr[:, ::-1] if mirror else spr))


def head_x(img, frac=0.4):
    """Midden van het hoofd (de bovenkant van de sprite)."""
    ys, xs = np.nonzero(np.array(img)[:, :, 3] > 0)
    sel = ys < ys.min() + (ys.max() - ys.min()) * frac
    return (xs[sel].min() + xs[sel].max() + 1) / 2


def shoe_x(img, rows=10):
    """Midden van de rode schoenen onderaan: dat blijft stil staan terwijl staarten en armen eromheen zwaaien."""
    a = np.array(img).astype(int)
    red = (a[:, :, 3] > 0) & (a[:, :, 0] > 190) & (a[:, :, 1] < 70) & (a[:, :, 2] < 70)
    ys, xs = np.nonzero(red[-rows:])
    return (xs.min() + xs.max() + 1) / 2 if len(xs) else img.width / 2


def feet_x(img, rows=5):
    """Midden van wat er op de grond staat (Knuckles en Cream: armen en oren steken alle kanten op)."""
    xs = np.nonzero(np.array(img)[-rows:, :, 3] > 0)[1]
    return (xs.min() + xs.max() + 1) / 2 if len(xs) else img.width / 2


def hair_x(img):
    """Midden van Amy's roze haar (van het grootste losse stuk, dus zonder de hartjes)."""
    a = np.array(img)
    lab, n = label(dilate(a[:, :, 3] > 0))
    big = max(range(1, n + 1), key=lambda k: int(((lab == k) & (a[:, :, 3] > 0)).sum()))
    r, g, b = (a[:, :, k].astype(int) for k in range(3))
    xs = np.nonzero((lab == big) & (a[:, :, 3] > 0) & (r > 200) & (g > 80) & (g < 180) & (b > 110) & (r - g > 60) & (b - g > 8))[1]
    return float(np.median(xs)) + 0.5 if len(xs) else img.width / 2


class MoveAtlas:
    def __init__(self):
        self.anims = {}

    def char(self, name, sheet, rects, ms, repeat=0, mirror=False, dy=None, one=False, anchor='shoes', dx=None):
        """`ms` = duur per frame (of een lijst). anchor: 'shoes', 'head', 'hair' (Amy), 'feet', 'mid' of een vast getal (x in het bijgesneden plaatje)."""
        frames = [cut(sheet, *r, mirror=mirror, one=one) for r in rects]
        self.anims[name] = dict(frames=frames, ms=ms if isinstance(ms, list) else [ms] * len(frames), repeat=repeat, kind='feet',
                                dy=dy or [0] * len(frames), dx=dx or [0] * len(frames), anchor=anchor)

    def fx(self, name, frames, ms, repeat=0, bottom=False):
        self.anims[name] = dict(frames=frames, ms=ms if isinstance(ms, list) else [ms] * len(frames), repeat=repeat, kind='bottom' if bottom else 'mid')

    def save(self, out, key, credits, width=1024):
        PAD = 2
        feet, cells = [], []
        for name, an in self.anims.items():
            if an['kind'] != 'feet':
                continue
            for i, (img, dy, dx) in enumerate(zip(an['frames'], an['dy'], an['dx'])):
                k = an['anchor']
                ax = img.width / 2 if k == 'mid' else head_x(img) if k == 'head' else shoe_x(img) if k == 'shoes' else hair_x(img) if k == 'hair' else feet_x(img) if k == 'feet' else k
                feet.append((f'{name}_{i}', img, ax + dx, dy))
        half = max((max(ax, img.width - ax) for _, img, ax, _ in feet), default=0)
        cw, ch = int(np.ceil(half)) * 2 + PAD * 2, max((img.height + dy for _, img, _, dy in feet), default=0) + PAD * 2
        for name, img, ax, dy in feet:
            cells.append((name, img, cw, ch, int(round(cw / 2 - ax)), ch - PAD - img.height - dy))
        for name, an in self.anims.items():
            if an['kind'] == 'feet':
                continue
            w, h = max(f.width for f in an['frames']) + PAD * 2, max(f.height for f in an['frames']) + PAD * 2
            for i, img in enumerate(an['frames']):
                cells.append((f'{name}_{i}', img, w, h, (w - img.width) // 2, h - PAD - img.height if an['kind'] == 'bottom' else (h - img.height) // 2))
        x = y = shelf = 0
        placed, seen = {}, {}
        for name, img, w, h, ox, oy in sorted(cells, key=lambda c: -c[3]):
            k = (img.tobytes(), w, h, ox, oy)
            if k in seen:   # gelijke frames maar een keer in de atlas
                placed[name] = placed[seen[k]]
                continue
            seen[k] = name
            if x + w > width:
                x, y, shelf = 0, y + shelf, 0
            placed[name] = (img, x, y, w, h, ox, oy)
            x += w
            shelf = max(shelf, h)
        atlas = Image.new('RGBA', (width, y + shelf), (0, 0, 0, 0))
        frames = {}
        for name, (img, px, py, w, h, ox, oy) in placed.items():
            atlas.paste(img, (px + ox, py + oy))
            frames[name] = {'frame': {'x': px, 'y': py, 'w': w, 'h': h}, 'rotated': False, 'trimmed': False,
                            'spriteSourceSize': {'x': 0, 'y': 0, 'w': w, 'h': h}, 'sourceSize': {'w': w, 'h': h}}
        atlas.save(os.path.join(out, f'{key}.png'), optimize=True)
        json.dump({'frames': frames, 'meta': {'image': f'{key}.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1', 'credits': credits}},
                  open(os.path.join(out, f'{key}.json'), 'w'))
        json.dump({k: {'key': k, 'frames': [{'frame': f'{k}_{i}', 'duration': round(ms)} for i, ms in enumerate(an['ms'])], 'frameRate': 1000, 'repeat': an['repeat']}
                   for k, an in self.anims.items()}, open(os.path.join(out, f'{key}_anims.json'), 'w'), indent=1)
        print(key, atlas.size, len(seen), 'frames', len(self.anims), 'animaties, cel', cw, ch)

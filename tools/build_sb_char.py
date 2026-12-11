"""Bouwt een battle-atlas voor een vijand-character van een sprite-sheet (Sonic Battle / Advance-rips).

Gebruik:
  python tools/build_sb_char.py debug <sheet> <bg> <tol> <dilate> <out.png>
      -> plaatje met alle gevonden sprites, per rij genummerd (rij.kolom), om frames uit te kiezen
  python tools/build_sb_char.py build <spec.json> <out_dir>
      -> <name>.png, <name>.json, <name>_anims.json (zelfde opzet als shadow.png / shadow_anims.json)

<bg> = achtergrondkleuren 'r,g,b;r,g,b' (met tolerantie <tol>, voor sheets met jpeg/webp-ruis).
spec.json: {"name", "sheet", "bg", "tol", "dilate", "mirror" (sheet kijkt naar rechts -> spiegelen, zodat hij naar links kijkt),
            "credits", "anims": {"idle": {"frames": [[r, c], [r, c, ms], ...], "fps": 8, "repeat": -1}, ...},
            "boxes": {"naam": [x0, y0, x1, y1]},
            "flip": [[r, c], ...],
            "palette": [[r, g, b], ...]}  (palette: alle pixels naar deze kleuren snappen; voor sheets met jpeg/webp-ruis)  (flip: deze frames juist andersom spiegelen; sheets die niet overal dezelfde kant op kijken)  (boxes: losse rechthoeken voor sheets zonder nette rijen; frame = ["box", "naam"])
Zonder scipy (Python 3.7 hier): label en dilatie in numpy/python.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont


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


def dilate(m, it):
    for _ in range(it):
        d = m.copy()
        d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]
        m = d
    return m


def load(sheet, bg, tol, palette=None):
    a = np.array(Image.open(sheet).convert('RGBA'))
    rgb = a[:, :, :3].astype(int)
    if palette:
        # lossy sheets (webp): elke pixel naar de dichtstbijzijnde kleur van het echte sprite-palet;
        # pixels die het dichtst bij de achtergrond liggen worden doorzichtig (geen groene gloed meer)
        pal = np.array(list(palette) + list(bg), dtype=int)
        dist = ((rgb[:, :, None, :] - pal[None, None, :, :]) ** 2).sum(axis=3)
        idx = dist.argmin(axis=2)
        a[:, :, :3] = pal[np.minimum(idx, len(palette) - 1)].astype(np.uint8)
        a[:, :, 3] = np.where(idx >= len(palette), 0, 255)
        return a
    for c in bg:
        a[np.all(np.abs(rgb - np.array(c)) <= tol, axis=2)] = 0
    return a


def find_rows(a, dil):
    alpha = a[:, :, 3] > 0
    lab, _ = label(dilate(alpha, dil))
    objs = {}
    ys, xs = np.nonzero(lab)
    ids = lab[ys, xs]
    order = np.argsort(ids)
    ids, ys, xs = ids[order], ys[order], xs[order]
    cuts = np.nonzero(np.diff(ids))[0] + 1
    for part_y, part_x, part_id in zip(np.split(ys, cuts), np.split(xs, cuts), np.split(ids, cuts)):
        if len(part_id) == 0:
            continue
        i = int(part_id[0])
        real = alpha[part_y, part_x]
        if real.sum() < 30:
            continue
        ry, rx = part_y[real], part_x[real]
        objs[i] = (rx.min(), ry.min(), rx.max() + 1, ry.max() + 1, i)
    boxes = sorted(objs.values(), key=lambda b: (b[1] + b[3]) / 2)
    rows = []
    for b in boxes:
        cy = (b[1] + b[3]) / 2
        if rows and abs(cy - rows[-1]['cy']) < 14:
            rows[-1]['b'].append(b)
            rows[-1]['cy'] = np.mean([(x[1] + x[3]) / 2 for x in rows[-1]['b']])
        else:
            rows.append({'cy': cy, 'b': [b]})
    return [sorted(r['b'], key=lambda b: b[0]) for r in rows], lab


def body_center(img):
    a = np.array(img)[:, :, 3] > 0
    lb, n = label(a)
    if n == 0:
        return img.width / 2
    sizes = [(lb == i).sum() for i in range(1, n + 1)]
    bx = np.nonzero(lb == int(np.argmax(sizes)) + 1)[1]
    return (bx.min() + bx.max() + 1) / 2


def parse_bg(s):
    return [tuple(int(v) for v in c.split(',')) for c in s.split(';')]


def debug(sheet, bg, tol, dil, out):
    a = load(sheet, parse_bg(bg), int(tol))
    rows, lab = find_rows(a, int(dil))
    f = ImageFont.truetype('arialbd.ttf', 11)
    W = 1800
    canvas = Image.new('RGBA', (W, 12000), (40, 44, 70, 255))
    d = ImageDraw.Draw(canvas)
    y = 2
    for r, row in enumerate(rows):
        x, h = 40, 10
        d.text((2, y + 4), str(r), fill=(255, 220, 80), font=f)
        for c, (x0, y0, x1, y1, lid) in enumerate(row):
            spr = a[y0:y1, x0:x1].copy()
            spr[lab[y0:y1, x0:x1] != lid] = 0
            im = Image.fromarray(spr)
            if x + im.width > W:
                x = 40; y += h + 14; h = 10
            canvas.alpha_composite(im, (x, y + 12))
            d.text((x, y), str(c), fill=(255, 255, 255), font=f)
            x += im.width + 6
            h = max(h, im.height)
        y += h + 18
    canvas.crop((0, 0, W, y)).save(out)
    print('rows', len(rows), 'height', y)


def build(spec_path, out_dir):
    spec = json.load(open(spec_path))
    name = spec['name']
    a = load(spec['sheet'], parse_bg(spec['bg']), spec.get('tol', 0), spec.get('palette'))
    rows, lab = find_rows(a, spec.get('dilate', 2))
    mirror = spec.get('mirror', False)
    flips = {tuple(f) for f in spec.get('flip', [])}

    def crop(key):
        if key[0] == 'box':
            x0, y0, x1, y1 = spec['boxes'][key[1]]
            spr = a[y0:y1, x0:x1].copy()
            ys, xs = np.nonzero(spr[:, :, 3])
            spr = spr[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        else:
            x0, y0, x1, y1, lid = rows[key[0]][key[1]]
            spr = a[y0:y1, x0:x1].copy()
            spr[lab[y0:y1, x0:x1] != lid] = 0
        if mirror != (tuple(key) in flips):
            spr = spr[:, ::-1]
        img = Image.fromarray(np.ascontiguousarray(spr))
        img.info['anchor_x'] = body_center(img)
        return img

    def fkey(f):
        return ('box', f[1]) if f[0] == 'box' else (f[0], f[1])

    used = {}
    for an in spec['anims'].values():
        for f in an['frames']:
            k = fkey(f)
            if k not in used:
                used[k] = crop(k)
    PAD = 2
    half = max(max(i.info['anchor_x'], i.width - i.info['anchor_x']) for i in used.values())
    cw = int(np.ceil(half)) * 2 + PAD * 2
    ch = max(i.height for i in used.values()) + PAD * 2
    cols = max(1, 2048 // cw)
    keys = list(used.keys())
    atlas = Image.new('RGBA', (min(len(keys), cols) * cw, ((len(keys) + cols - 1) // cols) * ch), (0, 0, 0, 0))
    frames, fname = {}, {}
    for idx, k in enumerate(keys):
        spr = used[k]
        cx, cy = (idx % cols) * cw, (idx // cols) * ch
        atlas.alpha_composite(spr, (cx + int(round(cw / 2 - spr.info['anchor_x'])), cy + ch - PAD - spr.height))
        fname[k] = f'{name}_{k[0]}_{k[1]}'
        frames[fname[k]] = {'frame': {'x': cx, 'y': cy, 'w': cw, 'h': ch}, 'rotated': False, 'trimmed': False,
                            'spriteSourceSize': {'x': 0, 'y': 0, 'w': cw, 'h': ch}, 'sourceSize': {'w': cw, 'h': ch}}
    atlas.save(os.path.join(out_dir, f'{name}.png'))
    json.dump({'frames': frames, 'meta': {'image': f'{name}.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1',
               'credits': spec.get('credits', '')}}, open(os.path.join(out_dir, f'{name}.json'), 'w'), indent=1)

    def entry(f):
        k = fname[fkey(f)]
        return {'frame': k, 'duration': f[2] - 1} if len(f) == 3 else k

    json.dump({an_name: {'key': f'{name}_{an_name}', 'frames': [entry(f) for f in an['frames']],
                         'frameRate': an.get('fps', 1000), 'repeat': an['repeat']} for an_name, an in spec['anims'].items()},
              open(os.path.join(out_dir, f'{name}_anims.json'), 'w'), indent=1)
    print(name, 'atlas', atlas.size, 'cell', cw, ch, 'frames', len(frames))


if __name__ == '__main__':
    if sys.argv[1] == 'debug':
        debug(*sys.argv[2:7])
    else:
        build(sys.argv[2], sys.argv[3])

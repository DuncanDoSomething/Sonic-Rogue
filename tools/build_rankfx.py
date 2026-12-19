"""
Bouwt src/assets/rankfx.png + rankfx.json (Phaser-atlas) voor de ranks per wave, de rank-meter en de zone-uitslag.

Bronnen (door Duncan gestuurd, 19 dec 2026), in ../SonicRush (buiten de repo, met credits.txt):
  rush_misc_items.png    Sonic Rush "misc items", ripped by Flare: cijfers, ring, klokje
  rush_tension_bars.png  Sonic Rush tension bars, ripped by tsukiru: segmenten, ster-frames, CONTINUE
  sa2/sa2_hud.png        Sonic Advance 2 HUD, ripped by Flare, rearranged by Stonie: GOT THROUGH, letters, namen
  rank_S/A/B/C.png       de rank-letters (27x27) uit Sonic Rush, door riders940 op de Sonic fandom wiki gezet
  rush_goal_rings.png    Sonic Rush goal rings, ripped by Spitfya: de draaiende ring met de ster en de fonkels
Draaien: python tools/build_rankfx.py (vanuit de repo).
"""
import json
import os
from collections import deque
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
SRC = os.path.join(os.path.dirname(REPO), 'SonicRush')
OUT = os.path.join(REPO, 'src', 'assets')

LAV = {(203, 199, 222)}
GREEN = {(0, 152, 0)}
RINGBG = {(66, 214, 255), (29, 122, 167)}
MAG = {(255, 0, 255), (0, 152, 0)}
SA2 = {(122, 0, 122), (255, 0, 255)}

frames = {}


def clean(im, bgs):
    im = im.convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][:3] in bgs:
                px[x, y] = (0, 0, 0, 0)
    return im


def cut(sheet, box, bgs, name):
    frames[name] = clean(sheet.crop(box), bgs)


def shrink(im, n):
    """Kleiner zonder dat de pixels rafelen: het gemiddelde (met alfa), dan elke pixel terug naar de dichtstbijzijnde
    kleur van de sprite zelf, en half doorzichtig wordt heel of weg."""
    a = np.array(im).astype(float)
    pal = np.unique(a[a[:, :, 3] > 0][:, :3], axis=0)
    b = np.array(im.convert('RGBa').resize((n, n), Image.BOX).convert('RGBA')).astype(float)
    idx = np.abs(b[:, :, None, :3] - pal[None, None, :, :]).sum(axis=3).argmin(axis=2)
    out = np.zeros((n, n, 4), dtype=np.uint8)
    out[..., :3] = pal[idx]
    out[..., 3] = np.where(b[:, :, 3] >= 128, 255, 0)
    return Image.fromarray(out)


def comps(sheet, region, bgs, minpx=8):
    """Losse stukken (8-buren) in een gebied, van links naar rechts per rij."""
    px = sheet.load()
    x0, y0, x1, y1 = region
    seen, out = set(), []
    for y in range(y0, y1):
        for x in range(x0, x1):
            if (x, y) in seen or px[x, y][:3] in bgs:
                continue
            q, pts = deque([(x, y)]), []
            seen.add((x, y))
            while q:
                cx, cy = q.popleft()
                pts.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        n = (cx + dx, cy + dy)
                        if x0 <= n[0] < x1 and y0 <= n[1] < y1 and n not in seen and px[n][:3] not in bgs:
                            seen.add(n)
                            q.append(n)
            if len(pts) >= minpx:
                xs = [p[0] for p in pts]
                ys = [p[1] for p in pts]
                out.append((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
    return sorted(out, key=lambda b: b[0])


def star_frames(sheet, y0, count, prefix):
    """Ster-frames op de magenta stroken: elk frame staat in een vaste cel van 23x24 (om de 24 px vanaf x = 12).
    Hele cellen knippen houdt de uitlijning van de game: de medaille staat in elk frame op dezelfde plek
    (bijgesneden frames schoven heen en weer, Duncan zag de ster haperen)."""
    for k in range(count):
        x0 = 12 + 24 * k
        cut(sheet, (x0, y0, x0 + 23, y0 + 24), MAG, f'{prefix}{k}')


def make_ss(s_icon, extra=10, dy=1):
    """SS (duo zonder klap, Duncan): de S-tegel breder gemaakt, met twee S-letters over elkaar (zoals zijn voorbeeld,
    maar alleen de letters). De achterste iets donkerder, de voorste met een zwart randje waar hij over de andere valt."""
    w0, h = s_icon.size
    px = s_icon.load()
    red = (189, 0, 0, 255)
    inside = lambda x, y: 3 <= x <= 22 and 4 <= y <= 22
    glyph = {(x, y): px[x, y] for y in range(h) for x in range(w0) if inside(x, y) and px[x, y] != red and px[x, y][3]}
    # lege tegel: de letter eruit, en dan in het midden breder (kolom 12 herhalen)
    empty = s_icon.copy()
    ep = empty.load()
    for (x, y) in glyph:
        ep[x, y] = red
    w = w0 + extra
    tile = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    tp = tile.load()
    for x in range(w):
        sx = x if x <= 12 else (12 if x < 12 + extra else x - extra)
        for y in range(h):
            tp[x, y] = ep[sx, y]
    # achterste S: oranje (zoals de schaduw in Duncans voorbeeld), de voorste blijft geel
    back = set()
    for (x, y), c in glyph.items():
        tp[x, y] = (min(255, c[0]), int(c[1] * 0.72), int(c[2] * 0.35), 255)
        back.add((x, y))
    # voorste S: een zwart randje alleen waar hij over de achterste valt, dan de letter zelf
    front = {(x + extra, y + dy): c for (x, y), c in glyph.items() if y + dy <= 22}
    for (x, y) in front:
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1), (x - 1, y - 1), (x - 1, y + 1)):
            if (nx, ny) not in front and (nx, ny) in back:
                tp[nx, ny] = (0, 0, 0, 255)
    for (x, y), c in front.items():
        tp[x, y] = c
    return tile


def main():
    misc = Image.open(os.path.join(SRC, 'rush_misc_items.png')).convert('RGB')
    ten = Image.open(os.path.join(SRC, 'rush_tension_bars.png')).convert('RGB')
    sa2 = Image.open(os.path.join(SRC, 'sa2', 'sa2_hud.png')).convert('RGB')

    # rank-letters
    for r in 'SABC':
        frames[f'rank_{r}'] = Image.open(os.path.join(SRC, f'rank_{r}.png')).convert('RGBA')
    frames['rank_SS'] = make_ss(frames['rank_S'])
    # Rush: cijfers, klokje, ring (zonder het begin van de balk ernaast)
    digits = [(16, 26), (27, 34), (35, 44), (45, 54), (55, 65), (66, 76), (77, 87), (88, 98), (99, 109), (110, 120)]
    for i, (a, b) in enumerate(digits):
        cut(misc, (a, 14, b, 26), LAV, f'rd{i}')
    cut(misc, (143, 37, 159, 53), LAV, 'clock')
    ring = clean(misc.crop((167, 14, 183, 34)), LAV)
    rp = ring.load()
    for y in range(ring.height):
        for x in range(14, ring.width):
            if rp[x, y][:3] == (0, 0, 0):
                rp[x, y] = (0, 0, 0, 0)
    frames['ring'] = ring
    # Rush: de vier segmenten van de tension-meter, de ster-frames, CONTINUE met haken
    for name, x in zip(['white', 'blue', 'yellow', 'red'], [12, 36, 60, 84]):
        cut(ten, (x, 5, x + 19, 12), GREEN, f'pill_{name}')
    star_frames(ten, 20, 3, 'star_a')
    star_frames(ten, 52, 14, 'star_b')
    star_frames(ten, 84, 7, 'star_c')
    cut(ten, (643, 103, 705, 114), GREEN, 'continue_on')
    cut(ten, (638, 99, 710, 107), GREEN, 'bracket_top')
    cut(ten, (638, 123, 710, 131), GREEN, 'bracket_bottom')
    # (de haken lopen over de knop heen: alleen hun eigen pixels houden)
    for key, box in (('bracket_top', (638, 99, 710, 107)), ('bracket_bottom', (638, 123, 710, 131))):
        im = frames[key]
        p = im.load()
        for y in range(im.height):
            for x in range(im.width):
                if box[0] + x >= 643 and box[0] + x < 705 and 103 <= box[1] + y < 114 and p[x, y][3]:
                    p[x, y] = (0, 0, 0, 0)
    # Sonic Rush: de goal ring met de ster (11 frames van 64x64) en de fonkels als je hem pakt (8 van 32x24)
    goal = Image.open(os.path.join(SRC, 'rush_goal_rings.png')).convert('RGB')
    for k in range(11):
        cut(goal, (15 + 66 * k, 282, 15 + 66 * k + 64, 346), RINGBG, f'gring_{k}')
    # voor de Sonic Factory een maatje kleiner (Duncan: "de ring kan ook iets kleiner"): 48x48 in plaats van 64x64
    for k in range(11):
        frames[f'gring48_{k}'] = shrink(frames[f'gring_{k}'], 48)
    for k in range(8):
        cut(goal, (15 + 34 * k, 242, 15 + 34 * k + 32, 266), RINGBG, f'gspark_{k}')
    # SA2: GOT THROUGH, BOSS DESTROYED
    cut(sa2, (33, 265, 141, 279), SA2, 'got_through')
    cut(sa2, (42, 281, 184, 295), SA2, 'boss_destroyed')
    # SA2: het gele lettertype van TIME BONUS (A-Z, -, !)
    row1 = comps(sa2, (0, 372, 240, 388), SA2)
    row2 = comps(sa2, (0, 388, 240, 403), SA2)
    assert len(row1) == 18, row1
    for ch, b in zip('ABCDEFGHIJKLMNOPQR', row1):
        cut(sa2, (b[0], 374, b[2], 387), SA2, f'y_{ch}')
    letters2 = [b for b in row2 if b[3] - b[1] > 8]
    for ch, b in zip('STUVWXYZ', letters2[:8]):
        cut(sa2, (b[0], 389, b[2], 402), SA2, f'y_{ch}')
    # SA2: de witte letters (voor namen die SA2 niet heeft, zoals SHADOW en SILVER)
    w1 = comps(sa2, (0, 405, 240, 421), SA2)
    w2 = comps(sa2, (0, 421, 172, 437), SA2)
    assert len(w1) == 15 and len(w2) == 11, (len(w1), len(w2))
    for ch, b in zip('ABCDEFGHIJKLMNO', w1):
        cut(sa2, (b[0], 406, b[2], 420), SA2, f'w_{ch}')
    for ch, b in zip('PQRSTUVWXYZ', w2):
        cut(sa2, (b[0], 422, b[2], 436), SA2, f'w_{ch}')
    # SA2: de namen in kleur
    for name, box in (('sonic', (12, 209, 72, 231)), ('cream', (81, 209, 149, 231)), ('tails', (159, 209, 217, 231)),
                      ('knuckles', (47, 233, 119, 255)), ('amy', (133, 233, 178, 255))):
        cut(sa2, box, SA2, f'name_{name}')

    # alles in één atlas (planken van links naar rechts, 1 px tussenruimte)
    W, x, y, row, place = 256, 1, 1, 0, {}
    for name, im in frames.items():
        if x + im.width + 1 > W:
            x, y, row = 1, y + row + 1, 0
        place[name] = (x, y)
        x += im.width + 1
        row = max(row, im.height)
    H = y + row + 1
    sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out = {'frames': {}, 'meta': {'image': 'rankfx.png', 'size': {'w': W, 'h': H}, 'scale': '1',
                                  'note': 'Sonic Rush (Flare, tsukiru) and Sonic Advance 2 (Flare, Stonie) sprites; see tools/build_rankfx.py'}}
    for name, im in frames.items():
        px, py = place[name]
        sheet.alpha_composite(im, (px, py))
        out['frames'][name] = {'frame': {'x': px, 'y': py, 'w': im.width, 'h': im.height}, 'rotated': False, 'trimmed': False,
                               'spriteSourceSize': {'x': 0, 'y': 0, 'w': im.width, 'h': im.height}, 'sourceSize': {'w': im.width, 'h': im.height}}
    sheet.save(os.path.join(OUT, 'rankfx.png'))
    with open(os.path.join(OUT, 'rankfx.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, indent=1)
    print(f'{len(frames)} frames, atlas {W}x{H}')


if __name__ == '__main__':
    main()

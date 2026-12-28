"""De Hyper Eggrobo (de echte eindbaas van Sonic Advance 3): de laatste twee delen van het laatste gevecht (wave 90).

Bron: tools/eggbosses/sheets/hyper_eggrobo.png, rip van raidlandguy. Alles komt van dat blad; met code gemaakt zijn alleen de
kapotte cockpit (in de kleuren van het blad), de randjes om een vuist, de eigen kleur van elke vuist en de lichte (geraakte) robot.

Gebruik: python tools/build_hyperrobo.py
Maakt:   src/assets/hyperrobo.png/.json/_anims.json

De frames van een vuist en van de cockpit zijn even groot voor de game (sourceSize), ook als de hand opengaat en er buiten steekt:
zo blijft het midden altijd op dezelfde plek (Phaser kent dat als "trimmed", ook met een negatieve plek).
"""
import json, os
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'src', 'assets')
SHEET = os.path.join(ROOT, 'tools', 'eggbosses', 'sheets', 'hyper_eggrobo.png')
src = Image.open(SHEET).convert('RGB')
INK = (33, 16, 8)


def cell(x, y, w, h, *extra):
    """Een vakje van het blad, met de achtergrond (en de kleuren in `extra`) doorzichtig."""
    a = np.array(src.crop((x, y, x + w, y + h)).convert('RGBA'))
    for bg in [(0, 127, 70), *extra]:
        a[np.all(a[..., :3] == bg, axis=2)] = 0
    return Image.fromarray(a)


def swap(im, colors):
    a = np.array(im)
    out = a.copy()
    for old, new in colors.items():
        out[np.all(a[..., :3] == old, axis=2) & (a[..., 3] > 0), :3] = new
    return Image.fromarray(out)


def tight(im):
    """Alleen het deel met pixels, en waar dat zat."""
    x0, y0, x1, y1 = im.getbbox()
    return im.crop((x0, y0, x1, y1)), x0, y0


def outline(im, color, r=2):
    """Een rand van `r` pixels om het plaatje heen (alleen de rand)."""
    a = np.pad(np.array(im)[..., 3] > 0, r)
    big = a.copy()
    for dx in range(-r, r + 1):
        for dy in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r + 1:
                big |= np.roll(np.roll(a, dx, 1), dy, 0)
    out = np.zeros(a.shape + (4,), np.uint8)
    out[big & ~a] = (*color, 255)
    return Image.fromarray(out)


# ------------------------------------------------------------------ de vuisten
# (naam, plaatje, plek van de linkerbovenhoek ten opzichte van het vaste vak, maat van dat vak)
frames = []
FIST = (54, 47)
# De twee handen zijn in de game twee vijanden, dus het licht bij de pols en het paneel op de rug van de hand krijgen de kleur van hun type:
# de Smash Fist (links, POWER) rood, de Jammer Fist (rechts, FLY) geel. Het staal blijft zoals op het blad.
RED = {'light': {(189, 115, 0): (181, 16, 16), (255, 181, 0): (255, 66, 49), (255, 239, 0): (255, 165, 132)}, 'panel': (148, 33, 33), 'edge': (222, 90, 74)}
GOLD = {'light': {(189, 115, 0): (222, 140, 0), (255, 181, 0): (255, 206, 33), (255, 239, 0): (255, 247, 132)}, 'panel': (181, 123, 8), 'edge': (247, 206, 74)}


def paint(im, colors, at):
    """Het paneel rond `at` (een vlak in een kleur, met een donkere lijn eromheen) in de kleur van de vuist, met links en boven een lichte rand."""
    im = swap(im, colors['light'])
    if at is None:
        return im
    a = np.array(im)
    base, seen, todo = tuple(a[at[1], at[0], :3]), set(), [at]
    while todo:
        x, y = todo.pop()
        if (x, y) in seen or tuple(a[y, x, :3]) != base:
            continue
        seen.add((x, y))
        todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    x0, y0 = min(x for x, _ in seen), min(y for _, y in seen)
    for x, y in seen:
        a[y, x, :3] = colors['edge'] if x == x0 or y == y0 else colors['panel']
    return Image.fromarray(a)


# (waar het paneel zit: alleen op de vuist en op de hand die bijna dicht is, gemeten in het vakje van het blad)
HANDS = [('smash', 296, [0, 1, 2, 3, 4], (3, 7), RED, {4: (33, 30), 3: (27, 30)}), ('jam', 440, [4, 3, 2, 1, 0], (7, 7), GOLD, {4: (30, 30), 3: (36, 30)})]
for name, y, order, (ox, oy), colors, panel in HANDS:
    for i, col in enumerate(order):
        # (0 = open hand, 3 = bijna dicht, 4 = de vuist: dat is zijn gewone stand)
        im, x0, y0 = tight(paint(cell(24 + 72 * col, y, 64, 64), colors, panel.get(i)))
        lit, _, _ = tight(cell(24 + 72 * col, y + 72, 64, 64))
        at = (x0 - ox, y0 - oy)
        frames.append((f'hr_{name}_idle_0' if i == 4 else f'hr_{name}_turn_{i}', im, at, FIST))
        frames.append((f'hr_{name}_lit_{i}', lit, at, FIST))
        if i == 4:
            for n, c in [('gold', (255, 226, 60)), ('warn', (255, 106, 40))]:
                frames.append((f'hr_{name}_{n}', outline(im, c), (at[0] - 2, at[1] - 2), FIST))

# ------------------------------------------------------------------ de robot
body = cell(24, 120, 224, 168)
GRAY = [INK, (57, 49, 49), (74, 66, 66), (90, 82, 82), (99, 99, 99), (132, 132, 132), (173, 173, 173), (214, 214, 214), (255, 255, 255)]
# (zo maakt het blad zelf zijn geraakte vuisten: donker wordt licht en andersom)
LIT = {INK: (255, 255, 255), (57, 49, 49): (214, 214, 214), (74, 66, 66): (173, 173, 173), (90, 82, 82): (132, 132, 132), (132, 132, 132): (99, 99, 99),
       (173, 173, 173): (132, 132, 132), (214, 214, 214): (173, 173, 173)}
body_lit = swap(body, LIT)
frames += [('hr_body', body, (0, 0), body.size), ('hr_body_lit', body_lit, (0, 0), body.size)]


def cockpit():
    """Het kapotte raam: scherven in de rand, donker binnenwerk met een stoel en twee rode lampen."""
    g = np.array(cell(256, 120, 32, 32))
    m = g[..., 3] > 0
    o = g.copy()
    DARK, SEAT, SEAT2 = (49, 33, 41, 255), (82, 66, 74, 255), (115, 99, 107, 255)
    GLASS, RED, RED2, ORANGE = (189, 255, 255, 255), (198, 33, 33, 255), (115, 0, 0, 255), (255, 115, 0, 255)
    left = {1: 3, 2: 4, 3: 5, 4: 6, 5: 5, 6: 4, 7: 3, 8: 2, 9: 2, 10: 4, 11: 5, 12: 3, 13: 2, 14: 1, 15: 1, 16: 3, 17: 4, 18: 2, 19: 1, 20: 0, 21: 0}
    right = {1: 3, 2: 4, 3: 5, 4: 6, 5: 7, 6: 5, 7: 4, 8: 3, 9: 2, 10: 1, 11: 2, 12: 3, 13: 5, 14: 6, 15: 4, 16: 2, 17: 1, 18: 1, 19: 3, 20: 2, 21: 0}
    middle = {10: (13, 18), 11: (13, 18), 12: (14, 17), 13: (15, 16), 14: (15, 15)}
    for y in range(1, 29):
        xs = np.flatnonzero(m[y])
        if not len(xs):
            continue
        l, r = xs[0], xs[-1]
        for x in xs:
            if y >= 22 and tuple(g[y, x, :3]) == INK:
                continue
            a = x - l if x < 16 else r - x
            k = (left if x < 16 else right).get(y, 0)
            mid = y in middle and middle[y][0] <= x <= middle[y][1]
            if y < 22 and (a < k or mid):
                if a == k - 1 and not mid and y % 3 == 0:
                    o[y, x] = GLASS
                continue
            c = (*INK, 255) if y < 9 else DARK
            if 9 <= x <= 22 and 9 <= y <= 24:
                c = SEAT
            if x in (9, 22) and 10 <= y <= 24:
                c = SEAT2
            o[y, x] = c
    for x, y in [(9, 8), (22, 8)]:
        for dx, dy, c in [(0, 0, ORANGE), (1, 0, RED), (-1, 0, RED), (0, 1, RED2), (0, -1, RED2)]:
            if m[y + dy, x + dx]:
                o[y + dy, x + dx] = c
    return Image.fromarray(o)


# De kop van de robot met het open raam en Eggman erin: dat is de vijand van het laatste deel. Hij ligt precies over de romp heen.
HEAD = [(88, 17), (90, 17), (99, 27), (101, 24), (111, 18), (112, 18), (122, 24), (124, 27), (133, 17), (135, 17), (135, 36), (133, 45), (138, 55), (138, 66),
        (133, 72), (126, 80), (97, 80), (90, 72), (85, 66), (85, 55), (90, 45), (88, 36)]
HX, HY, EGG = 85, 30, (54, 52)
mask = Image.new('L', body.size)
ImageDraw.Draw(mask).polygon(HEAD, fill=255)
opened, face = cockpit(), [cell(24 + 40 * i, 96, 32, 16) for i in range(8)]


def egg(base, i):
    im = base.copy()
    im.paste(opened, (96, 40), opened)
    if i is not None:
        im.paste(face[i], (96, 52), face[i])
    out = Image.new('RGBA', body.size)
    out.paste(im, (0, 0), mask)
    a = np.array(out)
    a[np.array(im)[..., 3] == 0] = 0
    return tight(Image.fromarray(a))


# (gezichten op het blad: 0 stil, 1 en 6 grijns, 2 lacht, 3 en 4 geraakt, 5 schrikt met zijn bril omhoog, 7 in het donker)
for n, base, i in [('idle_0', body, 6), ('idle_1', body, 0), ('laugh_0', body, 1), ('laugh_1', body, 2), ('hurt_0', body_lit, 3), ('hurt_1', body, 5), ('scare_0', body, 5),
                   ('dark_0', body, 7), ('empty_0', body, None)]:
    im, x0, y0 = egg(base, i)
    frames.append((f'hr_egg_{n}', im, (x0 - HX, y0 - HY), EGG))

# ------------------------------------------------------------------ de kleine dingen
for i, y in enumerate([160, 192]):
    mine = cell(256, y, 32, 32, (0, 255, 144))
    im, x0, y0 = tight(mine)
    frames.append((f'hr_mine_{i}', im, (x0 - 4, y0 - 4), (24, 24)))
plat = cell(256, 224, 56, 24)
frames.append(('hr_plat', plat, (0, 0), plat.size))

# ------------------------------------------------------------------ inpakken (hoog naar laag, in rijen)
W, x, y, row = 456, 0, 0, 0
order, spots = sorted(range(len(frames)), key=lambda i: -frames[i][1].height), {}
for i in order:
    im = frames[i][1]
    if x + im.width > W:
        x, y, row = 0, y + row + 2, 0
    spots[i] = (x, y)
    x += im.width + 2
    row = max(row, im.height)
sheet = Image.new('RGBA', (W, y + row))
out = {}
for i, (name, im, (ox, oy), (w, h)) in enumerate(frames):
    sheet.paste(im, spots[i])
    out[name] = {'frame': {'x': spots[i][0], 'y': spots[i][1], 'w': im.width, 'h': im.height}, 'rotated': False, 'trimmed': (ox, oy) != (0, 0) or im.size != (w, h),
                 'spriteSourceSize': {'x': ox, 'y': oy, 'w': im.width, 'h': im.height}, 'sourceSize': {'w': w, 'h': h}}
sheet.save(os.path.join(A, 'hyperrobo.png'), optimize=True)
json.dump({'frames': out, 'meta': {'image': 'hyperrobo.png', 'size': {'w': W, 'h': sheet.height}, 'scale': '1',
           'credits': 'Hyper Eggrobo (Sonic Advance 3) ripped by raidlandguy'}}, open(os.path.join(A, 'hyperrobo.json'), 'w', newline='\n'), indent=1)

anims = {}
def anim(key, names, rate, repeat=0):
    anims[key] = {'key': key, 'frames': names, 'frameRate': rate, 'repeat': repeat}
for n in ('smash', 'jam'):
    p = f'hr_{n}_'
    turn = [f'{p}turn_{i}' for i in range(4)]
    anim(p + 'idle', [p + 'idle_0'], 1, -1)
    anim(p + 'hurt', [p + 'lit_4', p + 'idle_0'], 16, -1)
    anim(p + 'open', [p + 'idle_0', *turn[::-1]], 16)
    anim(p + 'close', [*turn, p + 'idle_0'], 20)
    anim(p + 'spin', [*turn, p + 'idle_0', *turn[::-1][:-1]], 14, -1)
    anim(p + 'ko', [p + 'lit_4', p + 'idle_0', p + 'lit_3', p + 'turn_3', p + 'lit_2', p + 'turn_2', p + 'lit_1', p + 'turn_1', p + 'lit_0', p + 'turn_0'], 16)
anim('hr_egg_idle', ['hr_egg_idle_0'] * 5 + ['hr_egg_idle_1'] * 2, 3, -1)
anim('hr_egg_laugh', ['hr_egg_laugh_0', 'hr_egg_laugh_1'], 9, -1)
anim('hr_egg_hurt', ['hr_egg_hurt_0', 'hr_egg_hurt_1'], 16, -1)
anim('hr_egg_attack', ['hr_egg_laugh_1'], 1, -1)
anim('hr_egg_scare', ['hr_egg_scare_0'], 1, -1)
anim('hr_egg_ko', ['hr_egg_hurt_0', 'hr_egg_scare_0'], 14, -1)
anim('hr_mine', ['hr_mine_0', 'hr_mine_1'], 8, -1)
json.dump(anims, open(os.path.join(A, 'hyperrobo_anims.json'), 'w', newline='\n'), indent=1)
print('ok', sheet.size, len(out), 'frames', os.path.getsize(os.path.join(A, 'hyperrobo.png')), 'bytes')

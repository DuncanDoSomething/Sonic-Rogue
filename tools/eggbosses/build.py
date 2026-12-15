"""
Eggman's machines (main boss, per zone): bakes every pose into one atlas with a per-frame anchor.

Bron: GBA-rips van Sonic Advance 2/3 (zie tools/eggbosses/parts/fNNN/*.png, uitgeknipt uit de sheets van
Flare, raidlandguy, SkyLights, Yo-Yo Boy en Sonikku). De machines zijn in elkaar gezet door de onderdelen
tegen de complete boss-sprites op de Sonic-wiki te matchen.

Elke frame krijgt een "anchor" (Phaser: customPivot) op de voet van de machine, zodat frames van
verschillende grootte (een kanon dat vuurt, een machine zonder vuist) precies op dezelfde plek blijven staan.

Draaien:  python tools/eggbosses/build.py
Schrijft: src/assets/eggbosses.png, eggbosses.json, eggbosses_anims.json
"""
import json
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'src', 'assets')
_cache = {}


def part(i, spec):
    key = (i, str(spec))
    if key in _cache:
        return _cache[key]
    s = str(spec)
    k = int(''.join(c for c in s.split('r')[0] if c.isdigit()))
    im = Image.open(os.path.join(HERE, 'parts', f'f{i}', f'{k:02d}.png')).convert('RGBA')
    if 'f' in s:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if 'v' in s:
        im = im.transpose(Image.FLIP_TOP_BOTTOM)
    if 'r' in s:
        im = im.rotate(float(s.split('r')[1]), expand=True, resample=Image.NEAREST)
    _cache[key] = im
    return im


def white(im):
    w = Image.new('RGBA', im.size, (255, 255, 255, 0))
    w.putalpha(im.getchannel('A'))
    return w


def darken(im, a):
    t = Image.new('RGBA', im.size, (40, 30, 30, 0))
    t.putalpha(im.getchannel('A'))
    return Image.blend(im, t, a)


def render(ops, pad=200):
    """ops: (i, spec, x, y[, flash, dark]) in machine coords -> (image, offset of machine origin in image)."""
    c = Image.new('RGBA', (600, 600), (0, 0, 0, 0))
    for op in ops:
        i, spec, x, y = op[:4]
        fl = op[4] if len(op) > 4 else 0
        dk = op[5] if len(op) > 5 else 0
        im = part(i, spec)
        if dk:
            im = darken(im, dk)
        if fl:
            im = white(im)
        layer = Image.new('RGBA', c.size, (0, 0, 0, 0))
        layer.paste(im, (x + pad, y + pad), im)
        c.alpha_composite(layer)
    bb = c.getbbox()
    return c.crop(bb), (pad - bb[0], pad - bb[1])


FRAMES = {}   # name -> (image, anchor_x, anchor_y) in px
ANIMS = {}


def add(name, ops, foot):
    im, (ox, oy) = render(ops)
    FRAMES[name] = (im, ox + foot[0], oy + foot[1])


def anim(key, frames, rate, repeat=-1):
    ANIMS[key] = {'key': key, 'frames': frames, 'frameRate': rate, 'repeat': repeat}


def boss(key, foot, poses, anims):
    """poses: name -> ops; anims: name -> (pose names, fps, repeat)"""
    for n, ops in poses.items():
        add(f'eb_{key}_{n}', ops, foot)
    for n, (fr, rate, rep) in anims.items():
        anim(f'eb_{key}_{n}', [f'eb_{key}_{f}' for f in fr], rate, rep)


# ============================================================ Egg Hammer Tank II (Leaf Forest)
def hammer2(face=2, bob=0, fl=0, dk=0, hammer=True, wheel=21):
    o = []
    if hammer:
        o.append((139, '16r90', 6, 0 + bob, fl, dk))
    o += [(139, 7, 4, 21 + bob, fl, dk)]
    if face is not None:
        o.append((139, face, 26, 28 + bob, fl, dk))
    for bx, by in ((33, 41), (44, 37), (28, 46), (39, 45)):
        o.append((139, 15, bx, by + bob, fl, dk))
    o += [(139, 36, 45, 22 + bob, fl, dk), (139, 18, 44, 5 + bob, fl, dk),
          (139, wheel, 3, 63, fl, dk), (139, wheel, 49, 62, fl, dk)]
    return o


boss('hammer2', (38, 85), {
    'idle_0': hammer2(), 'idle_1': hammer2(bob=1), 'idle_2': hammer2(face=6), 'idle_3': hammer2(face=6, bob=1),
    'hurt_0': hammer2(face=13, fl=1), 'hurt_1': hammer2(face=13),
    'laugh_0': hammer2(face=11), 'laugh_1': hammer2(face=12),
    'swing_0': hammer2(face=11, hammer=False), 'swing_1': hammer2(face=12, hammer=False),
    'dead_0': hammer2(face=None, dk=0.55), 'ko_0': hammer2(face=14, dk=0.3),
}, {
    'idle': (['idle_0', 'idle_1', 'idle_0', 'idle_1', 'idle_0', 'idle_1', 'idle_2', 'idle_3'], 5, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
    'swing': (['swing_0', 'swing_1'], 6, -1),
})
add('eb_fx_hammer', [(139, '16r90', 0, 0)], (22, 22))
add('eb_fx_chain', [(139, 17, 0, 0)], (8, 8))


# ============================================================ Egg Hammer 3 (Route 99, de intro-boss op wave 10)
def hammer3(face=10, fl=0, dk=0, b=0, head=True):
    # b = ademhaling: de kop zakt b px, de kettingballen veren mee (de onderste het minst)
    o = [(143, 24, 2, 102, fl, dk)]
    if not head:
        return o
    for y, k in ((87, 1 / 3), (75, 2 / 3), (63, 1)):
        o.append((143, 21, 46, y + round(b * k), fl, dk))
    return o + [(143, face, 33, 2 + b, fl, dk), (143, 20, 5, 14 + b, fl, dk)]


boss('hammer3', (50, 126), {
    'idle_0': hammer3(), 'idle_1': hammer3(b=1), 'idle_2': hammer3(b=2), 'idle_3': hammer3(face=11, b=3),
    'hurt_0': hammer3(face=13, fl=1), 'hurt_1': hammer3(face=13), 'hurt_2': hammer3(face=15),
    'laugh_0': hammer3(face=11), 'laugh_1': hammer3(face=12, b=2),
    'swing_0': hammer3(head=False),
    'dead_0': hammer3(face=90, dk=0.55), 'ko_0': hammer3(face=16, dk=0.3),
}, {
    'idle': (['idle_0', 'idle_1', 'idle_2', 'idle_3', 'idle_3', 'idle_2', 'idle_1', 'idle_0'], 7, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_2'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
    'swing': (['swing_0'], 6, -1),
})
# de losse kop (met Eggman erin) en een kettingschakel, voor de zwaai; anker = het midden van de hamer
add('eb_fx_h3head', [(143, 17, 28, -12), (143, 20, 0, 0)], (48, 24))
add('eb_fx_h3link', [(143, 21, 0, 0)], (7, 7))


# ============================================================ Egg Bomber Tank (Hot Crater)
def bomber(face=0, fl=0, dk=0, cannon=38, wheel=20):
    back = dk + 0.3 if dk else 0.45
    o = [(138, 20, -1, 50, fl, back), (138, f'{cannon}r-30', -1, 8, fl, dk)]
    if face is not None:
        o.append((138, face, 39, 0, fl, dk))
    o.append((138, 7, 20, 0, fl, dk))
    o += [(138, wheel, x, 52, fl, dk) for x in (12, 42, 72)]
    return o


boss('bomber', (50, 79), {
    'idle_0': bomber(), 'idle_1': bomber(face=4),
    'hurt_0': bomber(face=3, fl=1), 'hurt_1': bomber(face=3),
    'laugh_0': bomber(face=1), 'laugh_1': bomber(face=2),
    'fire_0': bomber(face=1, cannon=39), 'fire_1': bomber(face=1, cannon=40), 'fire_2': bomber(face=2, cannon=41),
    'fire_3': bomber(face=2, cannon=42),
    'dead_0': bomber(face=None, dk=0.55), 'ko_0': bomber(face=5, dk=0.3),
}, {
    'idle': (['idle_0'] * 7 + ['idle_1'], 5, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
    'fire': (['fire_0', 'fire_1', 'fire_2', 'fire_3', 'idle_0'], 12, 0),
})
for n, k in enumerate((48, 49, 50, 51)):
    add(f'eb_fx_bomb_{n}', [(138, k, 0, 0)], (10, 10))
anim('eb_fx_bomb', [f'eb_fx_bomb_{n}' for n in range(4)], 12)
for n, k in enumerate((52, 53, 54, 55, 56, 57)):
    im = part(138, k)
    add(f'eb_fx_pillar_{n}', [(138, k, 0, 0)], (im.width // 2, im.height))
anim('eb_fx_pillar', [f'eb_fx_pillar_{n}' for n in range(6)], 14, 0)
for n, k in enumerate((59, 60, 61, 62, 63)):
    im = part(138, k)
    add(f'eb_fx_boom_{n}', [(138, k, 0, 0)], (im.width // 2, im.height // 2))
anim('eb_fx_boom', [f'eb_fx_boom_{n}' for n in range(5)], 14, 0)
for n, k in enumerate((72, 73, 74, 75, 76)):
    im = part(138, k)
    add(f'eb_fx_pop_{n}', [(138, k, 0, 0)], (im.width // 2, im.height // 2))
anim('eb_fx_pop', [f'eb_fx_pop_{n}' for n in range(5)], 14, 0)


# ============================================================ Egg Totem (Music Plant)
DISCS = [22, 23, 24, 25]


def totem(face=0, fl=0, dk=0, rot=0, gone=(), zap=None, wheel=8):
    o = [(140, 16, 13, 90, fl, dk), (140, 34, 7, 75, fl, dk), (140, wheel, 44, 79, fl, dk)]
    if zap is not None:
        o.append((140, zap, 28, 34, fl, dk))
    k = DISCS[rot % 4]
    w = part(140, k).width
    for n, dy in enumerate((63, 47, 31)):
        if n not in gone:
            o.append((140, k, (77 - w) // 2, dy, fl, dk))
    if face is not None:
        o.append((140, face, 25, 0, fl, dk))
    o.append((140, 26, 11, 7, fl, dk))
    return o


boss('totem', (38, 106), {
    **{f'idle_{r}': totem(rot=r) for r in range(4)},
    'hurt_0': totem(face=3, fl=1), 'hurt_1': totem(face=3),
    'laugh_0': totem(face=1), 'laugh_1': totem(face=2),
    **{f'throw_{n}': totem(face=1, rot=n, gone=(2,), zap=27 + n) for n in range(4)},
    'dead_0': totem(face=None, dk=0.55), 'ko_0': totem(face=4, dk=0.3),
}, {
    'idle': ([f'idle_{r}' for r in range(4)], 8, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
    'throw': ([f'throw_{n}' for n in range(4)], 12, -1),
})
for r in range(4):
    k = DISCS[r]
    im = part(140, k)
    add(f'eb_fx_disc_{r}', [(140, k, 0, 0)], (im.width // 2, im.height // 2))
anim('eb_fx_disc', [f'eb_fx_disc_{r}' for r in range(4)], 14)


# ============================================================ Aero Egg (Ice Paradise): gespiegeld, de kop links
def aero(face=0, fl=0, dk=0, sw=0, bomb=True):
    def m(x, k):
        return 109 - x - part(141, k).width
    jet = 5 if bomb else 6
    o = [(141, 13, m(0, 13), 53 + sw, fl, dk)]
    for n, (bx, by) in enumerate(((21, 39), (38, 39), (55, 41))):
        o.append((141, 15, m(bx, 15), by + (sw if n == 0 else 0), fl, dk))
    if face is not None:
        o.append((141, face, m(68, face), 0, fl, dk))
    o.append((141, jet, m(48, jet), 9, fl, dk))
    return o


boss('aero', (54, 84), {
    **{f'idle_{n}': aero(sw=s) for n, s in enumerate((0, 1, 2, 1))},
    'hurt_0': aero(face=3, fl=1), 'hurt_1': aero(face=3),
    'laugh_0': aero(face=1), 'laugh_1': aero(face=2),
    'drop_0': aero(face=1, bomb=False), 'drop_1': aero(face=2, bomb=False),
    'dead_0': aero(face=None, dk=0.55), 'ko_0': aero(face=4, dk=0.3),
}, {
    'idle': ([f'idle_{n}' for n in range(4)], 6, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
    'drop': (['drop_0', 'drop_1'], 6, -1),
})
for n in range(4):
    add(f'eb_fx_aerobomb_{n}', [(141, 8 + n, 0, 0)], (6, 14))
anim('eb_fx_aerobomb', [f'eb_fx_aerobomb_{n}' for n in range(4)], 12)


# ============================================================ Egg Saucer (Sky Canyon)
def saucer(face=32, fl=0, dk=0, ring=0, fist=True, laser=False):
    o = [(142, ring, 0, 29, fl, dk), (142, 16, 45, 21, fl, dk)]
    if fist:
        o.append((142, 14 if fl else 18, 66, 0, 0, dk))
    if laser:
        o.append((142, 8, 30, 84, 0, dk))
    o += [(142, 12 if fl else 11, 69, 86, 0, dk), (142, 38 if fl else 37, 0, 64, 0, dk)]
    if face is not None and not fl:
        o.append((142, face, 8, 69, 0, dk))
    return o


boss('saucer', (55, 136), {
    **{f'idle_{r}': saucer(ring=r) for r in range(6)},
    'hurt_0': saucer(face=34, fl=1), 'hurt_1': saucer(face=34),
    'laugh_0': saucer(face=33), 'laugh_1': saucer(face=32),
    **{f'punch_{r}': saucer(face=33, ring=r, fist=False) for r in range(6)},
    'laser_0': saucer(face=33, laser=True),
    'dead_0': saucer(face=None, dk=0.55), 'ko_0': saucer(face=35, dk=0.3),
}, {
    'idle': ([f'idle_{r}' for r in range(6)], 10, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
    'punch': ([f'punch_{r}' for r in range(6)], 12, -1),
})
add('eb_fx_fist', [(142, 18, 0, 0)], (16, 16))
add('eb_fx_laser_0', [(142, 8, 0, 0)], (21, 6))
add('eb_fx_laser_1', [(142, 9, 0, 0)], (21, 6))
anim('eb_fx_laser', ['eb_fx_laser_0', 'eb_fx_laser_1'], 14)


# ============================================================ Egg Ball No.2 (Sunset Hill)
def ball(face=11, fl=0, dk=0, roll=0):
    o = [(144, 17 + roll + (4 if fl else 0), 2, 2, 0, dk)]
    if face is not None:
        o.append((144, face, 26, 6, fl, dk))
    return o


boss('ball', (41, 80), {
    **{f'idle_{n}': ball(face=f) for n, f in enumerate((11, 12, 13))},
    **{f'roll_{r}': ball(face=12, roll=r) for r in range(4)},
    'hurt_0': ball(face=14, fl=1), 'hurt_1': ball(face=14),
    'laugh_0': ball(face=12), 'laugh_1': ball(face=13),
    'dead_0': ball(face=None, dk=0.55), 'ko_0': ball(face=15, dk=0.3),
}, {
    'idle': (['idle_0', 'idle_1', 'idle_2', 'idle_1'], 5, -1),
    'roll': ([f'roll_{r}' for r in range(4)], 16, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
})


# ============================================================ Egg Chaser (Twinkle Snow)
def chaser(pod=0, fl=0, dk=0, wheel=13, broken=False):
    o = [(145, 11, x, 27, fl, dk) for x in list(range(22, 100, 8)) + list(range(174, 246, 8))]
    o += [(145, 18, 10, 27, fl, dk), (145, 19, 230, 27, fl, dk), (145, wheel, 2, 18, fl, dk), (145, wheel, 242, 18, fl, dk)]
    o.append((145, 8, 98, 22, 0, dk) if broken else (145, 7 if fl else pod, 98, 2, 0, dk))
    return o


boss('chaser', (138, 76), {
    **{f'idle_{n}': chaser(pod=p, wheel=13 + n) for n, p in enumerate((0, 1, 5, 6))},
    **{f'spin_{n}': chaser(pod=5, wheel=13 + n) for n in range(4)},
    'hurt_0': chaser(pod=4, fl=1), 'hurt_1': chaser(pod=4),
    'laugh_0': chaser(pod=5), 'laugh_1': chaser(pod=6),
    'dead_0': chaser(dk=0.5, broken=True), 'ko_0': chaser(pod=4, dk=0.3),
}, {
    'idle': ([f'idle_{n}' for n in range(4)], 6, -1),
    'spin': ([f'spin_{n}' for n in range(4)], 16, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
})
add('eb_fx_spikeball', [(145, 10, 0, 0)], (16, 16))


# ============================================================ Egg Cube (Toy Kingdom)
def cube(fl=0, dk=0, box=0, peek=0, ck=26, plane=0):
    o = []
    if peek:
        o.append((146, ck, 2 - peek, 80, 0, dk))
    coil, cap = (47, 46) if fl else (42, 41)
    o += [(146, coil, 41, 67, 0, dk), (146, coil, 41, 59, 0, dk), (146, cap, 36, 52, 0, dk),
          (146, (15 if fl else 10) + plane, 21, 2, 0, dk)]
    bx = [0, 16, 16, 16, 16][box]
    by = [0, -6, 3, 15, 19][box]
    o.append((146, box + (5 if fl else 0), 2 + bx, 55 + by, 0, dk))
    return o


boss('cube', (48, 133), {
    **{f'idle_{n}': cube(plane=p, peek=pk, ck=26 + n) for n, (p, pk) in enumerate(((0, 0), (1, 6), (2, 12), (1, 6)))},
    'hurt_0': cube(fl=1, peek=12, ck=30), 'hurt_1': cube(peek=12, ck=31),
    'laugh_0': cube(peek=12, ck=28), 'laugh_1': cube(peek=14, ck=29),
    'open_0': cube(box=1), 'open_1': cube(box=1, plane=1),
    'dead_0': cube(dk=0.55), 'ko_0': cube(peek=12, ck=32, dk=0.3),
}, {
    'idle': ([f'idle_{n}' for n in range(4)], 4, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
    'open': (['open_0', 'open_1'], 8, -1),
})
for n in range(3):
    add(f'eb_fx_rocketup_{n}', [(146, f'{20 + n}v', 0, 0)], (17, 30))
    add(f'eb_fx_rocket_{n}', [(146, 20 + n, 0, 0)], (17, 30))
anim('eb_fx_rocketup', [f'eb_fx_rocketup_{n}' for n in range(3)], 14)
anim('eb_fx_rocket', [f'eb_fx_rocket_{n}' for n in range(3)], 14)
add('eb_fx_arrow', [(146, 40, 0, 0)], (9, 20))


# ============================================================ de Egg Mobile waarmee hij vlucht
add('eb_fx_pod2_0', [(138, 85, 12, -9), (138, 83, 0, 0)], (22, 18))
add('eb_fx_pod2_1', [(138, 85, 12, -8), (138, 84, 0, 0)], (22, 18))
anim('eb_fx_pod2', ['eb_fx_pod2_0', 'eb_fx_pod2_1'], 12)
add('eb_fx_pod3_0', [(143, 4, 18, -12), (143, 1, 0, 0)], (24, 21))
add('eb_fx_pod3_1', [(143, 3, 18, -12), (143, 2, 0, 0)], (24, 21))
anim('eb_fx_pod3', ['eb_fx_pod3_0', 'eb_fx_pod3_1'], 12)


# ============================================================ pack
def pack():
    names = sorted(FRAMES, key=lambda n: -FRAMES[n][0].height)
    W = 1024
    x = y = row = 0
    pos = {}
    for n in names:
        im = FRAMES[n][0]
        if x + im.width + 1 > W:
            x, y, row = 0, y + row + 1, 0
        pos[n] = (x, y)
        x += im.width + 1
        row = max(row, im.height)
    H = y + row
    sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    frames = {}
    for n, (px, py) in pos.items():
        im, ax, ay = FRAMES[n]
        sheet.paste(im, (px, py))
        frames[n] = {
            'frame': {'x': px, 'y': py, 'w': im.width, 'h': im.height}, 'rotated': False, 'trimmed': False,
            'spriteSourceSize': {'x': 0, 'y': 0, 'w': im.width, 'h': im.height}, 'sourceSize': {'w': im.width, 'h': im.height},
            'anchor': {'x': round(ax / im.width, 5), 'y': round(ay / im.height, 5)},
        }
    sheet.save(os.path.join(OUT, 'eggbosses.png'), optimize=True)
    json.dump({'frames': frames, 'meta': {'image': 'eggbosses.png', 'size': {'w': W, 'h': H}, 'scale': '1'}},
              open(os.path.join(OUT, 'eggbosses.json'), 'w'), indent=1)
    json.dump(ANIMS, open(os.path.join(OUT, 'eggbosses_anims.json'), 'w'), indent=1)
    print(len(frames), 'frames', W, 'x', H, len(ANIMS), 'anims')


pack()

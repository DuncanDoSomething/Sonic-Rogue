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
import math
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'src', 'assets')
_cache = {}
OWN = {}      # stukken die niet uit een sheet komen (zie de Egg Cube): part('own', naam)


def part(i, spec):
    if i == 'own':
        return OWN[spec]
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


def cold(im):
    """Een schijf van de Egg Totem die uit staat: bijna zonder kleur en donker (de tekening blijft staan)."""
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a:
                lum = 0.35 * r + 0.5 * g + 0.15 * b
                px[x, y] = tuple(round((c * 0.22 + lum * 0.78) * 0.5 + t) for c, t in zip((r, g, b), (12, 12, 26))) + (a,)
    return out


def scale2x(s):
    w, h = s.size
    a, o = s.load(), Image.new('RGBA', (w * 2, h * 2))
    b = o.load()

    def g(x, y):
        return a[x, y] if 0 <= x < w and 0 <= y < h else (0, 0, 0, 0)
    for y in range(h):
        for x in range(w):
            e, up, dn, lf, rt = g(x, y), g(x, y - 1), g(x, y + 1), g(x - 1, y), g(x + 1, y)
            b[2 * x, 2 * y] = lf if lf == up and up != rt and lf != dn else e
            b[2 * x + 1, 2 * y] = rt if up == rt and up != lf and rt != dn else e
            b[2 * x, 2 * y + 1] = lf if lf == dn and lf != up and dn != rt else e
            b[2 * x + 1, 2 * y + 1] = rt if dn == rt and lf != dn and up != rt else e
    return o


def turned(im, rad, px, py, r=30):
    """RotSprite: pixel art draaien zonder nieuwe kleuren of rafels (8x groter, draaien, weer 8x kleiner). (px, py) komt in het midden van een vlak van 2r."""
    big = scale2x(scale2x(scale2x(im)))
    out = Image.new('RGBA', (r * 2, r * 2))
    a, b, c, s = big.load(), out.load(), math.cos(rad), math.sin(rad)
    for y in range(r * 2):
        for x in range(r * 2):
            dx, dy = x + 0.5 - r, y + 0.5 - r
            sx, sy = int((dx * c - dy * s + px) * 8), int((dx * s + dy * c + py) * 8)
            if 0 <= sx < big.width and 0 <= sy < big.height:
                b[x, y] = a[sx, sy]
    return out


def render(ops, pad=200, box=None):
    """ops: (i, spec, x, y[, flash, dark, cold]) in machine coords -> (image, offset of machine origin in image). `box` = een vast vak (x0, y0, x1, y1)
    in plaats van precies om de pixels heen."""
    c = Image.new('RGBA', (600, 600), (0, 0, 0, 0))
    for op in ops:
        i, spec, x, y = op[:4]
        fl = op[4] if len(op) > 4 else 0
        dk = op[5] if len(op) > 5 else 0
        im = part(i, spec)
        if len(op) > 6 and op[6]:
            im = cold(im)
        if dk:
            im = darken(im, dk)
        if fl:
            im = white(im)
        layer = Image.new('RGBA', c.size, (0, 0, 0, 0))
        # (zonder masker: met masker ging de doorzichtigheid er twee keer af)
        layer.paste(im, (x + pad, y + pad))
        c.alpha_composite(layer)
    bb = tuple(v + pad for v in box) if box else c.getbbox()
    return c.crop(bb), (pad - bb[0], pad - bb[1])


FRAMES = {}   # name -> (image, anchor_x, anchor_y) in px
ANIMS = {}


def add(name, ops, foot, box=None):
    im, (ox, oy) = render(ops, box=box)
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


# In het gevecht is de hamer een eigen vijand (Knock Off the Hammer, src/data/bossRules.ts), dus de tank staat er altijd zonder.
def tank2(**kw):
    return hammer2(hammer=False, **kw)


boss('hammer2', (38, 85), {
    'idle_0': tank2(), 'idle_1': tank2(bob=1), 'idle_2': tank2(face=6), 'idle_3': tank2(face=6, bob=1),
    'hurt_0': tank2(face=13, fl=1), 'hurt_1': tank2(face=13),
    'laugh_0': tank2(face=11), 'laugh_1': tank2(face=12),
    # zijn hamer is eraf: geschrokken
    'open_0': tank2(face=13), 'open_1': tank2(face=13, bob=1), 'open_2': tank2(face=6, bob=1),
    **{f'drive_{n}': tank2(face=11, wheel=19 + n) for n in range(4)},
    'dead_0': tank2(face=None, dk=0.55), 'ko_0': tank2(face=14, dk=0.3),
}, {
    'idle': (['idle_0', 'idle_1', 'idle_0', 'idle_1', 'idle_0', 'idle_1', 'idle_2', 'idle_3'], 5, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
    'open': (['open_0', 'open_1', 'open_0', 'open_1', 'open_0', 'open_2'], 6, -1),
    'drive': ([f'drive_{n}' for n in range(4)], 16, -1),
})
# de hamer zelf: hangend aan zijn ketting (het oog rechts, naar de tank toe), en op de grond (op zijn kant, het oog boven)
boss('mallet', (22, 44), {
    'idle_0': [(139, '16f', 0, 0)], 'hurt_0': [(139, '16f', 0, 0, 1)], 'hurt_1': [(139, '16f', 0, 0)],
    'down_0': [(139, '16r270', 0, 0, 0, 0.32)],
}, {
    'idle': (['idle_0'], 1, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'down': (['down_0'], 1, -1),
})
add('eb_fx_chain', [(139, 17, 0, 0)], (8, 8))


# ============================================================ Egg Hammer 3 (Route 99, de intro-boss op wave 10)
def hammer3(face=10, fl=0, dk=0, b=0, head=True, lift=0, sway=0):
    # b = ademhaling: de kop zakt b px, de kettingballen veren mee (de onderste het minst)
    # lift = zoveel px hoger dan normaal (elke 12 px een kettingbal erbij), sway = de kop zwaait zoveel px opzij
    o = [(143, 24, 2, 102, fl, dk)]
    if not head:
        return o
    n = 3 + round(lift / 12)
    for i in range(n):
        k = (i + 1) / n
        o.append((143, 21, 46 + round(sway * k * k), round(87 - (24 + lift) * i / max(1, n - 1)) + round(b * k), fl, dk))
    return o + [(143, face, 33 + sway, 2 + b - lift, fl, dk), (143, 20, 5 + sway, 14 + b - lift, fl, dk)]


# Hammer Down (src/data/bossRules.ts): de kop hangt per beurt in een andere stand. 0 = op de voet (na de klap, of verdoofd),
# en dan per oplaadbeurt een kettingbal erbij: 1, 2, 3. Hoe hoger, hoe wilder hij zwaait. Per stand: idle<n> en hurt<n>.
# (hoger dan zijn gewone 3 ballen kan niet: daar hangen de ringen en de items van het scherm)
H3_LIFT = (-40, -26, -13, 0)
H3_SWAY = {1: (0, 1, 2, 1, 0, -1, -2, -1), 2: (0, 2, 4, 2, 0, -2, -4, -2), 3: (0, 4, 6, 7, 6, 4, 0, -4, -6, -7, -6, -4)}
H3_LOW = H3_LIFT[0]
def h3name(n, s):
    return f'idle{n}_{"m" if s < 0 else "p"}{abs(s)}'


boss('hammer3', (50, 126), {
    'idle_0': hammer3(), 'idle_1': hammer3(b=1), 'idle_2': hammer3(b=2), 'idle_3': hammer3(face=11, b=3),
    'hurt_0': hammer3(face=13, fl=1), 'hurt_1': hammer3(face=13), 'hurt_2': hammer3(face=15),
    'laugh_0': hammer3(face=11), 'laugh_1': hammer3(face=12, b=2),
    'swing_0': hammer3(head=False),
    'idle0_0': hammer3(face=11, lift=H3_LOW), 'idle0_1': hammer3(face=11, b=1, lift=H3_LOW), 'idle0_2': hammer3(face=10, lift=H3_LOW),
    'empty_0': hammer3(face=90, lift=H3_LOW),
    **{h3name(n, s): hammer3(face=10 if n == 1 else 12 if abs(s) > 4 else 11, lift=H3_LIFT[n], sway=s) for n in (1, 2, 3) for s in sorted(set(H3_SWAY[n]))},
    **{f'hurt{n}_{i}': hammer3(face=f, fl=w, lift=H3_LIFT[n]) for n in range(3) for i, (f, w) in enumerate(((13, 1), (13, 0), (15, 0)))},
    # (verslagen: de kop is op zijn voet gezakt)
    'dead_0': hammer3(face=90, dk=0.55, lift=H3_LOW), 'ko_0': hammer3(face=16, dk=0.3, lift=H3_LOW),
}, {
    'idle0': (['idle0_0', 'idle0_1', 'idle0_0', 'idle0_1', 'idle0_2', 'idle0_1'], 4, -1),
    **{f'idle{n}': ([h3name(n, s) for s in H3_SWAY[n]], {1: 7, 2: 11, 3: 20}[n], -1) for n in (1, 2, 3)},
    **{f'hurt{n}': ([f'hurt{n}_0', f'hurt{n}_1', f'hurt{n}_0', f'hurt{n}_2'], 12, 0) for n in range(3)},
    'hurt3': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_2'], 12, 0),
    'empty': (['empty_0'], 6, -1),
    'idle': (['idle_0', 'idle_1', 'idle_2', 'idle_3', 'idle_3', 'idle_2', 'idle_1', 'idle_0'], 7, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_2'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
    'swing': (['swing_0'], 6, -1),
})
# de losse kop (met Eggman erin) en een kettingschakel, voor de zwaai; anker = het midden van de hamer
add('eb_fx_h3head', [(143, 17, 28, -12), (143, 20, 0, 0)], (48, 24))
add('eb_fx_h3link', [(143, 21, 0, 0)], (7, 7))
# Eggman uit zijn koepel (hij repareert de machine): gewoon en zwetend, anker = midden-onder van zijn jas
add('eb_fx_pilot_0', [(143, 5, 0, 0)], (15, 19))
add('eb_fx_pilot_1', [(143, 6, 0, 0)], (14, 23))


# ============================================================ Egg Bomber Tank (Hot Crater)
# Return Fire (src/data/bossRules.ts): in het gevecht hangt zijn kanon los (TankGun in src/scenes/eggBosses.ts), met de volgende bom erin. Dan zijn het de frames
# op ...body, en op ...hole met het gat in zijn koepel (bij zijn laatste schild). Overal waar hij stil staat (balken, INFO, kaarten) zit het kanon eraan vast.
# Het kanon draait om zijn bout, net als in Sonic Advance 2: die zit op GUN_AT in het vak van de machine, en op GUN_BOLT op het plaatje van het kanon.
GUN_AT, GUN_BOLT = (40, 34), (36.5, 7.5)
GUN_LOW, GUN_HIGH, GUN_STEP = -26, 80, 2      # zo ver kan het draaien, in graden (positief = omhoog)


def gun(deg):
    """Het kanon in deze stand, in een vlak van 88 bij 88 met de bout in het midden."""
    name = f'gun{deg}'
    if name not in OWN:
        OWN[name] = turned(part(138, 38), -math.radians(deg), *GUN_BOLT, 44)
    return ('own', name, GUN_AT[0] - 44, GUN_AT[1] - 44)


def bomber(face=0, fl=0, dk=0, wheel=20, body=7, cannon=True):
    back = dk + 0.3 if dk else 0.45
    o = [(138, wheel, -1, 50, fl, back)]
    if cannon:
        o.append((*gun(30), fl, dk))
    if face is not None:
        o.append((138, face, 39, 0, fl, dk))
    o.append((138, body, 20, 0, fl, dk))
    o += [(138, wheel, x, 52, fl, dk) for x in (12, 42, 72)]
    return o


boss('bomber', (50, 79), {
    'idle_0': bomber(), 'idle_1': bomber(face=4),
    'hurt_0': bomber(face=3, fl=1), 'hurt_1': bomber(face=3),
    'laugh_0': bomber(face=1), 'laugh_1': bomber(face=2),
    'dead_0': bomber(face=None, dk=0.55), 'ko_0': bomber(face=5, dk=0.3),
}, {
    'idle': (['idle_0'] * 7 + ['idle_1'], 5, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
})
# (hetzelfde vak als met kanon: dan klopt overal hoe groot hij is en waar zijn midden zit)
_im, _o = render(bomber())
TANK_BOX = (-_o[0], -_o[1], _im.width - _o[0], _im.height - _o[1])
for look, body in (('body', 7), ('hole', 11)):
    for n, o in {
        'idle{}_0': {}, 'idle{}_1': {'face': 4}, 'hurt{}_0': {'face': 3, 'fl': 1}, 'hurt{}_1': {'face': 3}, 'laugh{}_0': {'face': 1}, 'laugh{}_1': {'face': 2},
        # (zijn bom ging in zijn eigen kanon af: Eggman is zwart van het roet)
        'soot{}_0': {'face': 5}, 'ko{}_0': {'face': 5, 'dk': 0.3}, 'dead{}_0': {'face': None, 'dk': 0.55},
        **{'roll{}_' + str(k): {'wheel': 18 + k} for k in range(4)},
    }.items():
        add('eb_bomber_' + n.format(look), bomber(body=body, cannon=False, **o), (50, 79), TANK_BOX)
    for n, fr, rate, rep in (('idle', [0] * 7 + [1], 5, -1), ('hurt', [0, 1, 0, 1], 12, 0), ('laugh', [0, 1] * 3, 8, 0), ('soot', [0], 6, -1), ('roll', [0, 1, 2, 3], 16, -1)):
        anim(f'eb_bomber_{n}{look}', [f'eb_bomber_{n}{look}_{k}' for k in fr], rate, rep)
# het losse kanon in al zijn standen (netjes gedraaid, zonder rafels), en de vier beelden van een schot (die draait de game zelf); anker = de bout
for n, deg in enumerate(range(GUN_LOW, GUN_HIGH + 1, GUN_STEP)):
    i, name, _, _ = gun(deg)
    add(f'eb_fx_gun_{n}', [(i, name, 0, 0)], (44, 44))
for n, (k, dx, dy) in enumerate(((39, 7, 5), (40, 7, 6), (41, 10, 7), (42, 12, 8))):
    add(f'eb_fx_gunfire_{n}', [(138, k, 0, 0)], (GUN_BOLT[0] + dx, GUN_BOLT[1] + dy))


# Zelf getekend, in de vijf kleuren van het echte kanon: opengebarsten, na een bom in zijn eigen loop. Drie repen metaal krullen naar buiten.
TANK_TONES = [(24, 24, 0, 255), (66, 66, 41, 255), (99, 99, 74, 255), (132, 132, 107, 255), (181, 181, 148, 255), (247, 247, 231, 255)]


def burst_gun():
    src, w, h, ox, oy = part(138, 38), 52, 42, 13, 13
    o = Image.new('RGBA', (w, h))
    q = o.load()
    for y in range(src.height):
        cut = 17 + (0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 3, 2, 1, 0, 0, 0)[y]
        for x in range(cut, src.width):
            c = src.getpixel((x, y))
            if c[3]:      # (roet: hoe dichter bij de scheur, hoe donkerder)
                q[x + ox, y + oy] = TANK_TONES[max(0, TANK_TONES.index(c) - (2 if x < 21 else 1 if x < 26 + y % 3 else 0))]
    mid, tear = oy + 7.5, ox + 19

    def strip(p, tones, wide=4.0):
        """Een reep metaal langs een kromme lijn: breed waar hij vastzit, met een scherpe punt. `tones` = van zijn bovenkant naar zijn onderkant."""
        pts = [tuple((1 - t) ** 3 * p[0][k] + 3 * (1 - t) ** 2 * t * p[1][k] + 3 * (1 - t) * t * t * p[2][k] + t ** 3 * p[3][k] for k in (0, 1)) for t in (n / 60 for n in range(61))]
        for y in range(h):
            for x in range(w):
                d, n = min((math.hypot(x + .5 - a, y + .5 - b), n) for n, (a, b) in enumerate(pts))
                thick = wide * (1 - (n / 60) ** 1.6) + .7
                if d > thick:
                    continue
                a, b = pts[max(0, n - 1)], pts[min(60, n + 1)]
                tx, ty = b[0] - a[0], b[1] - a[1]
                side = ((y + .5 - pts[n][1]) * tx - (x + .5 - pts[n][0]) * ty) / (math.hypot(tx, ty) or 1)
                q[x, y] = TANK_TONES[0 if d > thick - 1 else tones[0] if side > thick * .22 else tones[1] if side > -thick * .25 else tones[2]]
    for y in range(h):
        for x in range(w):
            if ((x + .5 - tear) / 4.5) ** 2 + ((y + .5 - mid) / 6.5) ** 2 < 1:
                q[x, y] = TANK_TONES[0]
    strip([(tear + 2, mid - 4), (tear - 5, mid - 5), (tear - 9, mid - 9), (tear - 7, mid - 19)], (3, 2, 1))
    strip([(tear + 2, mid + 4), (tear - 5, mid + 5), (tear - 9, mid + 9), (tear - 6, mid + 19)], (2, 1, 1))
    strip([(tear + 1, mid + .5), (tear - 6, mid + 1), (tear - 12, mid + 1), (tear - 18, mid - 5)], (4, 2, 1), 3.8)
    return o, (ox + GUN_BOLT[0], oy + GUN_BOLT[1])


_im, _bolt = burst_gun()
OWN['gunburst'] = turned(_im, math.radians(12), *_bolt, 48)      # (het hangt slap naar beneden)
add('eb_fx_gunburst', [('own', 'gunburst', 0, 0)], (48, 48))

# De bommen: klein is die van Sonic Advance 2 zelf. De grote en de reusachtige zijn dezelfde bom, twee en drie keer zo groot opnieuw getekend: een ronde bol in
# dezelfde kleuren, met zijn eigen teken vergroot erop (zo blijven de pixels even groot).
BOMB_LOGO = ((255, 206, 0, 255), (255, 239, 0, 255), (189, 115, 0, 255))


def scale3x(s):
    w, h = s.size
    a, o = s.load(), Image.new('RGBA', (w * 3, h * 3))
    q = o.load()

    def g(x, y):
        return a[x, y] if 0 <= x < w and 0 <= y < h else (0, 0, 0, 0)
    for y in range(h):
        for x in range(w):
            A, B, C, D, E, F, G, H, I = (g(x + i, y + j) for j in (-1, 0, 1) for i in (-1, 0, 1))
            tl, tr, bl, br = D == B and B != F and D != H, B == F and B != D and F != H, D == H and D != B and H != F, H == F and D != H and B != F
            r = (D if tl else E, B if (tl and E != C) or (tr and E != A) else E, F if tr else E,
                 D if (tl and E != G) or (bl and E != A) else E, E, F if (tr and E != I) or (br and E != C) else E,
                 D if bl else E, H if (bl and E != I) or (br and E != G) else E, F if br else E)
            for n in range(9):
                q[3 * x + n % 3, 3 * y + n // 3] = r[n]
    return o


def big_bomb(k, size):
    mark = part(138, k).copy()
    px = mark.load()
    for y in range(mark.height):
        for x in range(mark.width):
            if px[x, y] not in BOMB_LOGO:
                px[x, y] = (0, 0, 0, 0)
    mark = scale2x(mark) if size == 2 else scale3x(mark)
    d = 21 * size
    o = Image.new('RGBA', (d, d))
    q = o.load()
    for y in range(d):
        for x in range(d):
            u, v = (x + .5) * 2 / d - 1, (y + .5) * 2 / d - 1
            r = math.hypot(u, v)
            if r > 1:
                continue
            t, glint = math.hypot(u + .1, v + .1), math.hypot(u + .43, v + .47)
            tone = 5 if glint < .15 else 4 if glint < .29 else 3 if glint < .5 else 2 if t < .74 else 1 if t < .885 else 0
            if r > 1 - 2.3 / d:      # de rand
                tone = 1 if u + v < -.35 else 0
            q[x, y] = TANK_TONES[tone]
    o.alpha_composite(mark)
    return o


for size, name in ((1, 'bomb'), (2, 'bombbig'), (3, 'bombhuge')):
    for n, k in enumerate((48, 49, 50, 51)):
        if size > 1:
            OWN[f'{name}{n}'] = big_bomb(k, size)
        add(f'eb_fx_{name}_{n}', [(138, k, 0, 0) if size == 1 else ('own', f'{name}{n}', 0, 0)], (10.5 * size, 10.5 * size))
    anim(f'eb_fx_{name}', [f'eb_fx_{name}_{n}' for n in range(4)], 12)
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


# Feedback (src/data/bossRules.ts): de schijven gaan van onder naar boven aan. `lit` = zoveel branden er; die houden hun felle kleuren,
# de rest is koud en donker. Per aantal: idle<n>, hurt<n>, laugh<n> en throw<n> (in zijn gewone beurt gooit hij de bovenste).
# strike<lit>_<n> = de klap: er zijn al n schijven uit, van boven naar beneden (bij 2 blijft de bovenste, donkere staan).
def totem(face=0, fl=0, dk=0, rot=0, gone=(), zap=None, wheel=8, lit=3):
    o = [(140, 16, 13, 90, fl, dk), (140, 34, 7, 75, fl, dk), (140, wheel, 44, 79, fl, dk)]
    if zap is not None:
        o.append((140, zap, 28, 34, fl, dk))
    k = DISCS[rot % 4]
    w = part(140, k).width
    for n, dy in enumerate((63, 47, 31)):
        if n not in gone:
            o.append((140, k, (77 - w) // 2, dy, fl, dk, n >= lit))
    if face is not None:
        o.append((140, face, 25, 0, fl, dk))
    o.append((140, 26, 11, 7, fl, dk))
    return o


boss('totem', (38, 106), {
    **{f'idle{s}_{r}': totem(rot=r, lit=s) for s in range(4) for r in range(4)},
    'hurt_0': totem(face=3, fl=1), **{f'hurt{s}_1': totem(face=3, lit=s) for s in range(4)},
    **{f'laugh{s}_{n}': totem(face=1 + n, rot=n, lit=s) for s in range(4) for n in range(2)},
    **{f'throw{s}_{n}': totem(face=1, rot=n, gone=(2,), zap=27 + n, lit=s) for s in range(3) for n in range(4)},
    **{f'strike{s}_{k}_{n}': totem(face=1, rot=n, gone=tuple(range(s - k, s)), zap=27 + n, lit=s) for s in (2, 3) for k in range(1, s + 1) for n in range(4)},
    'dead_0': totem(face=None, dk=0.55, lit=0), 'ko_0': totem(face=4, dk=0.3, lit=0),
}, {
    **{f'idle{s}': ([f'idle{s}_{r}' for r in range(4)], 8 + 2 * s, -1) for s in range(4)},
    **{f'hurt{s}': (['hurt_0', f'hurt{s}_1', 'hurt_0', f'hurt{s}_1'], 12, 0) for s in range(4)},
    **{f'laugh{s}': ([f'laugh{s}_0', f'laugh{s}_1'] * 3, 8, 0) for s in range(4)},
    **{f'throw{s}': ([f'throw{s}_{n}' for n in range(4)], 12, -1) for s in range(3)},
    **{f'strike{s}_{k}': ([f'strike{s}_{k}_{n}' for n in range(4)], 14, -1) for s in (2, 3) for k in range(1, s + 1)},
    # (zonder regel: zo zag hij er altijd uit)
    'idle': ([f'idle3_{r}' for r in range(4)], 8, -1),
    'hurt': (['hurt_0', 'hurt3_1', 'hurt_0', 'hurt3_1'], 12, 0),
    'laugh': (['laugh3_0', 'laugh3_1'] * 3, 8, 0),
})
for r in range(4):
    k = DISCS[r]
    im = part(140, k)
    add(f'eb_fx_disc_{r}', [(140, k, 0, 0)], (im.width // 2, im.height // 2))
    add(f'eb_fx_disccold_{r}', [(140, k, 0, 0, 0, 0, 1)], (im.width // 2, im.height // 2))
anim('eb_fx_disc', [f'eb_fx_disc_{r}' for r in range(4)], 14)
anim('eb_fx_disccold', [f'eb_fx_disccold_{r}' for r in range(4)], 14)
# vonken bij een schijf die brandt (uit de sheet van de Totem zelf)
for n, k in enumerate((32, 33)):
    im = part(140, k)
    add(f'eb_fx_zap_{n}', [(140, k, 0, 0)], (im.width // 2, im.height // 2))
anim('eb_fx_zap', ['eb_fx_zap_1', 'eb_fx_zap_0', 'eb_fx_zap_1'], 18, 0)


# ============================================================ Aero Egg (Ice Paradise): gespiegeld, de kop links
# In het gevecht (BattleScene) hangt zijn staart los aan hem: dan de frames op ...body, en de staart erbij in code (AeroTail in eggBosses.ts). Overal waar
# hij stil staat (balken, INFO, kaarten) zijn het de frames met de staart eraan vast.
def aero(face=0, fl=0, dk=0, sw=0, jet=5, tail=True):
    def m(x, k):
        return 109 - x - part(141, k).width
    o = []
    if tail:
        o.append((141, 13, m(0, 13), 53 + sw, fl, dk))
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
    'dead_0': aero(face=None, dk=0.55), 'ko_0': aero(face=4, dk=0.3),
}, {
    'idle': ([f'idle_{n}' for n in range(4)], 6, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
})
# (hetzelfde vak als met staart: dan klopt overal hoe groot hij is en waar zijn midden zit)
AERO_BOX = (0, 0, 109, 85)
for n, ops in {
    'idlebody_0': aero(tail=False), 'hurtbody_0': aero(face=3, fl=1, tail=False), 'hurtbody_1': aero(face=3, tail=False),
    'laughbody_0': aero(face=1, tail=False), 'laughbody_1': aero(face=2, tail=False),
    # (zijn bommenruim: net leeg, half gezakt, en klaar om te vallen)
    **{f'bay{b}_{k}': aero(face=1 + k, jet=j, tail=False) for b, j in enumerate((6, 7, 5)) for k in range(2)},
    'kobody_0': aero(face=4, dk=0.3, tail=False), 'deadbody_0': aero(face=None, dk=0.55, tail=False),
}.items():
    add(f'eb_aero_{n}', ops, (54, 84), AERO_BOX)
anim('eb_aero_idlebody', ['eb_aero_idlebody_0'], 6)
anim('eb_aero_hurtbody', ['eb_aero_hurtbody_0', 'eb_aero_hurtbody_1'] * 2, 12, 0)
anim('eb_aero_laughbody', ['eb_aero_laughbody_0', 'eb_aero_laughbody_1'] * 3, 8, 0)
anim('eb_aero_wreckbody', ['eb_aero_hurtbody_1'], 6)   # neergestort op zijn platform
# zijn staart: drie ballen en de schedel (schuin van boven, en recht van voren)
add('eb_fx_aeroball', [(141, 15, 0, 0)], (7, 13))
add('eb_fx_aerotip', [(141, 13, 0, 0)], (18, 15))
add('eb_fx_aeroskull', [(141, 14, 0, 0)], (18, 17))
for n in range(4):
    add(f'eb_fx_aerobomb_{n}', [(141, 8 + n, 0, 0)], (6, 14))
anim('eb_fx_aerobomb', [f'eb_fx_aerobomb_{n}' for n in range(4)], 12)
# het vuur van een bom: een zuil die een wolk wordt en opbrandt (het laatste stuk hangt los van de grond)
for n, foot in enumerate((40, 61, 63, 58, 56, 57, 55)):
    add(f'eb_fx_aerofire_{n}', [(141, 19 + n, 0, 0)], (14 if part(141, 19 + n).width == 29 else 15, foot))
anim('eb_fx_aerofire', [f'eb_fx_aerofire_{n}' for n in range(7)], 15, 0)
for n in range(2):
    add(f'eb_fx_aerorock_{n}', [(141, 17 + n, 0, 0)], ((6, 6), (9, 9))[n])


# ============================================================ Egg Saucer (Sky Canyon)
# The Big Hand (src/data/bossRules.ts): in het gevecht zitten zijn reuzenhand (aan een arm van losse schakels) en zijn kanon los, zie SaucerArm in
# src/scenes/eggBosses.ts. Dan zijn het de frames op ...body. Overal waar hij stil staat (balken, INFO, kaarten) zitten ze eraan vast, precies zoals op het
# blad: de arm opgerold achter de vuist. Zijn drie stukken (cabine, kanon en arm) rijden in Sonic Advance 2 over de rand van de ring; hier doet hij dat als hij
# binnenkomt en als hij alles geeft (spin: een heel rondje).
RING_MID = (55, 82.5)
SPOTS = {'arm': (45, 21, 39, 28), 'gun': (69, 86, 39, 36), 'pod': (0, 64, 39, 47)}      # x, y, breedte, hoogte
SGUN_BALL, SGUN_AT, SGUN_FAR, SGUN_STEP = (24.5, 6.5), (18, 3), 24, 3      # de bal waar het kanon om draait, waar die op zijn voet zit, en hoe ver het draait
SPIN = 16


def ride(k, turn):
    """Waar dit stuk op de rand staat, `turn` = zoveel rondje verder (met de klok mee)."""
    x, y, w, h = SPOTS[k]
    dx, dy = x + w / 2 - RING_MID[0], y + h / 2 - RING_MID[1]
    c, s = math.cos(turn * math.tau), math.sin(turn * math.tau)
    return round(RING_MID[0] + dx * c - dy * s - w / 2), round(RING_MID[1] + dx * s + dy * c - h / 2)


def sgun(deg):
    """Zijn kanon in deze stand (positief = de loop naar beneden), in een vlak van 48 bij 48 met de bal in het midden."""
    name = f'sgun{deg}'
    if name not in OWN:
        OWN[name] = turned(part(142, 8), math.radians(deg), *SGUN_BALL, 24)
    return name


def saucer(face=32, fl=0, dk=0, ring=0, loose=False, turn=0, gun=None):
    """`loose` = zonder de hand en het kanon (die zitten er in het gevecht los aan), `gun` = met het kanon er toch op, in deze stand"""
    (ax, ay), (gx, gy), (px, py) = (ride(k, turn) for k in ('arm', 'gun', 'pod'))
    o = [(142, ring, 0, 29, fl, dk)]
    if gun is not None or not loose:
        o.append(('own', sgun(9 if gun is None else gun), gx + SGUN_AT[0] - 24, gy + SGUN_AT[1] - 24, fl, dk))
    o += [(142, 11, gx, gy, fl, dk), (142, 37, px, py, fl, dk)]
    if face is not None:
        o.append((142, face, px + 8, py + 5, fl, dk))
    o.append((142, 16, ax, ay, fl, dk))
    if not loose:
        o += [(142, 40, x, y, fl, dk) for x, y in ((63, 15), (76, 13), (87, 7))] + [(142, 18, 66, 0, fl, dk)]
    return o


boss('saucer', (55, 136), {
    **{f'idle_{r}': saucer(ring=r) for r in range(6)},
    'hurt_0': saucer(face=34, fl=1), 'hurt_1': saucer(face=34),
    'laugh_0': saucer(face=33), 'laugh_1': saucer(face=32),
    'dead_0': saucer(face=None, dk=0.55), 'ko_0': saucer(face=35, dk=0.3),
    **{f'idlebody_{r}': saucer(ring=r, loose=True) for r in range(6)},
    # (hij heeft iemand vast: daar geniet hij van)
    **{f'gripbody_{r}': saucer(face=33, ring=r, loose=True) for r in range(6)},
    'hurtbody_0': saucer(face=34, fl=1, loose=True), 'hurtbody_1': saucer(face=34, loose=True),
    'laughbody_0': saucer(face=33, loose=True), 'laughbody_1': saucer(face=32, loose=True),
    **{f'spinbody_{n}': saucer(face=33, ring=n % 6, turn=n / SPIN, loose=True, gun=9) for n in range(SPIN)},
    'kobody_0': saucer(face=35, dk=0.3, loose=True),
    # (verslagen: zijn stukken vliegen eraf, alleen de ring blijft staan)
    'deadbody_0': [(142, 0, 0, 29, 0, 0.55)],
}, {
    'idle': ([f'idle_{r}' for r in range(6)], 10, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
    'idlebody': ([f'idlebody_{r}' for r in range(6)], 10, -1),
    'gripbody': ([f'gripbody_{r}' for r in range(6)], 10, -1),
    'hurtbody': (['hurtbody_0', 'hurtbody_1', 'hurtbody_0', 'hurtbody_1'], 12, 0),
    'laughbody': (['laughbody_0', 'laughbody_1'] * 3, 8, 0),
    'spinbody': ([f'spinbody_{n}' for n in range(SPIN)], 24, -1),
    # (na zijn zelfvernietiging)
    'deadbody': (['deadbody_0'], 10, -1),
})
# de hand: open, half dicht (om een held heen) en een vuist, met het gestreepte plaatje op zijn rug steeds op dezelfde plek (daar zit de arm aan vast)
for name, n, at in (('open', 7, (37, 27.5)), ('grip', 13, (32.5, 20)), ('fist', 18, (27.5, 16))):
    add(f'eb_fx_hand{name}', [(142, n, 0, 0)], at)
add('eb_fx_armlink', [(142, 40, 0, 0)], (8, 8))
for n, deg in enumerate(range(-SGUN_FAR, SGUN_FAR + 1, SGUN_STEP)):
    add(f'eb_fx_sgun_{n}', [('own', sgun(deg), 0, 0)], (24, 24))
# de acht stralen van een klap (omhoog, schuin en opzij; de rest is gespiegeld), anker = de kant van de klap
for n, at in enumerate(((3.5, 11), (10, 11), (11, 3.5))):
    add(f'eb_fx_ray_{n}', [(142, 42 + n, 0, 0)], at)
# de voet van zijn kanon (die staat er in het gevecht voor), en de brokstukken als hij verslagen is: zijn cabine en de voet van zijn arm
for name, n in (('gunfoot', 11), ('pod', 37), ('armfoot', 16)):
    add(f'eb_fx_s{name}', [(142, n, 0, 0)], (part(142, n).width / 2, part(142, n).height / 2))


# ============================================================ Egg Ball No.2 (Sunset Hill)
def ball(face=11, fl=0, dk=0, roll=0):
    o = [(144, 17 + roll + (4 if fl else 0), 2, 2, 0, dk)]
    if face is not None:
        o.append((144, face, 26, 6, fl, dk))
    return o


boss('ball', (41, 80), {
    # (Momentum: zijn band draait ook als hij stilstaat, hoe meer SPD hoe sneller; het tempo zet de battle)
    **{f'idle_{n}': ball(face=(11, 12, 13)[n // 4], roll=n % 4) for n in range(12)},
    **{f'roll_{r}': ball(face=12, roll=r) for r in range(4)},
    'hurt_0': ball(face=14, fl=1), 'hurt_1': ball(face=14),
    'laugh_0': ball(face=12), 'laugh_1': ball(face=13),
    'dead_0': ball(face=None, dk=0.55), 'ko_0': ball(face=15, dk=0.3),
}, {
    'idle': ([f'idle_{n}' for n in range(12)], 12, -1),
    'roll': ([f'roll_{r}' for r in range(4)], 16, -1),
    'hurt': (['hurt_0', 'hurt_1', 'hurt_0', 'hurt_1'], 12, 0),
    'laugh': (['laugh_0', 'laugh_1'] * 3, 8, 0),
})


# ============================================================ Egg Chaser (Twinkle Snow)
# In Sonic Advance 3 klimt hij met zijn wielen tussen twee muren omhoog. Hier rijdt hij over de sneeuw: een kortere as, en zijn armen naar beneden
# gedraaid om hun bout, zodat hij op zijn wielen staat. Alle maten hieronder zijn vanaf het midden van de as.
ICE = ((0, (12, 20, 76)), (0.3, (20, 76, 180)), (0.5, (64, 160, 244)), (0.72, (152, 224, 255)), (1, (255, 255, 255)))


def frozen(im):
    """Zijn laatste schild: bevroren, van licht naar donker in het blauw van ijs (de tekening en de witte randen blijven staan)."""
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a:
                t = (0.35 * r + 0.5 * g + 0.15 * b) / 255
                (t0, lo), (t1, hi) = next(p for p in zip(ICE, ICE[1:]) if t <= p[1][0])
                px[x, y] = tuple(round(p + (q - p) * (t - t0) / (t1 - t0)) for p, q in zip(lo, hi)) + (a,)
    return out


# de bouten van de armen zitten 56 van het midden, en de wielen 12 verder naar buiten en 21 lager (`bob` = zo ver zakt hij door zijn veren)
BOLT, WHEEL_X, WHEEL_Y = 56, 68, 21
for b in (0, 1, 2):
    down = math.atan2(WHEEL_Y - b, WHEEL_X - BOLT)
    OWN[f'legl{b}'] = turned(part(145, 18), down, 29, 6.5)
    OWN[f'legr{b}'] = turned(part(145, 19), -down, 7, 6.5)
# (kapot: zijn wielen zijn eraf, en hij ligt met slappe armen op de grond)
OWN['legl9'], OWN['legr9'] = turned(part(145, 18), 0.85, 29, 6.5), turned(part(145, 19), -0.85, 7, 6.5)
for n in range(4):
    OWN[f'ice{n}'] = frozen(part(145, 13 + n))


def chaser(pod=0, fl=0, dk=0, wheel=0, bob=0, ice=False):
    o = [(145, 11, x, bob - 7, fl, dk) for x in range(-52, 52, 8)]
    o += [('own', f'leg{s}{bob}', d * BOLT - 30, bob - 30, fl, dk) for s, d in (('l', -1), ('r', 1))]
    if bob < 9:
        o += [('own', f'ice{wheel}', d * WHEEL_X - 16, WHEEL_Y - 16, fl, dk) if ice else (145, 13 + wheel, d * WHEEL_X - 16, WHEEL_Y - 16, fl, dk) for d in (-1, 1)]
    # (omgerold is zijn cabine korter: de scharnieren links en rechts blijven op de as)
    pod = 7 if fl else pod
    o.append((145, pod, -40, bob - {2: 28, 3: 32, 8: 22}.get(pod, 32), 0, dk))
    return o


CHUG = (0, 0, 1, 1, 0, 0, 1, 1)
for look, ice in (('', False), ('ice', True)):
    boss('chaser', (0, 37), {
        # stationair: de wielen draaien, en hij pruttelt op zijn veren
        **{f'idle{look}_{n}': chaser(pod=1 if n > 5 else 0, wheel=n % 4, bob=CHUG[n], ice=ice) for n in range(8)},
        **{f'spin{look}_{n}': chaser(pod=5, wheel=n, bob=n % 2, ice=ice) for n in range(4)},
        f'hurt{look}_0': chaser(pod=4, fl=1, bob=2, ice=ice), f'hurt{look}_1': chaser(pod=4, bob=1, ice=ice),
        f'laugh{look}_0': chaser(pod=5, ice=ice), f'laugh{look}_1': chaser(pod=6, bob=1, ice=ice),
        # de cabine rolt om: de stekelbal komt boven, en 'claw' = de klauwen zijn leeg (de bal is dan een los plaatje)
        f'turn{look}_0': chaser(pod=2, bob=1, ice=ice), f'turn{look}_1': chaser(pod=3, bob=1, ice=ice), f'claw{look}_0': chaser(pod=8, ice=ice), f'claw{look}_1': chaser(pod=8, bob=2, ice=ice),
    }, {
        f'idle{look}': ([f'idle{look}_{n}' for n in range(8)], 8, -1),
        f'spin{look}': ([f'spin{look}_{n}' for n in range(4)], 24, -1),
        f'hurt{look}': ([f'hurt{look}_0', f'hurt{look}_1'] * 2, 12, 0),
        f'laugh{look}': ([f'laugh{look}_0', f'laugh{look}_1'] * 3, 8, 0),
    })
boss('chaser', (0, 37), {'ko_0': chaser(pod=4, dk=0.3), 'koice_0': chaser(pod=4, dk=0.3, ice=True), **{f'dead{look}_0': chaser(pod=8, dk=0.5, bob=9) for look in ('', 'ice')}}, {})
add('eb_fx_spikeball', [(145, 10, 0, 0)], (16, 16))
OWN['iceball'], OWN['macelink'] = frozen(part(145, 10)), part(145, 9).crop((34, 2, 42, 10))
OWN['icelink'] = frozen(OWN['macelink'])
add('eb_fx_iceball', [('own', 'iceball', 0, 0)], (16, 16))
add('eb_fx_macelink', [('own', 'macelink', 0, 0)], (4, 4))
add('eb_fx_icelink', [('own', 'icelink', 0, 0)], (4, 4))
for n in range(4):
    add(f'eb_fx_wheel_{n}', [(145, 13 + n, 0, 0)], (16, 16))
    add(f'eb_fx_wheelice_{n}', [('own', f'ice{n}', 0, 0)], (16, 16))
for look in ('', 'ice'):
    anim(f'eb_fx_wheel{look}', [f'eb_fx_wheel{look}_{n}' for n in range(4)], 20)


# ------------------------------------------------------------ het blok ijs waar hij je in kan vastzetten
# Zelf getekend, pixel voor pixel, in de kleuren van het ijs in de achtergrond van Twinkle Snow. Het staat op de maat van je characters (die staan
# op 2x). Door de voorkant kijk je heen: je character zit erin.
def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


SNOW, PALE, LIGHT, CYAN, SKY, BLUE, DEEP, VIOLET, RIM, CUT = map(rgb, ('#f8f8f8', '#d0e8f8', '#a0f0f8', '#80e0f8', '#70c0f8', '#58a0f8', '#5078f8', '#7068f0', '#182878', '#3858c8'))
# de punten die van de bovenrand naar beneden wijzen, de pieken waarmee het ijs omhoog groeit, de sneeuw aan de voet, en de barsten (in delen van het blok)
DRIP = [(0, 1), (4, 5), (7, 1), (12, 9), (16, 2), (21, 3), (25, 12), (28, 2), (33, 6), (36, 1), (41, 7), (44, 2), (60, 4)]
SPIKE = [(0, 4), (5, 13), (9, 3), (15, 9), (21, 0), (26, 12), (31, 5), (36, 14), (40, 6), (44, 11), (60, 8)]
FOOT = [2, 2, 3, 3, 4, 4, 5, 5, 4, 3, 3, 3, 3, 3, 4, 4, 3, 3, 3, 3, 3, 3, 4, 5, 5, 4, 4, 3, 3, 3, 3, 3, 4, 4, 3, 3, 3, 3, 3, 4, 5, 5, 4, 3, 3, 3, 2, 2]
CRACKS = ([(.5, .1), (.42, .2), (.55, .33), (.4, .5), (.5, .66), (.36, .82), (.4, .97)], [(.55, .33), (.72, .42), (.8, .56), (.97, .62)],
          [(.4, .5), (.22, .56), (.14, .68), (.03, .72)], [(.5, .66), (.66, .76), (.7, .97)], [(.42, .2), (.24, .28), (.12, .26)])


def inside(poly, x, y):
    c, j = False, len(poly) - 1
    for i, (xi, yi) in enumerate(poly):
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c


def zig(points, x):
    return next((p + (q - p) * (x - a) / (b - a) for (a, p), (b, q) in zip(points, points[1:]) if a <= x <= b), points[-1][1])


def rims(m):
    return {(x, y) for x, y in m if any(q not in m for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))}


def iceblock(w, h, crack=False, shine=None, grow=1.0):
    """w x h: sneeuw op de bovenkant en een donkere rechterkant. `shine` = waar de glans nu is, `grow` = zo ver is het ijs al omhoog (1 = heel)."""
    im = Image.new('RGBA', (w + 8, h + 5), (0, 0, 0, 0))
    px, ox, oy, side = im.load(), 4, 3, 7
    out = [(2, 8), (5, 3), (12, 1), (w * .45, 0), (w * .72, 1), (w - 6, 0), (w - 1, 4), (w, h * .3), (w - 1, h * .55), (w, h * .8), (w - 2, h), (1, h), (0, h * .72), (1, h * .45), (0, h * .25)]

    def tip(x):
        return h * (1 - grow) + zig(SPIKE, x) - 4 if grow < 1 else -9

    def lip(x):
        return 6 + zig(DRIP, x * 44 / (w - side))
    m = {(x, y) for y in range(-1, h + 1) for x in range(-1, w + 1) if inside(out, x + .5, y + .5) and y >= tip(x)}
    rim = rims(m)
    for x, y in m:
        wall, top, v = w - side + (1 if (y // 5) % 2 else 0), tip(x), y / h
        if (x, y) in rim:
            c, a = RIM, 255
        elif grow < 1 and y < top + 5:
            c, a = (SNOW if y < top + 3 else LIGHT), 245
        elif y < 4 or (y < 5 and x % 3):
            c, a = SNOW, 250
        elif x < wall and y < lip(x):
            c, a = (PALE if y < 6 else LIGHT if y < lip(x) - 1 else CYAN), 235
        elif x >= wall:
            c, a = (BLUE if x == wall or (x + y * 2) % 23 < 2 else VIOLET if v > .78 else DEEP), 225
        elif x < 3:
            c, a = PALE, 220
        elif x < 5 and y % 7 < 5:
            c, a = LIGHT, 190
        elif y > h - 4:
            c, a = DEEP, 190
        else:
            c, a = (BLUE, 130) if v > .85 else (BLUE, 105) if v > .66 and (x + y) % 2 == 0 else (SKY, 78)
        px[x + ox, y + oy] = c + (a,)

    def streak(d, wide, a, y0, y1):
        for y in range(int(y0), int(y1)):
            for x in range(int(d - y * .55), int(d - y * .55) + wide):
                if (x, y) in m and 5 <= x < w - side - 1 and max(lip(x) + 1, tip(x) + 5) < y < h - 5:
                    px[x + ox, y + oy] = SNOW + (a,)
    streak(w * .5, 3, 200, 0, h * .5)
    streak(w * .5 + 5, 1, 160, 0, h * .44)
    streak(w * .5 + h * .5, 2, 150, h * .72, h * .94)
    if shine is not None:
        d = w * (.25 + shine * .5) + h * .28
        streak(d, 6, 225, 0, h)
        streak(d + 9, 2, 200, 0, h)
    for ln in CRACKS if crack else ():
        for (x0, y0), (x1, y1) in zip(ln, ln[1:]):
            n = int(max(abs(x1 - x0) * w, abs(y1 - y0) * h)) + 1
            for i in range(n + 1):
                x, y = round((x0 + (x1 - x0) * i / n) * w), round((y0 + (y1 - y0) * i / n) * h)
                if (x, y) in m:
                    px[x + ox, y + oy] = CUT + (255,)
                    if (x - 1, y) in m and px[x - 1 + ox, y + oy][:3] not in (CUT, RIM):
                        px[x - 1 + ox, y + oy] = SNOW + (255,)
    for x in range(-3, w + 3):
        n = FOOT[(x + 3) % 48] - (1 if x < 0 or x >= w else 0)
        for k in range(n):
            px[x + ox, h + oy + 1 - k] = (SNOW if k >= n - 2 else PALE if k else (176, 184, 248)) + (255,)
    return im


def iceshard(poly):
    """Een scherf, voor als het blok breekt."""
    w, h, cx = max(x for x, _ in poly) + 1, max(y for _, y in poly) + 1, sum(x for x, _ in poly) / len(poly)
    im = Image.new('RGBA', (w + 2, h + 2), (0, 0, 0, 0))
    m = {(x, y) for y in range(h) for x in range(w) if inside(poly, x + .5, y + .5)}
    rim = rims(m)
    for x, y in m:
        d = x - cx + (y - h / 2) * .4
        im.putpixel((x + 1, y + 1), (RIM if (x, y) in rim else SNOW if d < -w * .22 else LIGHT if d < 0 else SKY if d < w * .2 else DEEP) + (255,))
    return im


# drie hoogtes: voor Cream, voor de meesten, en voor Tails en Silver
for size, h in (('s', 42), ('m', 50), ('l', 60)):
    looks = {'0': {}, 'crack': {'crack': True}, **{f'grow{i}': {'grow': g} for i, g in enumerate((.3, .62, .88))}, **{f'shine{i}': {'shine': g} for i, g in enumerate((0, .4, .8))}}
    for k, kw in looks.items():
        OWN[f'block{size}{k}'] = iceblock(42, h, **kw)
        add(f'eb_fx_block{size}_{k}', [('own', f'block{size}{k}', 0, 0)], (25, h + 3))
    anim(f'eb_fx_block{size}_grow', [f'eb_fx_block{size}_grow{i}' for i in range(3)] + [f'eb_fx_block{size}_0'], 16, 0)
    anim(f'eb_fx_block{size}_shine', [f'eb_fx_block{size}_shine{i}' for i in range(3)] + [f'eb_fx_block{size}_0'], 14, 0)
SHARDS = ([(1, 1), (13, 4), (8, 14), (3, 10)], [(2, 0), (9, 2), (11, 9), (4, 12), (0, 6)], [(0, 3), (12, 0), (10, 6)], [(3, 0), (7, 3), (5, 10), (0, 6)], [(0, 1), (6, 0), (4, 6)])
for n, poly in enumerate(SHARDS):
    OWN[f'shard{n}'] = iceshard(poly)
    add(f'eb_fx_shard_{n}', [('own', f'shard{n}', 0, 0)], (OWN[f'shard{n}'].width // 2, OWN[f'shard{n}'].height // 2))


# ============================================================ Egg Cube (Toy Kingdom)
# Roll the Dice (src/data/bossRules.ts): een dobbelsteen. Elke kant heeft een eigen teken op de voorkant, op de plek van het Eggman-logo, en eigen
# speelgoed op de veer. Schild, stekels en bom zijn zelf getekend, in het palet en met de regels van dat logo (bovenrand donker, onderrand wit).
INK = {'A': '#d82000', 'B': '#a8a8a8', 'C': '#781000', 'D': '#606060', 'E': '#201010', 'F': '#404040', 'G': '#f8f8f8', 'H': '#f86050', 'I': '#888888',
       'Y': '#f8f800', 'O': '#d89000', 'T': '#b87000', 'J': '#f8b000'}
INK = {k: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) + (255,) for k, v in INK.items()}
# de witte flits van een klap: dezelfde kleurenruil als in de echte sprites (onderdeel 04 -> 09)
FLASH = {INK[a]: INK[b] for a, b in zip('BCDEFGHI', 'FHIGBECD')}
SIGNS = {
    'shield': '''
DD.........DDDD.........DD
DBDD.....DDBBBBDD.....DDBD
DBBBDDDDDBBBBBBBBDDDDDBBBD
DBBBBBBBBBBBBBBBBBBBBBBBBD
DBBBBBBBBBBBBBBBBBBBBBBBBD
DBBFFFFFFFFFFFFFFFFFFFFBBD
DBBFIIIIIIIIIFFFFFFFFFFBBD
IBBFIBBBBBBBBDDDDDDDDDFBBI
IBBFIBBBBBBBBDDDDDDDDDFBBI
IBBFIBBBBBBBBDDDDDDDDDFBBI
IBBFIBBBBBBBBDDDDDDDDDFBBI
IBBFIBBBBBBBBDDDDDDDDDFBBI
IBBFIBBBBBBBBDDDDDDDDDFBBI
IBBFIBBBBBBBBDDDDDDDDDFBBI
IBBFIBBBBBBBBDDDDDDDDDFBBI
GBBFIBBBBBBBBDDDDDDDDDFBBG
GBBBFIBBBBBBBDDDDDDDDFBBBG
.GBBFIBBBBBBBDDDDDDDDFBBG.
.GBBBFIBBBBBBDDDDDDDFBBBG.
..GBBFIBBBBBBDDDDDDDFBBG..
..GBBBFIBBBBBDDDDDDFBBBG..
...GBBBFIBBBBDDDDDFBBBG...
....GBBBFFIBBDDDFFBBBG....
.....GBBBBFFIDFFBBBBG.....
......GBBBBBFFBBBBBG......
.......GGBBBBBBBBGG.......
.........GGBBBBGG.........
...........GGGG...........''',
    'spikes': '''
.....DF..........DF..........DF.....
.....DF..........DF..........DF.....
.....DF..........DF..........DF.....
....DGBF........DGBF........DGBF....
....DGBF........DGBF........DGBF....
....DGBF........DGBF........DGBF....
....DGBF........DGBF........DGBF....
....DGBF........DGBF........DGBF....
...DGBBIF......DGBBIF......DGBBIF...
...DGBBIF......DGBBIF......DGBBIF...
...DGBBIF......DGBBIF......DGBBIF...
...DGBBIF......DGBBIF......DGBBIF...
..DGBBBIIF....DGBBBIIF....DGBBBIIF..
..DGBBBIIF....DGBBBIIF....DGBBBIIF..
..DGBBBIIF....DGBBBIIF....DGBBBIIF..
..DGBBBIIF....DGBBBIIF....DGBBBIIF..
..DGBBBIIF....DGBBBIIF....DGBBBIIF..
.DGBBBBIIIF..DGBBBBIIIF..DGBBBBIIIF.
.DGBBBBIIIF..DGBBBBIIIF..DGBBBBIIIF.
.DGBBBBIIIF..DGBBBBIIIF..DGBBBBIIIF.
.DGBBBBIIIF..DGBBBBIIIF..DGBBBBIIIF.
.DGBBBBIIIF..DGBBBBIIIF..DGBBBBIIIF.
DGBBBBBBIIIFDGBBBBBBIIIFDGBBBBBBIIIF
DGBBBBBBIIIFDGBBBBBBIIIFDGBBBBBBIIIF
DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD
BFFBBBBBBBBFFBBBBBBBBBBFFBBBBBBBBFFB
BDDBBBBBBBBDDBBBBBBBBBBDDBBBBBBBBDDB
GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG''',
    'bomb': '''
....................IBB..O.O........
..................IB...BYYY.........
.................IB....OYGYO........
..............EEEEEEEE..YYY.........
..............EIIIIIIE.O.O.O........
..............EBBBBBBE..............
..............EEEEEEEE..............
............EEIIIDDDDFEE............
..........EEIBBBIIDDDFFFEE..........
.........EEBGGGBIIDDDFFFFEE.........
.........EIBGGBBIIDDDFFFFFE.........
........EIBBGBBIIDDDDFFFFFFE........
........EIIBBBIIDDDDFFFFFFFE........
.......EDDIIIIIDDDDDFFFFFFFFE.......
.......EDDDIIDDDDDDFFFFFFFFFE.......
.......EDDDDDDDDDDFFFFFFFFFFE.......
.......EDDDDDDDDDFFFFFFFFFFFE.......
.......EFDDDDDDFFFFFFFFFFFFFE.......
.......EFFFFFFFFFFFFFFFFFFFFE.......
.......EFFFFFFFFFFFFFFFFFFFFE.......
.......EFFFFFFFFFFFFFFFFFFFFE.......
........EFFFFFFFFFFFFFFFFFFE........
........EFFFFFFFFFFFFFFFFFFE........
.........EFFFFFFFFFFFFFFFFE.........
.........EEFFFFFFFFFFFFDFEE.........
..........EEFFFFFFFFFDFFEE..........
............EEFFFFFFFFEE............
..............EEEEEEEE..............''',
}


def flash(im):
    out = im.copy()
    out.putdata([FLASH.get(p, p) for p in im.getdata()])
    return out


def sign(rows):
    """De voorkant (36x29, vanaf 12,14 in onderdeel 04) zonder het logo: het rode paneel met zijn twee naden, en daarop het nieuwe teken."""
    im = part(146, 4).crop((12, 14, 48, 43))
    logo = {INK[k] for k in 'BDFGI'}
    for y in range(29):
        for x in range(36):
            p = im.getpixel((x, y))
            if p in logo or (p == INK['H'] and y >= 26 and 10 <= x <= 25):
                im.putpixel((x, y), INK['C' if x in (16, 19) else 'A'])
    for y, r in enumerate(rows.strip().split('\n')):
        for x, k in enumerate(r):
            if k != '.':
                im.putpixel((18 - len(r) // 2 + x, y), INK[k])
    return im


def toy_bomb(spark):
    """De bom op de veer: een gladde bal in de kleuren van de echte stekelbal (onderdeel 14), met zijn gehoornde kopje en voet, en een lont."""
    ball = part(146, 14)
    im = Image.new('RGBA', (44, 52), (0, 0, 0, 0))
    r = 17.4
    for y in range(52):
        for x in range(44):
            dx, dy = x - 22.5, y - 31.5
            d = (dx * dx + dy * dy) ** 0.5
            if d > r + 0.35:
                continue
            light = (-0.45 * dx - 0.62 * dy) / r + 0.64 * max(0, 1 - (d / r) ** 2) ** 0.5
            k = ('E' if d > r - 0.75 else 'G' if light > 0.985 else 'B' if light > 0.955 else 'I' if light > 0.9 else 'D' if light > 0.72
                 or ((0.5 * dx + 0.85 * dy) / r > 0.8 and r - 2.6 < d < r - 1.4) else 'F')
            im.putpixel((x, y), INK[k])
    im.paste(ball.crop((15, 43, 30, 47)), (15, 48), ball.crop((15, 43, 30, 47)))
    grey = {INK[k] for k in 'BDEFGI'}
    head = {(x, y) for y in range(19) for x in range(19) if ball.getpixel((x, y))[3] and ball.getpixel((x, y)) not in grey}
    for x, y in head:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                q = (x + dx, y + dy)
                if q not in head and q[0] >= 0 and q[1] >= 0 and (ball.getpixel(q) == INK['E'] or (ball.getpixel(q) == INK['G'] and q[0] < 4)):
                    im.putpixel((q[0], q[1] + 5), ball.getpixel(q))
    for x, y in head:
        im.putpixel((x, y + 5), ball.getpixel((x, y)))
    for y, k in ((10, 'E'), (11, 'I'), (12, 'B'), (13, 'D')):
        for x in range(21, 31):
            im.putpixel((x, y), INK['E' if x in (21, 30) else 'G' if x == 23 and y in (11, 12) else k])
    for k, pts in (('T', ((26, 9), (27, 9), (27, 8), (28, 8), (28, 7), (29, 6), (30, 6), (31, 6), (32, 7))), ('J', ((26, 8), (27, 7), (28, 6), (29, 5), (30, 5)))):
        for p in pts:
            im.putpixel(p, INK[k])
    for row, y in zip(spark.strip().split('\n'), range(3, 11)):
        for x, k in enumerate(row):
            if k != '.':
                im.putpixel((31 + x, y), INK[k])
    return im


SPARKS = ['...Y....\n..O...O.\n...Y....\n..YGYY..\n...Y....\n.O...O..\n...O....', '.....Y..\nO.O...O.\n..YGY...\n..GGG...\n..YGY..O\n........\n....Y...']
OWN.update({k: sign(v) for k, v in SIGNS.items()})
OWN['open'] = part(146, 2).crop((12, 30, 48, 59))      # het logo met zijn ogen aan
OWN['toy0'], OWN['toy1'] = toy_bomb(SPARKS[0]), toy_bomb(SPARKS[1])
OWN.update({k + '!': flash(v) for k, v in OWN.items()})

# waar de doos staat per stand van de kleppen (0 = wijd open .. 4 = dicht): zo zit de voorkant altijd op dezelfde plek
BOX = ((2, 55), (18, 49), (18, 58), (18, 70), (18, 74))


def cube(side='open', box=None, toy=0, fl=0, dk=0, peek=0, ck=26, n=0, off=False):
    """side: de kant die boven ligt ('shut' = nog dicht); toy: zoveel lager dan normaal staat zijn speelgoed (min = hoger); off: de veer zonder speelgoed"""
    closed = side in ('shut', 'shield')
    if box is None:
        box = 4 if closed else 0
    o = [(146, ck, 2 - peek, 80, 0, dk)] if peek else []
    if not closed and box < 2:
        coil, cap = (47, 46) if fl else (42, 41)
        o += [(146, coil, 41, y + toy, 0, dk) for y in ((75, 67, 59) if toy < 0 else (67, 59))] + [(146, cap, 36, 52 + toy, 0, dk)]
        if not off:
            o.append({'spikes': (146, 19 if fl else 14, 26, 5 + toy, 0, dk), 'open': (146, (15 if fl else 10) + n % 3, 21, 6 + toy, 0, dk),
                      'bomb': ('own', f'toy{n % 2}' + ('!' if fl else ''), 26, toy, 0, dk)}[side])
    o.append((146, box + (5 if fl else 0), *BOX[box], 0, dk))
    if side in OWN and (side != 'open' or box in (0, 4)):
        o.append(('own', side + ('!' if fl else ''), 30, 88, 0, dk))
    return o


OUT_ = 15     # zo ver steekt Eggman's cockpit uit op zijn eigen kant
poses, anims = {}, {}
# ('tossed': nog steeds de bomkant, maar de bom is al gegooid)
for s in ('shut', 'shield', 'spikes', 'open', 'bomb', 'tossed'):
    out = OUT_ if s == 'open' else 0

    def pose(s=s, **o):
        return cube('bomb', off=True, **o) if s == 'tossed' else cube(s, **o)
    # (de doos dicht: af en toe rammelen de kleppen)
    if s in ('shut', 'shield'):
        still = {0: pose(), 1: pose(box=3)}
        order, fps = [0] * 9 + [1, 0, 1], 8
    elif s == 'open':
        still = {n: pose(peek=out + k, ck=26 + n, n=k) for n, k in enumerate((0, 1, 2, 1))}
        order, fps = [0, 1, 2, 3], 4
    elif s in ('spikes', 'tossed'):
        still = {n: pose(toy=n) for n in range(3)}
        order, fps = [0, 1, 2, 1], 5
    else:
        still = {n: pose(toy=n // 2, n=n) for n in range(4)}
        order, fps = [0, 1, 2, 3], 8
    poses.update({f'idle{s}_{n}': o for n, o in still.items()})
    poses.update({f'hurt{s}_0': pose(fl=1, peek=out, ck=30), f'hurt{s}_1': pose(peek=out, ck=31)})
    poses.update({f'laugh{s}_{n}': pose(peek=max(12, out) + 2 * n, ck=28 + n) for n in range(2)})
    # (kapot: een bom die nog op de veer stond is mee ontploft)
    end = 'tossed' if s == 'bomb' else s
    poses.update({f'ko{s}_0': pose(end, peek=max(12, out), ck=32, dk=0.3), f'dead{s}_0': pose(end, dk=0.55)})
    anims[f'idle{s}'] = ([f'idle{s}_{n}' for n in order], fps, -1)
    anims[f'hurt{s}'] = ([f'hurt{s}_{n}' for n in (0, 1, 0, 1)], 12, 0)
    anims[f'laugh{s}'] = ([f'laugh{s}_{n}' for n in (0, 1) * 3], 8, 0)
    # de kleppen op hun weg open of dicht, en de dichte doos met zijn draaipunt in het midden (voor als hij door de lucht rolt)
    poses.update({f'lid{s}_{b}': pose(box=b) for b in ((1, 2, 3) if s == 'shield' else (2, 3))})
    if s != 'tossed':
        add(f'eb_fx_die_{s}', pose(box=4), (48, 102))
    if s not in ('shut', 'shield'):
        # het speelgoed gaat erin (half, bijna weg) en springt eruit (te ver, en dan terug)
        poses.update({f'in{s}_0': pose(toy=14, peek=out // 2), f'in{s}_1': pose(box=1, toy=42), f'pop{s}_0': pose(toy=-9, peek=out and out + 2)})
    if s in ('spikes', 'open'):
        poses[f'off{s}_0'] = cube(s, off=True, peek=out)      # het speelgoed is even weg
boss('cube', (48, 133), poses, {**anims, 'idle': anims['idleopen'], 'hurt': anims['hurtopen'], 'laugh': anims['laughopen']})
for n in range(3):
    add(f'eb_fx_toyplane_{n}', [(146, 10 + n, 0, 0)], (24, 24))
anim('eb_fx_toyplane', ['eb_fx_toyplane_0', 'eb_fx_toyplane_1', 'eb_fx_toyplane_2', 'eb_fx_toyplane_1'], 16)
add('eb_fx_toyball', [(146, 14, 0, 0)], (22, 26))
for n in range(2):
    add(f'eb_fx_toybomb_{n}', [('own', f'toy{n}', 0, 0)], (22, 31))
anim('eb_fx_toybomb', ['eb_fx_toybomb_0', 'eb_fx_toybomb_1'], 10)
add('eb_fx_coil', [(146, 42, 0, 0)], (7, 4))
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
    W = 2048      # (niet hoger dan 4096: dat is op telefoons het grootste plaatje)
    x = y = row = 0
    pos, seen = {}, {}
    for n in names:
        im = FRAMES[n][0]
        same = (im.size, im.tobytes())
        if same in seen:      # precies hetzelfde plaatje: dan ook dezelfde plek
            pos[n] = seen[same]
            continue
        if x + im.width + 1 > W:
            x, y, row = 0, y + row + 1, 0
        pos[n] = seen[same] = (x, y)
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

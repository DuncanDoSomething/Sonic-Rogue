"""De Sonic Factory (Sonic Advance 3) als hub, zoals in SA3: onderin de vloer met de rode pipe (de shop) en links een veer
omhoog; op de machine sta je, en daarboven hangen de monitors. Plus zone-plaatjes voor in de monitors, de achtergrond en Sonic.

Gebruik: python tools/build_factory.py "<map met de bronnen>" src/assets
Bronnen (buiten de repo: Downloads/Sonic rogue + OC/Sonic Factory):
- origineel/sonic_factory_spitfya.png   "Sonic Advance 3 - Backgrounds - Sonic Factory", ripped by Spitfya: de LEVEL MAP
                                        (twee lagen van 576 x 290: achter de muren, machine en vloer; voor de monitors en de pipe)
- tileset/sfcg/3.png                    "Sonic Advance 3 - Tilesets - Sonic Factory & Chao Garden", ripped by Techokami: de monitor
- origineel/sa3_Sonic_the_Hedgehog.png  "Sonic Advance 3 - Playable Characters - Sonic", ripped by Ren "Foxx" Ramos
- origineel/sa3_springs_ice.png         "Sonic Advance 3 - Springs", ripped by Ice
- origineel/sa2_effects_spitfya.png     "Sonic Advance 2 - All Effects", ripped by Spitfya: de stofwolk achter de spin dash
- origineel/sa3_common_objects_flare.png "Sonic Advance 3 - Common Objects", ripped by Flare: de mechanische chao (het gidsje)
- origineel/sa2_Sonic_ice.png           "Sonic Advance 2 - Sonic", ripped by Ice: de veer-sprong (rij 18)
Uit (src/assets/factory): factory_room.png + factory_front.png + room.json (vloer, muren, machine, pipe, veer, plekken),
factory_tv.png, factory_bg.png, factory_icon_<zone>.png (de SA3-zones) en de atlas factory.png/json/_anims.json.
Alles in pixels van de GBA (1x); de game tekent de hub 2x zo groot.
"""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from _moveatlas import MoveAtlas
from _sheetrows import sheet_rows

SRC, OUT = sys.argv[1:3]
DST = os.path.join(OUT, 'factory'); os.makedirs(DST, exist_ok=True)
PURPLE = (227, 67, 255)
sheet = Image.open(os.path.join(SRC, 'origineel', 'sonic_factory_spitfya.png')).convert('RGBA')
crop = lambda box: sheet.crop(box)


def clear(im):
    """Het paars van de sheet en het magenta van de tileset doorzichtig."""
    a = np.array(im.convert('RGBA'))
    for c in (PURPLE, (255, 0, 255)):
        a[(np.abs(a[:, :, :3].astype(int) - c).sum(axis=2) < 8)] = 0
    return Image.fromarray(a)


def chunk(n):
    return clear(Image.open(os.path.join(SRC, 'tileset', 'sfcg', f'{n}.png')))


def save(im, name):
    im.save(os.path.join(DST, name), optimize=True)


# ---------------------------------------------------------------- de kamer (de LEVEL MAP: twee lagen van 576 x 290)
# SA3 heeft 6 monitors; wij 9 zones: de machine (en de vloer) worden 3 monitors breder door rechte kolommen te herhalen
# (een links en een rechts van het scherm, zodat SELECT A ZONE in het midden blijft).
LA = np.array(clear(crop((392, 22, 968, 312))))     # achter: muren, machine, vloer
LB = np.array(clear(crop((392, 312, 968, 600))))    # voor: de monitors nog eens en de rode pipe
LA0 = LA.copy()                                      # (met monitors: om hun plek te vinden)
LA[:58, 190:] = 0; LB[:58, :] = 0                    # de monitors tekent de game zelf
XA, XB, ADD = 250, 480, 96
def widen(a):
    return np.concatenate([a[:, :XA], np.repeat(a[:, XA:XA + 1], ADD, 1), a[:, XA:XB], np.repeat(a[:, XB:XB + 1], ADD, 1), a[:, XB:]], axis=1)
shift = lambda x: x + (ADD if x >= XA else 0) + (ADD if x >= XB else 0)
LA, LB = widen(LA), widen(LB)
# bovenin een plafond: daar staat in de game de banner (zo blijven de monitors eronder in beeld)
TOP = 26
W, H = LA.shape[1], LA.shape[0] + TOP
op = LA[:, :, 3] > 0
m_top = int(np.argmax(op[58:, 300])) + 58                       # bovenkant van de machine (hier sta je op)
m_bot = m_top + int(np.argmin(op[m_top:, 300]))                  # onderkant (met de schaduw): daar stoot je je hoofd
floor = m_bot + int(np.argmax(op[m_bot:, 300]))                  # de vloer
m_left = int(np.argmax(op[m_top + 24, 120:])) + 120              # linkerkant van de machine
wl = int(np.argmin(op[(m_top + floor) // 2, :200]))              # de linkermuur (rechterkant van de kast met de oranje buis)
wr_low = min(int(np.argmax(op[y, shift(420):])) + shift(420) for y in range(m_bot + 4, floor - 2))   # rechtsonder: de punten van de kartelmuur (rechts van de pipe)
# links: de kast met het groene scherm, daaronder de kartelmuur, en de kast met de oranje buis: daarop kun je staan (een richel)
box_bot = int(np.argmin(op[:, 95])) if op[0, 95] else 0               # onderkant van de groene kast (met schaduw)
ledge = box_bot + int(np.argmax(op[box_bot:, 95]))                       # bovenkant van de oranje kast
jag = max(int(np.argmin(op[y, :120])) for y in range(box_bot + 2, ledge - 2))   # de punten van de kartelmuur
def frame_right(y, x0=88):
    """De rechterkant van een kast (de witte rand, zonder zijn schaduw): waar het donkergrijs of de leegte begint."""
    for x in range(x0, x0 + 60):
        if LA[y, x, 3] == 0 or tuple(LA[y, x, :3]) == (57, 57, 57): return x
    return x0 + 60
box_r = frame_right(box_bot // 2)                                        # rechterkant van de groene kast
ledge_r = frame_right((ledge + floor) // 2)                              # en van de oranje kast
room = np.zeros((H, W, 4), np.uint8); room[TOP:] = LA
edge = LA[m_top:m_top + 10, 300]                                 # de bovenrand van de machine (grijs, wit, grijs)
room[:TOP, :] = (57, 57, 57, 255); room[TOP - 10:TOP, :] = edge[::-1][:, None, :]
save(Image.fromarray(room), 'factory_room.png')
front = np.zeros((H, W, 4), np.uint8); front[TOP:TOP + LB.shape[0]] = LB
ys_p, xs_p = np.nonzero(front[:, :, 3] > 0)
pipe = {'x': int(xs_p.min()), 'y': int(ys_p.min()), 'w': int(xs_p.max() - xs_p.min() + 1), 'h': int(ys_p.max() - ys_p.min() + 1)}
save(Image.fromarray(front[pipe['y']:pipe['y'] + pipe['h'], pipe['x']:pipe['x'] + pipe['w']]), 'factory_pipe.png')
ra = room
print('kamer', (W, H), 'machine', m_left, m_top + TOP, m_bot + TOP, 'vloer', floor + TOP, 'muren', wl, wr_low, 'pipe', pipe, 'links', box_bot + TOP, box_r, jag, ledge + TOP, ledge_r)

# ---------------------------------------------------------------- de monitor (tv met schaduw, uit blok 3)
tv = chunk(3).crop((0, 0, 72, 50))
ta = np.array(tv)
bbox = Image.fromarray(ta).getbbox(); tv = tv.crop(bbox); ta = np.array(tv)
dark = (np.abs(ta[:, :, :3].astype(int) - 57).sum(axis=2) < 6) & (ta[:, :, 3] > 0)
white = (ta[:, :, :3].min(axis=2) > 240) & (ta[:, :, 3] > 0)
# het scherm: het donkere vlak binnen de witte rand (rij/kolom die links en rechts wit heeft)
mid = ta.shape[1] // 3
ys = [y for y in range(ta.shape[0]) if dark[y, mid] and white[:y, mid].any()]
sy0, sy1 = ys[0], ys[0]
while sy1 + 1 < ta.shape[0] and dark[sy1 + 1, mid]: sy1 += 1
xs = np.nonzero(white[sy0 + 2])[0]
sx0, sx1 = int(xs[xs < mid].max()) + 1, int(xs[xs > mid].min()) - 1
screen = {'x': sx0, 'y': sy0, 'w': sx1 - sx0 + 1, 'h': sy1 - sy0 + 1}
save(tv, 'factory_tv.png')
lit = (ta[:, :, 3] > 0) & ~dark                                    # (alles behalve het donkergrijs van rand en schaduw)
neck = next(y for y in range(sy1 + 1, ta.shape[0]) if not lit[y].any())   # onderkant van de kast
foot = int(np.nonzero(lit.any(axis=1))[0].max()) + 1                   # onderkant van de voet
sx = np.nonzero(lit[neck + 1])[0]
stand = {'x': int(sx.min()), 'w': int(sx.max() - sx.min() + 1)}
print('monitor: kast tot', neck, 'voet tot', foot, stand)
print('tv', tv.size, 'scherm', screen)

# ---------------------------------------------------------------- zone-plaatjes (96 x 24, met de groene punt rechts)
icons = {k: crop((24, 22 + 26 * i, 120, 46 + 26 * i)) for i, k in enumerate(['route99', 'sunset', 'ocean', 'toy', 'twinkle', 'cyber', 'chaosangel', 'final'])}
tip = np.array(icons['route99'])
green = np.all(np.abs(tip[:, :, :3].astype(int) - tip[0, -1, :3].astype(int)) < 30, axis=2)
tx = int(min(np.nonzero(green[y])[0].min() for y in range(tip.shape[0])))   # waar de groene punt begint (bovenaan)
# (zones die niet in SA3 zitten krijgen in de game een stuk van hun eigen achtergrond: zie ART_CROP in FactoryScene)
for k, im in icons.items():
    if k in ('ocean', 'cyber', 'chaosangel'): continue
    save(im, f'factory_icon_{k}.png')

# ---------------------------------------------------------------- de achtergrond (geblokt, herhaalt)
save(crop((392, 611, 648, 867)).convert('RGB'), 'factory_bg.png')

# ---------------------------------------------------------------- de atlas: Sonic, de veer, stof, de schermen op de machine, ruis
from _moveatlas import cut
from _label import dilate, label
A_ = MoveAtlas()
son = np.array(Image.open(os.path.join(SRC, 'origineel', 'sa3_Sonic_the_Hedgehog.png')).convert('RGBA'))
rows = sheet_rows(son)
rect = lambda q: (lambda b: (b[0], b[1], b[2] - b[0], b[3] - b[1]))(rows[int(q.split('.')[0])][int(q.split('.')[1])])


def overlap(ref, a, dx, dy, part, frac):
    """Hoe goed frame `a` (dx opzij, dy omhoog) op `ref` past, met allebei de voeten op dezelfde lijn: alleen het bovenlijf
    (part='top') of alleen de benen (part='bottom'). Zelfde kleur = +1, andere kleur = -1, maar aan een kant iets = -0.5."""
    Wc, Hc, B = 160, 90, 80                     # B = de lijn waar de voeten van het eerste frame staan
    def place(img, ox, oy):
        c = np.zeros((Hc, Wc, 4), int); h, w = img.shape[:2]
        x0, y0 = Wc // 2 - w // 2 + ox, B - h - oy
        c[y0:y0 + h, x0:x0 + w] = img
        return c
    r, q = place(ref, 0, 0), place(a, dx, dy)
    h = ref.shape[0]
    rows_ = slice(B - h, B - h + int(h * frac)) if part == 'top' else slice(B - int(h * frac), B)
    r, q = r[rows_], q[rows_]
    ra_, qa = r[:, :, 3] > 0, q[:, :, 3] > 0
    both = ra_ & qa
    same = both & (np.abs(r[:, :, :3] - q[:, :, :3]).sum(axis=2) < 90)
    return same.sum() - (both & ~same).sum() - 0.5 * (ra_ ^ qa).sum()


def anchors(frames, part='top', frac=0.55, span=12):
    """Per frame het ankerpunt (x in dat frame), zodat het bovenlijf (of de voeten) stil blijft staan terwijl armen en benen
    bewegen: elk frame wordt op het eerste gelegd (zoals een animator dat doet). Daarna schuift de hele animatie zo dat het
    zwaartepunt van Sonic gemiddeld op het ankerpunt valt: dan sluiten de animaties op elkaar aan (staan, lopen, rennen)."""
    ref = np.array(frames[0]).astype(int)
    shifts = []
    for f in frames:
        a = np.array(f).astype(int)
        best = max(((overlap(ref, a, dx, dy, part, frac), -abs(dx), dx) for dx in range(-span, span + 1) for dy in range(-3, 4)))
        shifts.append(best[2])
    ax = [f.width // 2 - dx for f, dx in zip(frames, shifts)]
    cog = [float(np.nonzero(np.array(f)[:, :, 3] > 0)[1].mean()) for f in frames]
    off = float(np.mean([c - x for c, x in zip(cog, ax)]))
    return [x + off for x in ax]


def reg(ref, f, part, frac, span=12):
    """Hoeveel frame f opzij moet om op ref te passen (alleen het bovenlijf of alleen de benen)."""
    a, r = np.array(f).astype(int), np.array(ref).astype(int)
    return max(((overlap(r, a, dx, dy, part, frac), -abs(dx), dx) for dx in range(-span, span + 1) for dy in range(-3, 4)))[2]


def centred(frames, ax):
    """De hele groep zo schuiven dat Sonic's zwaartepunt gemiddeld op het ankerpunt valt (zo sluiten alle animaties aan)."""
    cog = [float(np.nonzero(np.array(f)[:, :, 3] > 0)[1].mean()) for f in frames]
    off = float(np.mean([c - x for c, x in zip(cog, ax)]))
    return [x + off for x in ax]


# ---------------------------------------------------------------- Sonic: de animaties van SA3, in hun echte volgorde en timing
# Uit de SA3-decompilatie (github.com/SAT-R/sa3, src/data/sa3/animations/animations.c): per frame het aantal ticks (60 = 1 s).
# Op de sheet staan de frames van elke animatie in die volgorde naast elkaar (de aantallen kloppen precies).
def seq(first, n):
    """n frames vanaf "rij.kolom", ook over het eind van een rij heen."""
    r, c = map(int, first.split('.')); out = []
    while len(out) < n:
        if c >= len(rows[r]): r, c = r + 1, 0
        out.append(f'{r}.{c}'); c += 1
    return out
GROUPS = {   # frames die samen een beweging zijn: (frames, hoe ze op elkaar liggen)
    'idle': (seq('0.0', 13), 'battle'), 'lookup': (seq('0.13', 5), 'bottom'), 'crouch': (seq('0.18', 4), 'chain'),
    'wait': (seq('1.4', 15), 'chain'), 'run': (seq('2.7', 40), 'run'),
    'turn': (['5.7', '5.8'], 'bottom'), 'skidturn': (seq('5.9', 4), 'chain'), 'brake': (seq('5.20', 3), 'bottom'), 'slide': (seq('6.14', 4), 'bottom'),
    'dash': (seq('4.21', 8), 'mid'), 'roll': (seq('5.3', 4), 'mid'), 'ball': (seq('10.17', 8), 'mid'), 'uncurl': (seq('11.9', 4), 'mid'),
    'spring': ([f'sa2:18.{i}' for i in range(12)], 'mid'), 'push': (seq('8.0', 7), 'front'), 'edgef': (seq('8.7', 9), 'bottom'), 'edgeb': (seq('8.16', 9), 'bottom'),
}
# de veer staat niet op de SA3-sheet maar wel op die van Advance 2 (Ice): rij 18, gespiegeld (die sheet kijkt naar rechts)
from _sa2sheet import sa2_rows
sa2r, sa2c = sa2_rows(os.path.join(SRC, 'origineel', 'sa2_Sonic_ice.png'))
sa2c = sa2c.astype(np.uint8)


def src(c):
    """(sheet, rechthoek, gespiegeld) van een frame: "rij.kolom" op de SA3-sheet of "sa2:rij.kolom"."""
    if c.startswith('sa2:'):
        r, k = map(int, c[4:].split('.')); b = sa2r[r][k]
        return sa2c, (b[0], b[1], b[2] - b[0], b[3] - b[1]), True
    return son, rect(c), False


def cutc(c):
    sheet, r, m = src(c)
    return cut(sheet, *r, mirror=m)


idle_png = np.array(Image.open(os.path.join(OUT, 'sonic_idle.png')).convert('RGBA')).astype(int)
idle_cells = [idle_png[:, i * 34:(i + 1) * 34] for i in range(idle_png.shape[1] // 34)]


def in_battle_idle(f):
    """Waar dit frame in de battle-idle staat (die komt uit een opname van het echte spel, dus met de echte uitlijning)."""
    a = np.array(f).astype(int); h, w = a.shape[:2]
    for cell in idle_cells:
        for y in range(cell.shape[0] - h + 1):
            for x in range(cell.shape[1] - w + 1):
                win = cell[y:y + h, x:x + w]
                if ((a[:, :, 3] > 0) == (win[:, :, 3] > 0)).all() and (np.abs(win[:, :, :3] - a[:, :, :3])[a[:, :, 3] > 0] < 4).all():
                    return x, y
    return None


ANCHOR = {}   # frame -> (x in het frame waar Sonic staat, hoeveel hoger dan de voetlijn)
for g, (cells, how) in GROUPS.items():
    frames = [cutc(c) for c in cells]
    dy = [0] * len(frames)
    if how == 'mid':
        ax = [float(np.nonzero(np.array(f)[:, :, 3] > 0)[1].mean()) for f in frames]
    elif how == 'battle':
        # de idle: zoals hij in het spel staat (de schoentik zit niet in de opname: die op het bovenlijf leggen)
        at = [in_battle_idle(f) for f in frames]
        ax, base = [], next(i for i, q in enumerate(at) if q)
        for f, q in zip(frames, at):
            if q: ax.append(17 - q[0]); dy[len(ax) - 1] = 35 - (q[1] + f.height)
            else: ax.append(ax[base] if False else (17 - at[base][0]) + (frames[base].width / 2 - f.width / 2) - reg(frames[base], f, 'top', 0.55))
        print('idle uit de battle-opname:', sum(1 for q in at if q), 'van de', len(at))
    elif how == 'front':
        # duwen: de handen staan tegen de muur (links: de sheet kijkt naar links), dus die blijven op hun plek
        ax = [float(np.nonzero(np.array(f)[:, :, 3].any(axis=0))[0].min()) + 14 for f in frames]
    elif how == 'chain':
        ax = [frames[0].width / 2]
        for i in range(1, len(frames)):
            ax.append(ax[i - 1] - (frames[i - 1].width / 2 - frames[i].width / 2) - reg(frames[i - 1], frames[i], 'bottom', 0.3))
    elif how == 'run':
        # vijf fases van 8 frames: in elke fase blijft het bovenlijf stil, en de fases liggen op de jog (fase 3)
        ref = frames[16]
        ax = []
        for k in range(5):
            ph = frames[k * 8:(k + 1) * 8]
            a0 = ref.width / 2 + (ph[0].width / 2 - ref.width / 2) - reg(ref, ph[0], 'top', 0.5, 16)
            for f in ph: ax.append(a0 - (ph[0].width / 2 - f.width / 2) - reg(ph[0], f, 'top', 0.55))
    else:
        ax = [frames[0].width / 2 - (frames[0].width / 2 - f.width / 2) - reg(frames[0], f, 'bottom', 0.3) for f in frames]
    ax = centred(frames, ax)
    for c, x, d in zip(cells, ax, dy): ANCHOR[c] = (x, d)
# de lange wacht: liggend rust zijn lijf op de vloer (Duncan, 19 dec 2026: "hij ligt niet op de grond maar zweeft erboven").
# Op de onderste pixel uitgelijnd (zijn hand) zweefde zijn lijf 2 px; nu ligt het op de vloerlijn en zijn hand ligt ervoor,
# net als de voorste voet bij het staan. Frame 4-5 (gaat liggen) zakt 1 px mee, vanaf 6 (ligt) 2 px.
for i, d in {4: -1, 5: -1, **{i: -2 for i in range(6, 15)}}.items():
    c = GROUPS['wait'][0][i]
    ANCHOR[c] = (ANCHOR[c][0], d)

idle_seq = [(i, 6) for i in range(8)] + [(i, 6) for i in (0, 1, 8, 9, 4, 5, 6, 7)] + [(i, 6) for i in range(8)] + \
    [(10, 6), (11, 12), (12, 6), (11, 6), (12, 6), (11, 12), (10, 8)] + [(i, 6) for i in (0, 5, 6, 7)]
wait_seq = [(0, 8), (1, 8), (2, 10), (3, 7), (4, 6), (5, 6), (6, 6), (7, 42)] + [(8, 12), (7, 12)] * 3 + [(8, 12), (7, 42), (9, 8), (10, 6), (11, 20)]
G = lambda g, i: GROUPS[g][0][i]
ANIMS = {   # naam: ([(groep, frame-nummer in die animatie, ticks)], herhalen)
    'fac_idle': ([('idle', i, t) for i, t in idle_seq], -1),
    'fac_wait': ([('wait', i, t) for i, t in wait_seq], 0), 'fac_wait_loop': ([('wait', i, 20) for i in (12, 13, 14)], -1),
    'fac_lookup': ([('lookup', 0, 4), ('lookup', 1, 4)], 0), 'fac_lookup_loop': ([('lookup', i, 12) for i in (2, 3, 2, 4)], -1),
    'fac_lookup_back': ([('lookup', 1, 2), ('lookup', 0, 2)], 0),
    'fac_crouch': ([('crouch', i, 1) for i in range(4)], 0), 'fac_crouch_up': ([('crouch', 1, 1), ('crouch', 0, 1)], 0),
    **{f'fac_run{k}': ([('run', k * 8 + i, 8) for i in range(8)], -1) for k in range(5)},
    'fac_turn': ([('turn', 0, 1), ('turn', 1, 1)], 0), 'fac_skidturn': ([('skidturn', i, 2) for i in range(4)], 0),
    'fac_brake_in': ([('brake', 0, 2)], 0), 'fac_brake': ([('brake', 1, 4), ('brake', 2, 4)], -1),
    'fac_slide_in': ([('slide', 0, 1), ('slide', 1, 1)], 0), 'fac_slide': ([('slide', 2, 3), ('slide', 3, 3)], -1),
    'fac_dash': ([('dash', i, 2) for i in range(4)], -1), 'fac_dash_rev': ([('dash', i, 2) for i in range(4, 8)], 0),
    'fac_roll': ([('roll', i, 2) for i in range(4)], -1),
    'fac_ball': ([('ball', i, 2) for i in range(8)], -1),
    'fac_uncurl_in': ([('uncurl', 0, 1)], 0), 'fac_uncurl': ([('uncurl', i, 2) for i in (1, 2, 3)], -1),
    'fac_spring_in': ([('spring', 0, 3)], 0), 'fac_spring': ([('spring', i, 3) for i in (1, 2, 3)], -1),
    'fac_apex': ([('spring', 0, 2), ('spring', 4, 2), ('spring', 5, 2), ('spring', 6, 3), ('spring', 7, 3), ('spring', 8, 3)], 0),
    'fac_fall': ([('spring', i, 3) for i in (9, 10, 11)], -1),
    'fac_push_in': ([('push', 0, 4)], 0), 'fac_push': ([('push', i, 6) for i in range(1, 7)], -1),
    'fac_edgef_in': ([('edgef', 0, 3)], 0), 'fac_edgef': ([('edgef', i, 3) for i in range(1, 9)], -1),
    'fac_edgeb_in': ([('edgeb', 0, 3)], 0), 'fac_edgeb': ([('edgeb', i, 4) for i in range(1, 9)], -1),
}
for name, (steps, rep) in ANIMS.items():
    cells = [G(g, i) for g, i, _ in steps]
    frames = [cutc(c) for c in cells]
    A_.anims[name] = dict(frames=frames, ms=[round(t * 1000 / 60) for _, _, t in steps], repeat=rep, kind='feet',
                          dy=[ANCHOR[c][1] for c in cells], dx=[ANCHOR[c][0] - f.width / 2 for c, f in zip(cells, frames)], anchor='mid')

# de veer (SA3, rood): in rust kort, bij een sprong lang, dan veert hij terug
spr = np.array(Image.open(os.path.join(SRC, 'origineel', 'sa3_springs_ice.png')).convert('RGBA'))
def key_out(a, *cols):
    a = a.copy()
    for c in cols: a[(np.abs(a[:, :, :3].astype(int) - c).sum(axis=2) < 10)] = 0
    ys, xs = np.nonzero(a[:, :, 3] > 0)
    return Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
SPR = [key_out(spr[y0:y1, x0:x1], (0, 96, 0), (0, 137, 210)) for (x0, y0, x1, y1) in
       [(103, 71, 136, 96), (171, 55, 204, 96), (205, 63, 238, 96), (239, 55, 272, 96), (137, 71, 170, 96)]]
A_.fx('fac_spring_idle', [SPR[0]], 1000, 0, bottom=True)
A_.fx('fac_spring_go', [SPR[1], SPR[2], SPR[3], SPR[2], SPR[4], SPR[0]], [50, 50, 50, 50, 70, 100], 0, bottom=True)

# uit "Sonic Advance 3 - Common Objects" (Flare): de mechanische chao met propeller (het gidsje in de Factory) en het stof
com = np.array(Image.open(os.path.join(SRC, 'origineel', 'sa3_common_objects_flare.png')).convert('RGBA'))
def com_cells(y0, y1):
    """De vakjes (magenta) in een strook, allemaal met hetzelfde kader bijgesneden: zo blijft wat stilstaat op zijn plek."""
    band = com[y0:y1]; mag = np.all(band[:, :, :3] == [255, 0, 255], axis=2)
    cols = mag.any(axis=0); runs = []; x = 0
    while x < band.shape[1]:
        if not cols[x]: x += 1; continue
        x0 = x
        while x < band.shape[1] and cols[x]: x += 1
        runs.append((x0, x))
    cells = [np.where(mag[:, x0:x1, None], 0, band[:, x0:x1]).astype(np.uint8) for x0, x1 in runs]
    ys, xs = np.nonzero(np.max([c[:, :, 3] for c in cells], axis=0) > 0)
    return [Image.fromarray(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]) for c in cells]
chao = com_cells(144, 168)
A_.fx('fac_chao', chao, 67, -1)          # (de propeller: 4 ticks per beeld)
print('chao', len(chao), [i.size for i in chao])

# stof (SA2-effecten): kleine wolkjes bij het remmen, en de stofwolk achter de spin dash
fxs = np.array(Image.open(os.path.join(SRC, 'origineel', 'sa2_effects_spitfya.png')).convert('RGBA'))
def cells(y0, y1, x1=380):
    """De vakjes (paars) in een strook van de effecten-sheet, van links naar rechts, met het paars doorzichtig."""
    band = fxs[y0:y1, :x1]; purple = np.array([116, 18, 142])   # (het paars van de SA2-sheet, zoals in build_battle_fx.py)
    pm = np.all(np.abs(band[:, :, :3].astype(int) - purple) < 10, axis=2)
    lab, n = label(pm | (band[:, :, 3] > 0) & ~np.all(band[:, :, :3] == 0, axis=2))
    out = []
    for k in range(1, n + 1):
        ys, xs = np.nonzero(lab == k)
        if len(xs) < 60: continue
        c = band[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()
        c[np.all(np.abs(c[:, :, :3].astype(int) - purple) < 10, axis=2)] = 0
        yy, xx = np.nonzero(c[:, :, 3] > 0)
        if not len(xx): continue
        out.append((xs.min(), Image.fromarray(c[yy.min():yy.max() + 1, xx.min():xx.max() + 1])))
    return [im for _, im in sorted(out, key=lambda t: t[0])]
skid = cells(419, 436)
if len(skid) == 1:   # (de vier vakjes liggen tegen elkaar: in vieren knippen en elk bijsnijden)
    a = np.array(skid[0]); w4 = a.shape[1] / 4
    skid = [Image.fromarray(a[:, round(i * w4):round((i + 1) * w4)]) for i in range(4)]
    skid = [im.crop(im.getbbox()) for im in skid]
dash = [d for d in cells(617, 643, 190) if d.height > 6]
print('stof', len(skid), [i.size for i in skid], len(dash), [i.size for i in dash])
A_.fx('fac_dust_skid', skid[:4], 60, 0)
A_.fx('fac_dust_dash', dash[:4], 50, -1, bottom=True)

# de schermen op de machine: "SELECT A ZONE" loopt voorbij, het pijltje omhoog knippert (uit de sheet)
sel = [crop((24 + 114 * (i % 4), 1049 + 19 * (i // 4), 136 + 114 * (i % 4), 1066 + 19 * (i // 4))) for i in range(18)]
sel = [crop((24, 1022, 136, 1039)), crop((138, 1022, 250, 1039))] + sel
A_.fx('fac_select', sel, [900, 300] + [90] * 18, -1)
A_.fx('fac_arrow', [crop((24 + 34 * i, 978, 56 + 34 * i, 995)) for i in range(9)], [90, 90, 90, 90, 90, 90, 90, 90, 500], -1)
# het pijltje omhoog uit dat scherm, los: wit met een donker randje (in het spel gekleurd: blauw = Calm, rood = Wild)
a0 = np.array(crop((24, 978, 56, 995))).astype(int)
gl = (a0[:, :, 1] > 150) & (a0[:, :, 0] < 150)
ys, xs = np.nonzero(gl); gl = np.pad(gl[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 1)
ring = np.zeros_like(gl)
for dy in (-1, 0, 1):
    for dx in (-1, 0, 1): ring |= np.roll(np.roll(gl, dy, 0), dx, 1)
up = np.zeros(gl.shape + (4,), np.uint8); up[ring & ~gl] = (40, 40, 48, 255); up[gl] = (255, 255, 255, 255)
A_.fx('fac_uparrow', [Image.fromarray(up)], 1000, 0)
# ruis voor een monitor die nog dicht zit (grijs, rustig)
rng = np.random.RandomState(9)
noise = []
for f in range(4):
    a = rng.randint(70, 170, size=(screen['h'], screen['w'])).astype(np.uint8)
    a[rng.rand(screen['h']) < 0.25] //= 2                    # een paar donkere strepen
    noise.append(Image.fromarray(np.dstack([a, a, a + 8, np.full_like(a, 255)])))
A_.fx('fac_static', noise, 70, -1)
A_.save(DST, 'factory', 'Sonic Advance 3 (SEGA, Dimps): Sonic sprites ripped by Ren "Foxx" Ramos; Sonic Factory screens ripped by Spitfya; springs ripped by Ice; common objects ripped by Flare. Sonic Advance 2: Sonic ripped by Ice, effects ripped by Spitfya.')

# ---------------------------------------------------------------- waar de schermen op de machine zitten (zoeken in de kamer)
def find(img, x0, x1, y0, y1, where=None):
    where = ra if where is None else where
    t = np.array(img).astype(int); m = t[:, :, 3] > 0; best = (1 << 60, 0, 0)
    for y in range(y0, y1):
        for x in range(x0, x1):
            win = where[y:y + t.shape[0], x:x + t.shape[1]].astype(int)
            if win.shape[:2] != t.shape[:2]: continue
            d = np.abs(win[:, :, :3] - t[:, :, :3])[m].sum()
            if d < best[0]: best = (d, x, y)
    return {'x': best[1], 'y': best[2], 'diff': int(best[0])}
# (in de level map zijn de schermen leeg, cyaan: daar komen SELECT A ZONE en het pijltje overheen, in het midden)
cy_m = np.all(np.abs(ra[:, :, :3].astype(int) - ra[TOP + m_top + 8, shift(372), :3].astype(int)) < 12, axis=2) & (ra[:, :, 3] > 0)
lab_c, n_c = label(cy_m)
scr = sorted(((lambda ys, xs: (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))(*np.nonzero(lab_c == k)) for k in range(1, n_c + 1)), key=lambda b: b[1])
(s0, s1) = scr[0], scr[-1]
sel_at = {'x': (s0[0] + s0[2]) // 2 - 56, 'y': (s0[1] + s0[3]) // 2 - 8}
arrow_at = {'x': (s1[0] + s1[2]) // 2 - 16, 'y': (s1[1] + s1[3]) // 2 - 8}
tv0 = find(tv, 186, 214, 0, 10, LA0)
print('schermen', sel_at, arrow_at, 'eerste monitor', tv0)

# ---------------------------------------------------------------- plekken
# de rij monitors boven de machine: de 9 zones en als laatste de eindbaas (die zit dicht tot het eind). Om de 60 px (in SA3
# om de 64, maar zo past de tiende erbij), en de laatste eindigt waar de rij van 9 om de 64 px zou eindigen
STEP, TVB = 60, 48                                      # (de tv zelf is 48 breed; het plaatje heeft rechts nog schaduw)
tw, th = tv.size
end = tv0['x'] + 64 * 8 + TVB
row = [{'x': end - TVB - STEP * (9 - i), 'y': TOP + tv0['y']} for i in range(10)]
spring = {'x': ledge_r + SPR[0].width // 2, 'y': TOP + floor, 'w': SPR[0].width, 'h': SPR[0].height}   # (midden onderaan; tegen de muur links, zoals in SA3)
# de battle-idle (sonic_idle.png, cellen van 34 x 37): waar zijn zwaartepunt zit, zodat hij aansluit op de andere animaties
idle = np.array(Image.open(os.path.join(OUT, 'sonic_idle.png')).convert('RGBA'))
idle_cx = float(np.mean([np.nonzero(idle[:, i * 34:(i + 1) * 34, 3] > 0)[1].mean() for i in range(idle.shape[1] // 34)]))
idle_bottom = int(np.nonzero(idle[:, :, 3].max(axis=1) > 0)[0].max())
json.dump({'w': W, 'h': H, 'top': TOP, 'floor': TOP + floor, 'wallLeft': wl, 'wallRight': W, 'wallRightLow': wr_low,
           'machine': {'x': m_left, 'top': TOP + m_top, 'bottom': TOP + m_bot}, 'left': {'boxBottom': TOP + box_bot, 'boxRight': box_r, 'jag': jag, 'ledge': TOP + ledge, 'ledgeRight': ledge_r}, 'pipe': pipe, 'spring': spring,
           'spawn': {'x': wr_low - 30, 'y': TOP + floor}, 'idle': {'ox': round(idle_cx / 34, 4), 'oy': round((idle_bottom + 1) / idle.shape[0], 4)}, 'tv': {'w': tw, 'h': th, 'body': TVB, 'screen': screen, 'neck': neck, 'foot': foot, 'stand': stand},
           'select': sel_at, 'arrow': arrow_at, 'row': row}, open(os.path.join(DST, 'room.json'), 'w'), indent=1)

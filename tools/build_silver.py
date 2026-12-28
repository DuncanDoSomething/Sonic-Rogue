"""Silver: alle poses en zijn puin, in een atlas 'silver'.

Gebruik: python tools/build_silver.py <sheet_moe_mac_cornick.png> src/assets
Bronnen:
- "Silver the Hedgehog - Sonic Battle Style" door Moe Mac Cornick (The Spriters Resource; "give credit if used"), kijkt naar LINKS
- de rotsen: Sonic Battle, al in src/assets/knuxkit (tools/build_knuckles_moves.py)
De andere plaatjes van Silver (character select, cut-in, portret, icoontje) staan los in src/assets; hoe die gemaakt zijn staat in
docs/design/silver.md.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from _label import dilate, label
from _moveatlas import MoveAtlas, feet_x

SHEET, OUT = sys.argv[1:3]
a = np.array(Image.open(SHEET).convert('RGBA'))
bg = a[2, 2, :3].astype(int)
a[np.abs(a[:, :, :3].astype(int) - bg).sum(axis=2) < 12] = 0
ROWS = [(0, 41), (51, 91), (99, 141), (152, 191), (198, 244), (250, 294), (300, 342), (349, 391), (400, 441), (450, 491), (503, 544), (551, 595), (603, 645), (650, 690), (700, 744), (750, 793),
        (797, 846), (861, 887), (911, 936), (961, 986), (1000, 1042), (1061, 1087), (1099, 1142), (1151, 1190), (1201, 1242), (1252, 1295), (1298, 1344), (1356, 1391), (1403, 1443), (1450, 1491)]
# elk los stuk hoort bij het vak waar zijn midden in valt; losse strepen (van een trap) bij de dichtstbijzijnde pose
cell = {}
for r, (y0, y1) in enumerate(ROWS):
    part = a[y0:y1]; m = part[:, :, 3] > 0; lab, n = label(dilate(m)); pieces = []
    for k in range(1, n + 1):
        ys, xs = np.nonzero((lab == k) & m)
        if len(xs): pieces.append((len(xs), xs.mean(), k))
    bodies = {}
    for size, cx, k in sorted(pieces, reverse=True):
        c = int(np.clip(round((cx - 22) / 50), 0, 7))
        if c in bodies or size > 150: bodies.setdefault(c, []).append(k)
        else: bodies.setdefault(min(bodies, key=lambda q: abs(q * 50 + 22 - cx)) if bodies else c, []).append(k)
    for c, ks in bodies.items():
        img = part.copy(); img[~(np.isin(lab, ks) & m)] = 0; ys, xs = np.nonzero(img[:, :, 3])
        cell[(r, c)] = np.ascontiguousarray(img[ys.min():ys.max() + 1, xs.min():xs.max() + 1])


class Atlas(MoveAtlas):
    def pose(self, name, cells, ms, repeat=0, anchor='feet', dy=None):
        """cells: 'rij.kolom' van de sheet."""
        fr = [Image.fromarray(cell[tuple(int(v) for v in q.split('.'))]) for q in cells.split()]
        self.anims[name] = dict(frames=fr, ms=ms if isinstance(ms, list) else [ms] * len(fr), repeat=repeat, kind='feet', dy=dy or [0] * len(fr), dx=[0] * len(fr), anchor=anchor)


A = Atlas()
# ---------------------------------------------------------------- gewoon
A.pose('silver_idle', '0.0 0.1 0.2 0.3 0.4 0.5', 125, -1)
A.pose('silver_wait', '2.6 2.5 2.4 2.5 2.6 2.2 2.0 2.1 2.0 2.1 2.2 2.6', [120, 700, 160, 500, 120, 120, 180, 180, 180, 180, 140, 120])
A.pose('silver_run', '3.0 3.1', 55, -1, 'head')
A.pose('silver_spin', '6.0 6.1 6.2', 42, -1, 'mid')
A.pose('silver_hurt', '26.3 26.4', 90, 0, 'head')
A.pose('silver_ko', '26.3 26.6 26.7 27.0 27.3 27.4', [90, 70, 80, 90, 110, 400], 0, 'mid')
# victory: een break dance (Duncans idee, 18 dec): op zijn handen, de benen twee keer rond, een handstand die hij even vasthoudt
# (een "freeze") en dan springt hij op. Het midden van zijn lijf staat stil: met de voeten als ankerpunt sprong hij 14 px opzij
# zodra zijn handen de grond raakten. (Het eerste frame half, dan sluit het aan op hoe hij stond.)
A.pose('silver_victory', '10.0 10.1 10.2 10.3 10.4 10.5 10.6 10.7 10.3 10.4 10.5 10.6 10.7 11.0 11.1 11.2 11.3 11.4 11.5 11.6 11.7',
       [90, 70, 70, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 70, 70, 90, 500, 70, 70, 90, 900])
_v = A.anims['silver_victory']
_v['dx'] = [(np.nonzero(np.array(f)[:, :, 3])[1].mean() - feet_x(f)) * (0.5 if i == 0 else 1) for i, f in enumerate(_v['frames'])]
# ---------------------------------------------------------------- bewegen
A.pose('slv_prep', '16.0 16.1 16.2', 45)
A.pose('slv_rocket', '16.3 16.4 16.5', 45, -1, 'head')
A.pose('slv_rocketout', '16.6 16.7', 60, 0, 'head')
A.pose('slv_jump', '4.4 4.5', 60, 0, 'head')
A.pose('slv_float', '4.6 4.7', 130, -1, 'head')
A.pose('slv_fall', '5.2 5.3 5.4', 60, 0, 'head')
A.pose('slv_land', '5.5 5.6 5.7', [70, 70, 80])
A.pose('slv_ball', '21.0 21.1 21.2 21.3', 35, -1, 'mid')
A.pose('slv_flip', '15.0 15.1 15.2', 45, -1, 'mid')
# ---------------------------------------------------------------- klappen
A.pose('slv_punch', '7.0 7.1 7.2 7.3 7.4', [35, 35, 60, 60, 45])
A.pose('slv_kick', '8.0 8.1 8.2 8.3 8.4', [35, 45, 60, 60, 45])
A.pose('slv_upkick', '9.0 9.1 9.2 9.3 9.4', [35, 45, 55, 60, 60], 0, 'head')
A.pose('slv_divekick', '10.1 10.2 10.3 10.4 10.5 10.6 10.7', [40, 40, 45, 70, 50, 45, 45], 0, 'mid')
A.pose('slv_handstand', '11.0 11.1 11.2 11.3 11.4 11.5 11.6', [40, 45, 60, 60, 50, 45, 45], 0, 'mid')
A.pose('slv_flipkick', '12.0 12.1 12.2 12.3 12.4 12.5 12.6', [40, 45, 55, 60, 50, 45, 45], 0, 'mid')
A.pose('slv_sweep', '13.1 13.2 13.3 13.4 13.5 13.6 13.7', [35, 35, 35, 45, 50, 40, 40], 0, 'mid')
A.pose('slv_axe', '15.1 15.2 15.3 15.4 15.5 15.6 15.7', [35, 35, 45, 70, 60, 45, 50], 0, 'mid')
A.pose('slv_wheel', '25.0 25.1 25.2 25.3 25.4 25.5', 32, -1, 'mid')
# ---------------------------------------------------------------- psychokinese
A.pose('slv_gather', '20.0 20.1 20.2 20.3', [50, 60, 70, 80])
A.pose('slv_gatherloop', '20.1 20.2 20.3 20.2', 80, -1)
A.pose('slv_push', '20.4 20.5 20.6 20.7', [40, 90, 120, 70])
A.pose('slv_palm', '23.0 23.1 23.2', [70, 70, 60])
A.pose('slv_airpalm', '23.3 23.4 23.5', [45, 80, 80], 0, 'head')
A.pose('slv_focus', '5.0 5.1', 90, -1, 'head')
A.pose('slv_airthrow', '24.0 24.1 24.2', [70, 70, 70], 0, 'head')
A.pose('slv_pose', '4.1 4.2 4.3', [70, 80, 400])
A.pose('slv_front', '2.4 2.5', [80, 400])
# voor zijn upgrades
A.pose('silver_guard', '22.7 23.0 23.1 23.0', [90, 240, 240, 240], -1)
A.pose('slv_dashair', '14.5 14.6 14.7', 50, -1, 'head')
A.pose('slv_curl', '25.6 25.7', 70, -1, 'mid')
A.pose('slv_charge', '23.6 23.7', 60, -1, 'mid')
A.pose('slv_skid', '3.3 3.4 3.5', [50, 60, 120])
A.pose('slv_spindash', '17.4 17.7 18.0 18.2 18.4 18.6', 26, -1, 'mid')
A.pose('slv_turn', '22.4 22.5', [70, 400])

# ---------------------------------------------------------------- puin
kf = json.load(open(os.path.join(OUT, 'knuxkit.json')))['frames']; kim = Image.open(os.path.join(OUT, 'knuxkit.png')).convert('RGBA')
rock = []
for i in range(6):
    r = kf[f'kfx_rock_{i}']['frame']; im = kim.crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h'])); rock.append(im.crop(im.getbbox()))
PALETTE = np.array([[36, 28, 16], [92, 68, 36], [132, 108, 56], [172, 144, 84], [208, 180, 120], [240, 220, 168]])


def shrink(im, h):
    """Kleiner, weer met een klein palet en een donker randje, zodat hij net zo grof is als Silver zelf."""
    w = max(1, round(im.width * h / im.height)); s = np.array(im.resize((w, h), Image.BOX)).astype(int); m = s[:, :, 3] > 110
    lum = s[:, :, :3].mean(axis=2); lo, hi = lum[m].min(), lum[m].max(); t = np.clip(((lum - lo) / max(1, hi - lo) * 4.6 + 1).astype(int), 1, 5)
    o = np.zeros((h + 2, w + 2, 4), np.uint8); f = np.pad(m, 1); e = np.zeros(f.shape, bool); e[1:] |= f[:-1]; e[:-1] |= f[1:]; e[:, 1:] |= f[:, :-1]; e[:, :-1] |= f[:, 1:]
    o[e & ~f] = (*PALETTE[0], 255); rgb = np.dstack([PALETTE[t], np.full(t.shape, 255)]).astype(np.uint8); o[1:-1, 1:-1][m] = rgb[m]
    return Image.fromarray(o)


A.fx('dbr_rock', [shrink(i, 12) for i in rock], 90, -1)
A.fx('dbr_chip', [shrink(i, 7) for i in rock], 80, -1)
A.fx('dbr_big', [shrink(i, 24) for i in rock], 90, -1)
# De meteoor van zijn ultimate: een bol van rotsblokken met gloeiende kieren
rng = np.random.RandomState(7); R = 50; S = R * 2 + 8
ball = Image.new('RGBA', (S, S), (0, 0, 0, 0)); base = np.zeros((S, S, 4), np.uint8); yy, xx = np.mgrid[:S, :S]; d = np.hypot(xx - S / 2, yy - S / 2)
base[d < R - 7] = (44, 220, 200, 255); ball = Image.fromarray(base); spots = []
for size, n, gap in ((24, 60, 17), (16, 160, 12), (10, 700, 7)):
    for _ in range(n * 6):
        ang, rr = rng.uniform(0, 6.283), R * np.sqrt(rng.uniform(0, 1)) * .95; x, y = S / 2 + np.cos(ang) * rr, S / 2 + np.sin(ang) * rr
        if any(np.hypot(x - px, y - py) < (gap + pg) / 2 for px, py, pg in spots): continue
        spots.append((x, y, gap)); im = shrink(rock[rng.randint(6)], size); im = im.rotate(int(rng.randint(4)) * 90); ball.alpha_composite(im, (int(np.clip(x - im.width / 2, 0, S - im.width)), int(np.clip(y - im.height / 2, 0, S - im.height))))
b = np.array(ball).astype(float); lum = np.clip(1.28 - np.hypot(xx - S * .36, yy - S * .32) / (R * 1.75), .42, 1.18); b[:, :, :3] = np.clip(b[:, :, :3] * lum[:, :, None], 0, 255)
A.fx('dbr_meteor', [Image.fromarray(b.astype(np.uint8))], 200)
A.save(OUT, 'silver', 'Silver the Hedgehog - Sonic Battle style sprites made by Moe Mac Cornick (The Spriters Resource). Rocks: Sonic Battle (SEGA).')

# ---------------------------------------------------------------- ESP Silver (Move Upgrade): dezelfde poses, vol psychische energie
RAMP = np.array([[10, 92, 116], [40, 176, 186], [92, 226, 220], [160, 250, 240], [226, 255, 250], [255, 255, 255]], float)


def esp(im):
    """Zijn lijf straalt in de kleur van zijn puin, zijn ogen en manchetten blijven goud, en er zit een randje licht om hem heen."""
    p = np.pad(np.array(im).astype(float), ((2, 2), (2, 2), (0, 0))); m = p[:, :, 3] > 0; rgb = p[:, :, :3]; lum = rgb @ [.3, .59, .11]; t = np.clip(lum / 255 * 5 * 1.03, 0, 4.999); i = t.astype(int)
    out = RAMP[i] + (RAMP[np.minimum(i + 1, 5)] - RAMP[i]) * (t - i)[:, :, None]
    gold = (rgb[:, :, 0] > rgb[:, :, 2] + 70) & m; out[gold] = np.clip(rgb[gold] * .72 + np.array([215, 255, 150]) * .34, 0, 255)
    near = lambda q: np.pad(q, 1)[:-2, 1:-1] | np.pad(q, 1)[2:, 1:-1] | np.pad(q, 1)[1:-1, :-2] | np.pad(q, 1)[1:-1, 2:]
    r1 = near(m) & ~m; r2 = near(m | r1) & ~m & ~r1; o = np.zeros(p.shape, np.uint8); o[m] = np.dstack([out, np.full(m.shape, 255.)])[m].astype(np.uint8)
    o[r1] = (130, 255, 238, 255); o[r2] = (64, 240, 216, 150)
    return Image.fromarray(o)


E = Atlas()
for n, an in A.anims.items():
    if n.startswith('slv_'): E.anims['esp_' + n[4:]] = {**an, 'frames': [esp(f) for f in an['frames']]}
fr = lambda cells: [Image.fromarray(cell[tuple(int(v) for v in q.split('.'))]) for q in cells.split()]
for n, cells, ms, rep, anchor, dy in (('idle', '4.6 4.7 4.6 4.7', 190, -1, 'head', [5, 7, 8, 7]), ('run', '14.5 14.6 14.7', 50, -1, 'head', None), ('spin', '15.0 15.1 15.2', 45, -1, 'mid', None), ('hurt', '26.3 26.4', 90, 0, 'head', None),
                                      ('pose', '4.1 4.2 4.3', [70, 80, 400], 0, 'feet', None), ('charge', '23.6 23.7', 60, -1, 'mid', None)):
    f = [esp(i) for i in fr(cells)]; E.anims['silveresp_' + n] = dict(frames=f, ms=ms if isinstance(ms, list) else [ms] * len(f), repeat=rep, kind='feet', dy=dy or [0] * len(f), dx=[0] * len(f), anchor=anchor)
E.save(OUT, 'silveresp', 'Silver the Hedgehog - Sonic Battle style sprites made by Moe Mac Cornick (The Spriters Resource), recoloured: ESP Silver.')

# ---------------------------------------------------------------- effecten: officiele sprites die al in de game zitten, in de kleur van zijn puin
# bron-atlas, animatie, nieuwe naam (Sonic Battle, behalve de vonk: Sonic Advance 2/3)
FX = [('amyfx', 'afx_tornado', 'tornado'), ('amyfx', 'afx_tornadoout', 'tornadoout'), ('sonicfx', 'sfx_windring', 'windring'), ('sonicfx', 'sfx_swirl', 'swirl'), ('sonicfx', 'sfx_quake', 'quake'),
      ('sonicfx', 'sfx_bounce', 'bounce'), ('sonicfx', 'sfx_airburst', 'airburst'), ('sbmoves', 'sbfx_airslash', 'slash'), ('tailsfx', 'tfx_crescentbig', 'crescent'), ('tailsfx', 'tfx_ball', 'ball'), ('tailsfx', 'tfx_ballout', 'ballout'),
      ('shadowfx', 'sh_rune_blue', 'rune'), ('shadowfx', 'sh_burst', 'burst'), ('shadowfx', 'sh_orb', 'orb'), ('badnikfx', 'bfx_spark', 'spark')]
LOOPS = {'tornado', 'windring', 'ball', 'orb', 'spark'}


def teal(im):
    """Van donker naar licht in de kleuren van zijn gloed; wit blijft wit."""
    p = np.array(im).astype(float); m = p[:, :, 3] > 0; v = p[:, :, :3]; lum = np.maximum(v @ [.3, .59, .11], v.max(axis=2) * .62); lo, hi = (np.percentile(lum[m], 4), lum[m].max()) if m.any() else (0, 255)
    t = np.clip((lum - min(lo, 60)) / max(40, hi - min(lo, 60)) * 4.0 + .25, 0, 4.999); i = t.astype(int); out = RAMP[i] + (RAMP[np.minimum(i + 1, 5)] - RAMP[i]) * (t - i)[:, :, None]
    q = np.array(im); q[:, :, :3][m] = out[m].astype(np.uint8); return Image.fromarray(q)


X = MoveAtlas()
for src, an, name in FX:
    j = json.load(open(os.path.join(OUT, f'{src}.json')))['frames']; sheet = Image.open(os.path.join(OUT, f'{src}.png')).convert('RGBA'); info = json.load(open(os.path.join(OUT, f'{src}_anims.json')))
    info = next((q for q in info if q.get('key') == an), None) if isinstance(info, list) else info.get(an)
    if isinstance(info, list): info = {'frames': info} if info else None
    keys = [q['frame'] if isinstance(q, dict) else q for q in info['frames']] if info else sorted((k for k in j if k.rsplit('_', 1)[0] == an), key=lambda k: int(k.rsplit('_', 1)[1])) or [an]
    ms = [(q.get('duration') if isinstance(q, dict) else 0) or 1000 / max(1, info.get('frameRate') or 15) for q in info['frames']] if info else 60
    fr = []
    for k in keys:
        f = j[k]['frame']; fr.append(teal(sheet.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))))
    X.fx('svx_' + name, fr, ms, -1 if name in LOOPS else 0)
# de twee effect-bladen die Duncan opzocht: "Sonic Battle - Miscellaneous Effects" (QuadFactor) en "Sonic Advance 2 - All Effects" (Spitfya)
SRC = os.path.dirname(os.path.abspath(SHEET)); SBFX, SA2FX = (Image.open(os.path.join(SRC, n)).convert('RGBA') for n in ('sonic_battle_effects_quadfactor.png', 'sa2_effects_spitfya.png'))


def cells_of(sheet, x, y, w, h, n, step, bg):
    out = []
    for i in range(n):
        c = np.array(sheet.crop((x + i * step, y, x + i * step + w, y + h))); c[(np.abs(c[:, :, :3].astype(int) - np.array(bg)).sum(axis=2) < 8)] = 0; out.append(Image.fromarray(c))
    return out


SBG, SAG = (0, 72, 72), (116, 18, 142)
X.fx('svx_ring', [teal(f) for f in cells_of(SBFX, 5, 196, 64, 64, 10, 65, SBG)], [30, 30, 35, 40, 40, 45, 50, 55, 55, 55])     # Guard: een ring die uitdijt, dus een echte schokgolf
X.fx('svx_light', cells_of(SBFX, 5, 24, 32, 32, 5, 33, SBG), 38); X.fx('svx_heavy', cells_of(SBFX, 5, 59, 32, 32, 7, 33, SBG), 36); X.fx('svx_wall', cells_of(SBFX, 5, 94, 64, 64, 7, 65, SBG), 40)
ko = cells_of(SBFX, 5, 521, 64, 96, 10, 65, SBG); X.fx('svx_ko', [teal(f) for f in ko], [40, 40, 40, 60, 40, 40, 60, 60, 60, 60])  # One-shot K.O.: inslaande bliksem
# losse stukjes bliksem, die je achter elkaar zet voor een straal van A naar B
seg = []
for f, pick in ((0, 0), (0, 1), (1, 0)):
    q = np.array(ko[f]); lab, n = label(dilate(dilate(q[:, :, 3] > 0))); parts = []
    for k in range(1, n + 1):
        ys, xs = np.nonzero((lab == k) & (q[:, :, 3] > 0)); parts.append((-(ys.max() - ys.min()), k, ys, xs))
    parts.sort(key=lambda t: t[0]); _, k, ys, xs = parts[min(pick, len(parts) - 1)]; c = q[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy(); seg.append(teal(Image.fromarray(np.ascontiguousarray(c))))
print('bliksem', [i.size for i in seg]); X.fx('svx_seg', seg, 50, -1)
X.fx('svx_net', [teal(f) for f in cells_of(SA2FX, 16, 1406, 64, 56, 2, 66, SAG)], 50, -1)
ball = [f for y, n in ((784, 7), (834, 7), (884, 2)) for f in cells_of(SA2FX, 16, y, 48, 48, n, 50, SAG)]
for i, f in enumerate(ball):                                            # (het donkere binnenste doorzichtig, dan zie je wie erin zit)
    q = np.array(teal(f)); src = np.array(f); q[(src[:, :, 2] > 150) & (src[:, :, 0] < 40) & (src[:, :, 1] < 70) & (src[:, :, 3] > 0), 3] = 90; ball[i] = Image.fromarray(q)
X.fx('svx_sphere', ball, 45, -1)
# het einde van Sonic Advance: de lucht waar je doorheen valt, met wolken en val-strepen
SKY = os.path.join(SRC, 'sa1_xzone_ending.png')
sky = Image.open(SKY).convert('RGBA'); cut = lambda box: sky.crop(box)
cut((344, 200, 584, 712)).save(os.path.join(OUT, 'bg', 'sa1_ending.png'))
for i, box in enumerate(((24, 506, 64, 522), (24, 530, 80, 554), (24, 562, 104, 586), (24, 594, 152, 634))):
    c = np.array(cut(box)); c[(np.abs(c[:, :, :3].astype(int) - c[0, 0, :3].astype(int)).sum(axis=2) < 10)] = 0; X.fx(f'svx_cloud{i}', [Image.fromarray(c)], 100)
l = np.array(cut((160, 490, 168, 626))); l[(np.abs(l[:, :, :3].astype(int) - l[0, 0, :3].astype(int)).sum(axis=2) < 10)] = 0; X.fx('svx_fall', [Image.fromarray(l)], 100)
X.save(OUT, 'silverfx', 'Effects from Sonic Battle (ripped by QuadFactor) and Sonic Advance 2 (Spitfya), recoloured. Clouds and falling lines: Sonic Advance ending.')

# ---------------------------------------------------------------- plaatjes voor de schermen (optioneel: map met de pixelversies)
if len(sys.argv) > 3:
    P = sys.argv[3]
    put = lambda src, *dst: Image.open(os.path.join(P, src)).save(os.path.join(OUT, *dst))
    put('cs_art_B_getekend.png', 'menu', 'cs_art_silver.png'); put('cutin_silver.png', 'cutin', 'silver.png')
    # (daarna tools/build_goalposts.py draaien: die zet het bord in de ronde rand van de rest)
    put('goal_silver.png', 'menu', 'goal_silver.png'); put('goal_silver_mid.png', 'menu', 'goal_silver_mid.png'); put('portrait_silver.png', 'menu', 'portrait_silver.png')
    for mood in ('normal', 'angry', 'happy', 'sad', 'smug'): put('talk_silver.png', 'menu', f'talk_silver_{mood}.png')   # (nog een gezicht voor alles)
    # 'gewonnen'-bordje: hetzelfde handje als de anderen, op zijn eigen kleur
    for suf in ('', '_mid'):
        w = np.array(Image.open(os.path.join(OUT, 'menu', f'goal_sonic_win{suf}.png')).convert('RGBA')).astype(int); r, g, b = w[:, :, 0], w[:, :, 1], w[:, :, 2]
        blue = (w[:, :, 3] > 0) & (b > r + 40) & (b > g + 30); t = (b / 216.0)[blue]
        w[blue, 0], w[blue, 1], w[blue, 2] = np.clip(24 * t, 0, 255), np.clip(164 * t, 0, 255), np.clip(160 * t, 0, 255)
        Image.fromarray(w.astype(np.uint8)).save(os.path.join(OUT, 'menu', f'goal_silver_win{suf}.png'))
    # head_silver en oneup_silver onderaan de ui-atlas
    up, uj = os.path.join(OUT, 'ui', 'ui.png'), os.path.join(OUT, 'ui', 'ui.json')
    ui, j = np.array(Image.open(up).convert('RGBA')), json.load(open(uj)); get = lambda n: ui[j['frames'][n]['frame']['y']:][:j['frames'][n]['frame']['h'], j['frames'][n]['frame']['x']:][:, :j['frames'][n]['frame']['w']].copy()
    head, hs, one = np.array(Image.open(os.path.join(P, 'head_box.png')).convert('RGBA')), get('head_sonic'), get('oneup_sonic')
    _, oy, ox = min((int(np.abs(one[y:y + 16, x:x + 16, :3].astype(int) - hs[:, :, :3].astype(int)).sum()), y, x) for y in range(one.shape[0] - 15) for x in range(one.shape[1] - 15))
    one[oy:oy + 16, ox:ox + 16][hs[:, :, 3] > 0] = head[hs[:, :, 3] > 0]
    y0 = j['frames']['head_silver']['frame']['y'] if 'head_silver' in j['frames'] else ui.shape[0]; add = {'head_silver': head, 'oneup_silver': one}; need = y0 + max(v.shape[0] for v in add.values())
    if need > ui.shape[0]: ui = np.concatenate([ui, np.zeros((need - ui.shape[0], ui.shape[1], 4), np.uint8)])
    x = 0
    for k, v in add.items():
        ui[y0:y0 + v.shape[0], x:x + v.shape[1]] = v; sz = {'w': v.shape[1], 'h': v.shape[0]}
        j['frames'][k] = {'frame': {'x': x, 'y': y0, **sz}, 'rotated': False, 'trimmed': False, 'spriteSourceSize': {'x': 0, 'y': 0, **sz}, 'sourceSize': sz}; x += v.shape[1] + 2
    if 'size' in j.get('meta', {}): j['meta']['size'] = {'w': ui.shape[1], 'h': ui.shape[0]}
    Image.fromarray(ui).save(up); json.dump(j, open(uj, 'w'), indent=1); print('ui', ui.shape)
    # zijn echte hoofdje, met de hand getekend in de stijl van Sonic Battle: komt over het tijdelijke heen, en op het keuzescherm
    import build_silver_icon; build_silver_icon.zet(OUT)

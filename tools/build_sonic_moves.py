"""Sonics nieuwe moves (Move Upgrades) en zijn Super Sonic-vorm: atlas 'sonicfx'.

Gebruik: python tools/build_sonic_moves.py "<map 'Sonic rogue sprites'>" "<map met de Super Sonic-sheet van SA3>" src/assets
Nodig: numpy en Pillow (geen scipy, zie _label.py).

Bronnen (allemaal officiele sprites):
- character sprites/Sonic/10039.png        Sonic Battle, ripped by QuadFactor: Windmill, Sonic Rocket, Sonic Flare, Sonic Drive,
                                           Sonic Meteor (bal), de schimmen en de blauwe shot-effecten
- character sprites/Sonic/154243.png       Sonic Advance 2, ripped by Ice: de blauwe windring (Windmill) en de draaikolk
- character sprites/Super Sonic/154242.png Sonic Advance 2 Super Sonic, ripped by Ice: staand (vuist, vinger, duim)
- cutscene/7103.png                        Sonic Advance 2 Story Scenes, ripped by SkyLights: de tekening van Super Sonic
- Sonic Advance Sonic, ripped by AsuharaMoon: de losse gouden vlam (zijn aura, hier rechtop gedraaid)
- Sonic Advance 3 Super Sonic, ripped by Bonzai: zweven, vliegen, opladen, dash, geraakt

Alle characters worden gespiegeld zodat ze naar LINKS kijken (zoals de rest van de game) en staan met hun voeten onderaan de cel
(origin 0.5, 1). Effecten staan in het midden, of met `bottom` op de grond.
"""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from _label import boxes, dilate, label

SRC, SA3, OUT = sys.argv[1:4]
CS = os.path.join(SRC, 'character sprites')


def load(path, bgs):
    a = np.array(Image.open(path).convert('RGBA'))
    for c in bgs:
        a[np.all(a[:, :, :3] == c, axis=2)] = 0
    return a


battle = load(os.path.join(CS, 'Sonic', '10039.png'), [(0, 112, 112), (0, 72, 72)])
sa2 = load(os.path.join(CS, 'Sonic', '154243.png'), [(0, 184, 48), (240, 207, 19), (80, 96, 64)])
sup2 = load(os.path.join(CS, 'Super Sonic', '154242.png'), [(0, 184, 48), (255, 127, 39), (0, 184, 0), (48, 128, 248), (19, 102, 44)])
sa1 = load(os.path.join(SA3, 'Game Boy Advance - Sonic Advance - Playable Characters - Sonic the Hedgehog.png'), [(122, 182, 135), (72, 123, 80)])
sup3 = load(os.path.join(SA3, 'Game Boy Advance - Sonic Advance 3 - Playable Characters - Super Sonic.png'), [(0, 66, 254)])


def cut(a, x, y, w, h, mirror=True, one=False):
    """Vak uit een sheet, strak bijgesneden. `one` = alleen het grootste stuk (als er een buurman in het vak steekt)."""
    spr = a[y:y + h, x:x + w].copy()
    if one:
        lab, n = label(dilate(spr[:, :, 3] > 0))
        big = max(range(1, n + 1), key=lambda k: int(((lab == k) & (spr[:, :, 3] > 0)).sum()))
        spr[lab != big] = 0
    ys, xs = np.nonzero(spr[:, :, 3])
    spr = spr[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return Image.fromarray(np.ascontiguousarray(spr[:, ::-1] if mirror else spr))


def no_blue(a):
    """Restjes blauwe achtergrond tussen armen en benen (Super Sonic zelf heeft geen blauw)."""
    r, g, b = (a[:, :, k].astype(int) for k in range(3))
    a[(b > 150) & (r < 90) & (g < 140)] = 0
    return a


def head_x(img, frac=0.4):
    """Midden van het hoofd: dat blijft stil staan terwijl armen en zwaaien eromheen bewegen."""
    a = np.array(img)[:, :, 3] > 0
    ys, xs = np.nonzero(a)
    sel = ys < ys.min() + (ys.max() - ys.min()) * frac
    return (xs[sel].min() + xs[sel].max() + 1) / 2


sup2[:, :262] = no_blue(sup2[:, :262]); sup2[160:] = no_blue(sup2[160:]); sup3[60:] = no_blue(sup3[60:]); sup3[:60, 150:] = no_blue(sup3[:60, 150:])

# naam -> {frames, ms per frame of fps, repeat, anker: 'feet' (character), 'mid' of 'bottom' (effect), dy per frame (zweven)}
ANIMS = {}


def char(name, rects, ms, repeat=0, sheet=battle, dy=None, one=True, anchor='head'):
    frames = [cut(sheet, *r, one=one) for r in rects]
    ANIMS[name] = dict(frames=frames, ms=ms if isinstance(ms, list) else [ms] * len(frames), repeat=repeat, kind='feet', dy=dy or [0] * len(frames), anchor=anchor)


def fx(name, sheet, y0, y1, xs, fps, repeat=0, bottom=False, w=None):
    """Effect-rij: xs = de grenzen tussen de frames (of met `w`: het begin van elk vak van die breedte)."""
    rects = [(x, y0, w, y1 - y0) for x in xs] if w else [(a, y0, b - a, y1 - y0) for a, b in zip(xs, xs[1:])]
    if w:   # vakken van vaste grootte: de plek in het vak telt (ringen die draaien)
        frames = [Image.fromarray(np.ascontiguousarray(sheet[y:y + h, x:x + ww][:, ::-1])) for x, y, ww, h in rects]
    else:
        frames = [cut(sheet, *r) for r in rects]
    ANIMS[name] = dict(frames=frames, ms=[1000 / fps] * len(frames), repeat=repeat, kind='bottom' if bottom else 'mid', dy=[0] * len(frames), anchor='mid')


# ------------------------------------------------------------------ Sonic (Sonic Battle)
WINDMILL = [(10, 836, 28, 33), (43, 837, 33, 29), (82, 837, 36, 29), (124, 837, 40, 29), (171, 837, 48, 29), (225, 836, 37, 33),
            (266, 836, 41, 33), (313, 837, 31, 30), (351, 837, 23, 32), (380, 837, 23, 33)]
char('sonic_dashto', [(65, 937, 28, 34), (99, 937, 30, 33), (134, 936, 30, 34)], 50, -1)
char('sonic_windmill', WINDMILL, [40, 40, 40, 40, 50, 50, 50, 50, 70, 70])
char('sonic_windspin', WINDMILL[2:7], 34, -1)
char('sonic_rocket', [(11, 881, 22, 31), (38, 881, 23, 30), (66, 880, 38, 41), (109, 880, 40, 40), (153, 880, 34, 38), (193, 879, 31, 36), (229, 879, 32, 35)],
     [40, 40, 60, 90, 70, 70, 90])
char('sonic_updraft', [(9, 797, 28, 29), (43, 792, 36, 35), (85, 785, 39, 39), (131, 784, 44, 38), (182, 784, 48, 37), (237, 786, 40, 35),
                       (283, 791, 34, 31), (323, 789, 29, 37), (360, 793, 23, 33)], [50, 40, 50, 50, 50, 50, 60, 60, 80], one=False)
char('sonic_eagle', [(9, 996, 32, 23), (47, 995, 30, 23), (83, 985, 23, 34), (112, 986, 40, 33), (157, 983, 37, 38), (199, 989, 36, 33),
                     (240, 990, 34, 32), (279, 990, 30, 29), (314, 989, 30, 35)], [40, 40, 40, 45, 70, 60, 60, 60, 90])
char('sonic_flare', [(11, 736, 25, 34), (42, 740, 27, 31), (76, 732, 29, 40), (111, 737, 31, 35), (147, 740, 39, 32), (191, 740, 34, 31),
                     (230, 734, 31, 37), (266, 738, 32, 33), (303, 739, 39, 32), (347, 731, 37, 40), (389, 728, 21, 43), (416, 729, 21, 42),
                     (441, 732, 39, 39), (485, 738, 34, 31), (524, 737, 30, 37), (560, 741, 25, 33)], 45)
char('sonic_throw', [(11, 1138, 27, 33), (43, 1137, 36, 34), (84, 1138, 36, 33), (124, 1139, 34, 32), (164, 1138, 26, 33), (195, 1134, 31, 37),
                     (232, 1135, 31, 36), (267, 1137, 24, 34)], [60, 50, 50, 50, 40, 70, 160, 90])
char('sonic_jumpup', [(9, 272, 22, 40), (36, 272, 22, 40), (63, 274, 24, 36), (92, 277, 23, 34), (120, 280, 22, 31)], 45)
char('sonic_fall', [(77, 321, 35, 39), (117, 320, 35, 40)], 80, -1)
char('sonic_land', [(11, 370, 27, 30), (43, 370, 26, 30), (74, 370, 22, 30)], [60, 70, 90])
char('sonic_ready', [(11, 509, 26, 32), (42, 509, 24, 32), (71, 509, 23, 32)], [50, 60, 90])
# ballen: naar voren en recht naar beneden
char('sonic_ball', [(42, 1209, 26, 26), (72, 1210, 24, 24), (100, 1210, 24, 24), (128, 1210, 24, 24)], 35, -1, anchor='mid')
char('sonic_balldown', [(44, 1273, 20, 24), (73, 1272, 20, 25), (101, 1274, 20, 22), (130, 1275, 20, 20)], 35, -1, anchor='mid')
# ------------------------------------------------------------------ effecten
fx('sfx_ballghost', battle, 1308, 1338, [38, 69, 98, 127, 156], 24, -1)
fx('sfx_quake', battle, 2320, 2392, [66, 102, 147, 195, 248, 313, 375, 439, 505, 568, 629, 696, 766, 836, 910], 26, bottom=True)
fx('sfx_bounce', battle, 2580, 2645, [60, 129, 201, 275, 349, 423, 493, 557, 622, 702, 775], 24, bottom=True)
fx('sfx_airburst', battle, 2430, 2490, [60, 122, 185, 248, 311, 370, 431, 498, 572, 645, 725], 24)
fx('sfx_gust', battle, 2056, 2130, [55, 92, 146, 205, 270, 340, 411, 482, 555, 625, 697, 768, 838, 910, 990], 26, bottom=True)
# blauwe windring (Advance 2, Windmill): 8 vakken van 64x31; en de draaikolk: 7 vakken van 32x32
fx('sfx_windring', sa2, 323, 354, [558 + 65 * i for i in range(8)], 26, -1, w=64)
fx('sfx_swirl', sa2, 248, 280, [558, 591, 624, 657, 690, 723, 756], 26, w=32)

# ------------------------------------------------------------------ Super Sonic
S3 = dict(sheet=sup3)
# zweven in heldhaftige pose (Advance 2): op en neer (dy = pixels boven de grond), en af en toe een vuist en een wijsvinger
STAND, FIST, POINT, WAG1, WAG2 = (3, 54, 25, 40), (135, 53, 28, 41), (168, 54, 31, 40), (209, 54, 28, 40), (242, 53, 31, 41)
BOB = [4, 5, 7, 9, 10, 11, 11, 10, 9, 7, 5, 4]
S2 = dict(sheet=sup2)
char('sonicss_idle', [STAND] * 36 + [FIST, POINT, POINT, WAG1, WAG2, WAG1, WAG2, WAG1, WAG2, POINT, FIST, STAND], 90, -1, dy=BOB * 4, **S2)
char('sonicss_transform', [(7, 8, 29, 40), (44, 10, 29, 40), (82, 7, 29, 43), (44, 10, 29, 40), (82, 7, 29, 43), (155, 9, 25, 41), (226, 9, 25, 40), (191, 10, 25, 40), (258, 8, 25, 41)],
     [90, 70, 70, 60, 60, 80, 80, 80, 80], dy=[5] * 9, **S3)
# staand: vuist, vinger omhoog, duim (Advance 2)
char('sonicss_pose', [(3, 54, 25, 40), (135, 53, 28, 41), (168, 54, 31, 40), (209, 54, 28, 40), (242, 53, 31, 41), (209, 54, 28, 40), (242, 53, 31, 41), (283, 54, 32, 40), (324, 53, 32, 41)],
     [80, 60, 90, 90, 90, 90, 90, 90, 420], sheet=sup2)
# zwevend met een gebalde vuist, wijzend, en met zijn duim omhoog (Advance 2)
char('sonicss_fist', [FIST] * 12, 80, -1, dy=BOB, **S2)
char('sonicss_point', [FIST] + [POINT] * 11, 80, -1, dy=[8] * 12, **S2)
char('sonicss_thumb', [(283, 54, 32, 40)] + [(324, 53, 32, 41)] * 11, 70, -1, dy=BOB, **S2)
char('sonicss_run', [(306, 79, 41, 24), (359, 78, 41, 24), (410, 80, 41, 23), (8, 141, 41, 23)], 60, -1, dy=[7] * 4, **S3)
char('sonicss_charge', [(120, 64, 36, 60), (167, 62, 36, 61), (211, 61, 36, 62), (256, 62, 34, 63)], 55, -1, anchor='mid', **S3)
# dezelfde vlieghoudingen zonder aura: de scherpe nabeelden (midden op dezelfde hoogte als de versie met aura)
for name, rect, mid, sh in [('up', (407, 171, 26, 43), 32, S2), ('down', (413, 241, 26, 43), 32, S2), ('side', (461, 310, 42, 25), 18, S2), ('upside', (472, 405, 36, 38), 32, S2), ('downside', (21, 485, 38, 36), 32, S3)]:
    char(f'sonicss_g_{name}', [rect], 100, dy=[round(mid - rect[3] / 2)], anchor='mid', **sh)
# vliegen in zijn aura, in alle richtingen (gespiegeld ook naar de andere kant)
char('sonicss_up', [(1 + 65 * i, 163, 64, 64) for i in range(4)], 45, -1, anchor='mid', **S2)
char('sonicss_down', [(1 + 65 * i, 228, 64, 64) for i in range(4)], 45, -1, anchor='mid', **S2)
char('sonicss_upside', [(1 + 65 * i, 391, 64, 64) for i in range(4)], 45, -1, anchor='mid', **S2)
char('sonicss_downside', [(7, 417, 51, 51), (69, 415, 52, 53), (133, 414, 53, 52), (201, 414, 54, 54)], 45, -1, anchor='mid', **S3)
char('sonicss_spin', [(8, 177, 60, 36), (75, 177, 61, 36), (143, 176, 62, 36), (214, 178, 63, 34)], 45, -1, anchor='mid', **S3)
def soft(img):
    """Aura: een doorzichtige gouden gloed met felle vlammen erboven; onderin loopt hij weg, zodat het geen bel om hem heen wordt."""
    a = np.array(img)
    r, g, b = (a[:, :, k].astype(int) for k in range(3))
    on, h = a[:, :, 3] > 0, a.shape[0]
    core, pale = on & (b > 200), on & (b > 90) & (b <= 200)
    a[core | pale, :3] = (255, 222, 70)
    al = np.where(core, 70, np.where(pale, 105, np.where(g > 200, 215, 255))) * on
    fade = np.clip((h - np.arange(h) - 1) / (h * 0.45), 0, 1)[:, None]
    a[:, :, 3] = (al * fade).astype(np.uint8)
    return Image.fromarray(a)


# zijn aura los: de vlam uit Advance 1, rechtop gedraaid (de punten omhoog), lus en uitdoven
def flame(name, rects, ms, repeat):
    ANIMS[name] = dict(frames=[soft(cut(sa1, *r, mirror=False).transpose(Image.ROTATE_270)) for r in rects], ms=[ms] * len(rects), repeat=repeat, kind='bottom', dy=[0] * len(rects), anchor='mid')


flame('sfx_superaura', [(976 + 72 * i, 1664, 64, 40) for i in range(4)], 65, -1)
flame('sfx_superauraout', [(976 + 72 * i, 1712, 64, 40) for i in range(3)], 70, 0)
# gouden golf over de grond (Advance 2)
ANIMS['sfx_goldwave'] = dict(frames=[cut(sup2, 462, 57, 62, 23), cut(sup2, 462, 82, 62, 15)], ms=[60, 60], repeat=-1, kind='bottom', dy=[0, 0], anchor='mid')
char('sonicss_hurt', [(188, 621, 36, 34), (232, 621, 35, 35), (277, 620, 35, 35)], 80, -1, dy=[4, 4, 4], **S3)
char('sonicss_clash', [(11, 610, 39, 45), (56, 610, 39, 45), (102, 610, 36, 45), (143, 610, 36, 45)], 50, -1, dy=[3] * 4, **S3)

# de grote tekening van de transformatie (Advance 2, ripped by SkyLights)
Image.open(os.path.join(SRC, 'cutscene', '7103.png')).convert('RGB').crop((483, 1, 587, 137)).save(os.path.join(OUT, 'cutin', 'supersonic.png'), optimize=True)

# ------------------------------------------------------------------ cellen: alle character-frames even groot (voeten onderaan)
PAD = 2
cells = []
feet = []
for name, an in ANIMS.items():
    if an['kind'] == 'feet':
        for i, (img, dy) in enumerate(zip(an['frames'], an['dy'])):
            feet.append((name, i, img, img.width / 2 if an['anchor'] == 'mid' else head_x(img), dy))
half = max(max(ax, img.width - ax) for _, _, img, ax, _ in feet)
cw, ch = int(np.ceil(half)) * 2 + PAD * 2, max(img.height + dy for _, _, img, _, dy in feet) + PAD * 2
for name, i, img, ax, dy in feet:
    cells.append((f'{name}_{i}', img, cw, ch, int(round(cw / 2 - ax)), ch - PAD - img.height - dy))
for name, an in ANIMS.items():
    if an['kind'] == 'feet':
        continue
    w, h = max(f.width for f in an['frames']) + PAD * 2, max(f.height for f in an['frames']) + PAD * 2
    for i, img in enumerate(an['frames']):
        cells.append((f'{name}_{i}', img, w, h, (w - img.width) // 2, h - PAD - img.height if an['kind'] == 'bottom' else (h - img.height) // 2))

# gelijke frames maar een keer in de atlas
WIDTH = 1024
x = y = shelf = 0
placed, seen = {}, {}
for name, img, w, h, ox, oy in sorted(cells, key=lambda c: -c[3]):
    key = (img.tobytes(), w, h, ox, oy)
    if key in seen:
        placed[name] = placed[seen[key]]
        continue
    seen[key] = name
    if x + w > WIDTH:
        x, y, shelf = 0, y + shelf, 0
    placed[name] = (img, x, y, w, h, ox, oy)
    x += w
    shelf = max(shelf, h)
atlas = Image.new('RGBA', (WIDTH, y + shelf), (0, 0, 0, 0))
frames = {}
for name, (img, px, py, w, h, ox, oy) in placed.items():
    atlas.paste(img, (px + ox, py + oy))
    frames[name] = {'frame': {'x': px, 'y': py, 'w': w, 'h': h}, 'rotated': False, 'trimmed': False,
                    'spriteSourceSize': {'x': 0, 'y': 0, 'w': w, 'h': h}, 'sourceSize': {'w': w, 'h': h}}
atlas.save(os.path.join(OUT, 'sonicfx.png'), optimize=True)
json.dump({'frames': frames, 'meta': {'image': 'sonicfx.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1',
           'credits': 'Sonic from Sonic Battle, ripped by QuadFactor; Sonic and Super Sonic from Sonic Advance 2, ripped by Ice; '
                      'Super Sonic from Sonic Advance 3, ripped by Bonzai'}}, open(os.path.join(OUT, 'sonicfx.json'), 'w'))
json.dump({k: {'key': k, 'frames': [{'frame': f'{k}_{i}', 'duration': round(ms)} for i, ms in enumerate(an['ms'])], 'frameRate': 1000, 'repeat': an['repeat']}
           for k, an in ANIMS.items()}, open(os.path.join(OUT, 'sonicfx_anims.json'), 'w'), indent=1)
print('sonicfx', atlas.size, len(seen), 'frames', len(ANIMS), 'animaties, cel', cw, ch)

"""Silver's hoofdje in de stijl van de Sonic Battle-iconen: head_silver en oneup_silver in de ui-atlas, en plek 7 van tab_icons.png (keuzescherm).

Gebruik: python tools/build_silver_icon.py src/assets
Met de hand in pixels getekend, geen AI: elk teken in KAART is een pixel. Getekend naar Silver's hoofd door JustASonicFan (DeviantArt) en zijn sprite van Moe Mac Cornick,
met de afwerking van de echte iconen (Sonic Battle, geript door Cyb): haar in drie tinten, een oog van wit, goud en een zwarte pupil, een donkere rand en 1 px slagschaduw.
build_life_icons.py en build_silver.py halen hem hier vandaan, dus een ander hoofdje tekenen doe je alleen hier.
"""
import json, os, sys
import numpy as np
from PIL import Image

# '.' = leeg, a/b/c = haar (licht, midden, donker), f/g/s = huid (licht, oranje, bruin), W/w = oogwit, o/y = goud, '#' = zwart (ooglijn, pupil, neus)
KLEUR = {'a': (208, 224, 232), 'b': (144, 160, 192), 'c': (88, 96, 128), 'f': (248, 248, 152), 'g': (248, 168, 80), 's': (152, 80, 16),
         'W': (248, 248, 248), 'w': (176, 176, 176), 'o': (184, 112, 0), 'y': (248, 216, 0), '#': (32, 32, 32)}
KAART = '''
................
.......aa.......
..aa...baa......
..baaa.baaa.b...
....baabaaabbb..
.aaa.bfcaaaabb..
..aaagfaaaaabb..
...cbbb#Wwcaab..
...aabb#WWocab..
..aaabc#WWyWb...
.aaaabbgWW#W....
.aaabbgffffg##..
.aabccgffssffs..
.ab..ccgfffs....
.b..............
................
'''


def buren(m):
    p = np.pad(m, 1); return p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]


def icoon(schaduw=True, kaart=KAART):
    """het icoon als 16x16 RGBA; de rand en de slagschaduw (1 px rechts en onder) komen er vanzelf omheen"""
    rijen = kaart.strip('\n').split('\n'); assert len(rijen) == 16 and all(len(r) == 16 for r in rijen), 'de kaart moet 16x16 zijn'
    a = np.zeros((16, 16, 4), np.uint8)
    for y, r in enumerate(rijen):
        for x, c in enumerate(r):
            if c != '.': a[y, x] = (*KLEUR[c], 255)
    vol = a[:, :, 3] > 0; rand = buren(vol) & ~vol; a[rand] = (*KLEUR['#'], 255)
    if schaduw: m = vol | rand; s = np.zeros_like(m); s[1:, 1:] = m[:-1, :-1]; a[s & ~m] = (*KLEUR['#'], 255)
    return a


def leg(doel, img, x, y):
    h, w = img.shape[:2]; x0, y0 = max(0, x), max(0, y); x1, y1 = min(doel.shape[1], x + w), min(doel.shape[0], y + h)
    deel = img[y0 - y:y1 - y, x0 - x:x1 - x]; m = deel[:, :, 3] > 0; doel[y0:y1, x0:x1][m] = deel[m]


def zet(out, kaart=KAART):
    up, tp = os.path.join(out, 'ui', 'ui.png'), os.path.join(out, 'ui', 'tab_icons.png'); F = json.load(open(os.path.join(out, 'ui', 'ui.json')))['frames']
    ui, tabs = np.array(Image.open(up).convert('RGBA')), np.array(Image.open(tp).convert('RGBA'))
    def vak(n): f = F[n]['frame']; return ui[f['y']:f['y'] + f['h'], f['x']:f['x'] + f['w']]
    vak('head_silver')[:] = icoon(kaart=kaart)
    plat = icoon(False, kaart); ys, xs = np.nonzero(plat[:, :, 3]); plat = plat[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = plat.shape[:2]
    # de monitor: het schermpje is 12x12, wit met rechts grijs (net als bij Shadow in build_icons.py)
    scherm = np.zeros((12, 12, 4), np.uint8); scherm[:] = (255, 255, 255, 255); scherm[:, 7:] = (150, 150, 158, 255); leg(scherm, plat, (12 - w) // 2, 12 - h + 2); vak('oneup_silver')[9:21, 7:19] = scherm
    # het keuzescherm: plat, met een wit randje zoals de rest
    cel = np.zeros((18, 18, 4), np.uint8); leg(cel, plat, (18 - w) // 2, (18 - h) // 2); m = cel[:, :, 3] > 0; cel[buren(m) & ~m] = (248, 248, 248, 255); tabs[0:16, 96:112] = cel[1:17, 1:17]
    Image.fromarray(ui).save(up); Image.fromarray(tabs).save(tp)


if __name__ == '__main__': zet(sys.argv[1]); print('head_silver, oneup_silver en tab_icons (plek 7) gezet')

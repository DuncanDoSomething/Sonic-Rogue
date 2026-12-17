"""Kleine icoontjes: Shadow's eigen hoofdje (in plaats van een omgekleurde Sonic) en het type-icoon van Silver (CHAOS).

Gebruik: python tools/build_icons.py <sonic_battle_life_icons.png> src/assets
Bronnen:
- Sonic Battle Life Icon sprites, ripped by Cyb ("GIVE CREDIT"): Shadow staat op rij 1, kolom 4
- de Chaos Emeralds uit Sonic Advance 3 (Spitfya, Roj): al in src/assets/bg/emeralds (tools/build_emeralds.py)
Draai dit na build_shadow.py: dat zet nog het oude hoofdje neer.
"""
import json, os, sys
import numpy as np
from PIL import Image

SHEET, OUT = sys.argv[1:3]
a = np.array(Image.open(SHEET).convert('RGBA')); a[(a[:, :, :3] > 250).all(axis=2)] = 0
face = a[0:22, 64:84].copy(); ys, xs = np.nonzero(face[:, :, 3]); face = face[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
near = lambda q: np.pad(q, 1)[:-2, 1:-1] | np.pad(q, 1)[2:, 1:-1] | np.pad(q, 1)[1:-1, :-2] | np.pad(q, 1)[1:-1, 2:]
# de slagschaduw rechts en onder eraf: zwarte pixels die niet aan een kleur vast zitten (ook niet schuin)
solid = face[:, :, 3] > 0; dark = solid & (face[:, :, :3].max(axis=2) < 48); col = solid & ~dark
full = near(col) | col; full |= near(full) & dark & np.roll(near(col), (0, 0), (0, 1)); face[solid & ~full] = 0
ys, xs = np.nonzero(face[:, :, 3]); face = face[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; print('gezicht', face.shape)


def put(dst, img, x, y):
    h, w = img.shape[:2]; x0, y0 = max(0, x), max(0, y); x1, y1 = min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    part = img[y0 - y:y1 - y, x0 - x:x1 - x]; m = part[:, :, 3] > 0; dst[y0:y1, x0:x1][m] = part[m]


# ---------------------------------------------------------------- 1. head_shadow (in het hokje) en oneup_shadow (in de monitor)
up, uj = os.path.join(OUT, 'ui', 'ui.png'), os.path.join(OUT, 'ui', 'ui.json')
ui, j = np.array(Image.open(up).convert('RGBA')), json.load(open(uj))
get = lambda n: ui[j['frames'][n]['frame']['y']:][:j['frames'][n]['frame']['h'], j['frames'][n]['frame']['x']:][:, :j['frames'][n]['frame']['w']]
hs = get('head_sonic').copy(); box = hs.copy()
inner = np.zeros(hs.shape[:2], bool); inner[2:-2, 2:-2] = True          # wit randje, zwart randje, en dan het plaatje
grey = np.array([150, 150, 158, 255]); box[inner] = (255, 255, 255, 255); box[2:-2, 9:-2] = grey
pic = box[2:-2, 2:-2].copy(); put(pic, face, (pic.shape[1] - face.shape[1]) // 2, pic.shape[0] - face.shape[0] + 1); box[2:-2, 2:-2] = pic
one = get('oneup_sonic').copy()
_, oy, ox = min((int(np.abs(one[y:y + 16, x:x + 16, :3].astype(int) - hs[:, :, :3].astype(int)).sum()), y, x) for y in range(one.shape[0] - 15) for x in range(one.shape[1] - 15))
one[oy:oy + 16, ox:ox + 16][hs[:, :, 3] > 0] = box[hs[:, :, 3] > 0]
get('head_shadow')[:] = box; get('oneup_shadow')[:] = one
Image.fromarray(ui).save(up)
# ---------------------------------------------------------------- 2. het platte hoofdje in tab_icons.png (plek 6), met een wit randje zoals de rest
tp = os.path.join(OUT, 'ui', 'tab_icons.png'); tabs = np.array(Image.open(tp).convert('RGBA')); cell = np.zeros((18, 18, 4), np.uint8)
put(cell, face, (18 - face.shape[1]) // 2, (18 - face.shape[0]) // 2); m = cell[:, :, 3] > 0; cell[near(m) & ~m] = (248, 248, 248, 255)
tabs[0:16, 80:96] = cell[1:17, 1:17]; Image.fromarray(tabs).save(tp)
# ---------------------------------------------------------------- 3. type_chaos: een Chaos Emerald, even groot als de andere type-icoontjes
ej = json.load(open(os.path.join(OUT, 'bg', 'emeralds.json')))['frames']; em = Image.open(os.path.join(OUT, 'bg', 'emeralds.png')).convert('RGBA')
f = ej['emerald_green_0']['frame']; e = np.array(em.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))); e[(e[:, :, :3] > 250).all(axis=2) & (np.arange(e.shape[1])[None] < 99)] = np.where(near(e[:, :, 3] == 0)[..., None], 0, e)[(e[:, :, :3] > 250).all(axis=2)]
g = Image.fromarray(e); g = g.crop(g.getbbox()); print('emerald', g.size)
small = np.array(g.resize((12, 9), Image.LANCZOS)); small[small[:, :, 3] < 120] = 0; small[small[:, :, 3] > 0, 3] = 255
# terug naar de kleuren van de emerald zelf
pal = np.array(sorted(set(map(tuple, np.array(g)[np.array(g)[:, :, 3] > 0][:, :3])))); q = small[:, :, :3].astype(int)
small[:, :, :3] = pal[((q[:, :, None] - pal[None, None]) ** 2).sum(axis=3).argmin(axis=2)]
ic = np.zeros((14, 14, 4), np.uint8); ic[:] = (16, 16, 24, 255)
for c in ((0, 0), (13, 0), (0, 13), (13, 13)): ic[c] = 0
yy, xx = np.mgrid[:12, :12]; ic[1:13, 1:13] = np.where((((xx + yy) // 3) % 2 == 0)[..., None], (38, 24, 92, 255), (64, 40, 140, 255))
put(ic, small, 1, 3); Image.fromarray(ic).save(os.path.join(OUT, 'menu', 'type_chaos.png')); print('klaar')

"""De hoofdjes (head_*) in de ui-atlas: de life icons uit Sonic Battle, en Silver met zijn eigen hoofdje in dezelfde afwerking.

Gebruik: python tools/build_life_icons.py <sonic_battle_life_icons.png> src/assets
Bron: Sonic Battle Life Icon sprites, ripped by Cyb ("GIVE CREDIT"). Het character select screen houdt zijn eigen hoofdjes (tab_icons.png).
Draai dit als laatste: andere scripts (build_ui, build_shadow, build_icons, build_silver) zetten hun eigen hoofdje neer.
"""
import json, os, sys
import numpy as np
from PIL import Image

SHEET, OUT = sys.argv[1:3]
a = np.array(Image.open(SHEET).convert('RGBA')); a[(a[:, :, :3] > 250).all(axis=2)] = 0
# wit binnen een gezicht (ogen, snuit) is geen achtergrond: alleen wat van buiten af te bereiken is blijft leeg
raw = np.array(Image.open(SHEET).convert('RGBA')); white = (raw[:, :, :3] > 250).all(axis=2)
out = np.zeros_like(white); out[0, :] = white[0, :]; out[-1, :] = white[-1, :]; out[:, 0] |= white[:, 0]; out[:, -1] |= white[:, -1]
while True:
    n = out.copy(); n[1:] |= out[:-1]; n[:-1] |= out[1:]; n[:, 1:] |= out[:, :-1]; n[:, :-1] |= out[:, 1:]; n &= white
    if (n == out).all(): break
    out = n
a = raw.copy(); a[out] = 0; a[~out, 3] = 255
# de icoontjes staan in een raster van 4 breed (het grijze onderin is een kopie van Gamma)
GRID = [['sonic', 'tails', 'knuckles', 'shadow'], ['rouge', 'amy', 'cream', 'gamma'], ['chaos0', 'emerl', 'eggman', None]]
XS, YS = [2, 23, 44, 64, 87], [2, 22, 43, 63]
icons = {}
for r, row in enumerate(GRID):
    for c, name in enumerate(row):
        if not name: continue
        cell = a[YS[r]:YS[r + 1], XS[c]:XS[c + 1]]; ys, xs = np.nonzero(cell[:, :, 3]); icons[name] = cell[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
# Silver: zijn platte hoofdje uit tab_icons, zonder het witte randje en met dezelfde slagschaduw (1 px naar rechts en omlaag)
t = np.array(Image.open(os.path.join(OUT, 'ui', 'tab_icons.png')).convert('RGBA'))[:, 96:112].copy()
solid = t[:, :, 3] > 0; edge = np.pad(~solid, 1, constant_values=True)
by = edge[:-2, 1:-1] | edge[2:, 1:-1] | edge[1:-1, :-2] | edge[1:-1, 2:]
t[by & (t[:, :, :3] > 225).all(axis=2)] = 0
ys, xs = np.nonzero(t[:, :, 3]); t = t[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
s = np.zeros((t.shape[0] + 1, t.shape[1] + 1, 4), np.uint8); m = t[:, :, 3] > 0
s[1:, 1:][m] = (33, 33, 33, 255); s[:-1, :-1][m] = t[m]; icons['silver'] = s
up, uj = os.path.join(OUT, 'ui', 'ui.png'), os.path.join(OUT, 'ui', 'ui.json')
ui, j = np.array(Image.open(up).convert('RGBA')), json.load(open(uj)); F = j['frames']
new = [k for k in icons if f'head_{k}' not in F]
if new:
    y0 = ui.shape[0]; ui = np.vstack([ui, np.zeros((18, ui.shape[1], 4), np.uint8)])
    for i, k in enumerate(new):
        f = json.loads(json.dumps(F['head_sonic'])); f['frame'] = {'x': i * 18, 'y': y0, 'w': 16, 'h': 16}; F[f'head_{k}'] = f
    if 'meta' in j and 'size' in j['meta']: j['meta']['size'] = {'w': int(ui.shape[1]), 'h': int(ui.shape[0])}
for k, im in icons.items():
    h, w = im.shape[:2]; print(k, w, h)
    f = F[f'head_{k}']['frame']; cell = np.zeros((16, 16, 4), np.uint8); im = im[-16:, :16]; h, w = im.shape[:2]; x = (16 - w) // 2; cell[16 - h:, x:x + w] = im
    ui[f['y']:f['y'] + 16, f['x']:f['x'] + 16] = cell
Image.fromarray(ui).save(up); json.dump(j, open(uj, 'w'), indent=1)

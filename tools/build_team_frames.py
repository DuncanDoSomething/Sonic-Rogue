"""Extra frames voor de team-move cutscenes, uit de Sonic Advance 3 sheets (Ren "Foxx" Ramos).

Gebruik: python tools/build_team_frames.py sonic .dashtmp/refs/sa3_sonic_sheet.png src/assets
         python tools/build_team_frames.py tails .dashtmp/refs/sa3_tails_sheet.png src/assets
(Sonic: sheet van Ren "Foxx" Ramos; Tails: sheet van Dave "Hypero" Edwards, als GIF met teal achtergrond, die is
voor de tool doorzichtig gemaakt.)
Schrijft team<char>.png / .json / _anims.json (atlas-key 'team<char>', animaties 'team<char>_<naam>').

Zelfde opzet als tools/build_atlas.py (frames als "rij.kolom" op de sheet, elke cel onderaan gecentreerd zodat
de voeten op één lijn staan, frames kijken naar LINKS), maar zonder scipy: de sprites zoeken we hier zelf.
"""
import json
import os
import sys
from collections import deque

import numpy as np
from PIL import Image

char, sheet_path, out_dir = sys.argv[1], sys.argv[2], sys.argv[3]
im = Image.open(sheet_path).convert('RGBA')
a = np.array(im)
alpha = a[:, :, 3] > 0
H, W = alpha.shape

# per sheet: hoeveel dilatie (op de Tails-sheet staan de sprites zo dicht op elkaar dat 2px ze laat samenplakken)
# en of we alleen de pixels van het gevonden stuk houden of het hele vak (de windhoos bestaat uit losse stukjes)
SHEET = {'sonic': {'dilate': 2, 'box': False}, 'tails': {'dilate': 0, 'box': True}}[char]

# --- 1. sprites zoeken: dilatie (losse pixels horen bij hun sprite), dan aaneengesloten stukken
dil = alpha.copy()
for _ in range(SHEET['dilate']):
    d = dil.copy()
    d[1:, :] |= dil[:-1, :]; d[:-1, :] |= dil[1:, :]; d[:, 1:] |= dil[:, :-1]; d[:, :-1] |= dil[:, 1:]
    d[1:, 1:] |= dil[:-1, :-1]; d[:-1, :-1] |= dil[1:, 1:]; d[1:, :-1] |= dil[:-1, 1:]; d[:-1, 1:] |= dil[1:, :-1]
    dil = d
lab = np.zeros((H, W), np.int32)
boxes = []
n = 0
for y0 in range(H):
    for x0 in np.nonzero(dil[y0] & (lab[y0] == 0))[0]:
        if lab[y0, x0]:
            continue
        n += 1
        q = deque([(y0, x0)])
        lab[y0, x0] = n
        pts = []
        while q:
            y, x = q.popleft()
            pts.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < H and 0 <= nx < W and dil[ny, nx] and not lab[ny, nx]:
                    lab[ny, nx] = n
                    q.append((ny, nx))
        ys = np.array([p[0] for p in pts]); xs = np.array([p[1] for p in pts])
        real = alpha[ys, xs]
        if real.sum() < 30:
            continue
        ry, rx = ys[real], xs[real]
        boxes.append((rx.min(), ry.min(), rx.max() + 1, ry.max() + 1, n))

# --- 2. rijen (op het verticale midden), van links naar rechts
boxes.sort(key=lambda b: (b[1] + b[3]) / 2)
rows = []
for b in boxes:
    cy = (b[1] + b[3]) / 2
    if rows and abs(cy - rows[-1]['cy']) < 14:
        rows[-1]['b'].append(b)
        rows[-1]['cy'] = np.mean([(x[1] + x[3]) / 2 for x in rows[-1]['b']])
    else:
        rows.append({'cy': cy, 'b': [b]})
rows = [sorted(r['b'], key=lambda b: b[0]) for r in rows]

# --- 3. welke frames
CHARACTERS = {
    'sonic': {
        # hangt aan zijn handen (Tails draagt hem)
        'hang':     {'frames': [(25, 21)], 'fps': 10, 'repeat': -1},
        # Spin Dash-wervel: blauw/rood/wit, voor de tornado
        'swirl':    {'frames': [(6, c) for c in range(8, 14)], 'fps': 24, 'repeat': -1},
        # brandende bal (vuurstaart) voor de ricochet
        'fireball': {'frames': [(7, 17), (12, 2)], 'fps': 16, 'repeat': -1},
        # gouden vlam omhoog (lancering naar de finale)
        'flare':    {'frames': [(11, 22)], 'fps': 16, 'repeat': -1},
        # luchtsalto's
        'trick':    {'frames': [(17, c) for c in range(2, 9)], 'fps': 18, 'repeat': 0},
        # duik / Superman-vlucht
        'dive':     {'frames': [(18, 17), (18, 18)], 'fps': 10, 'repeat': -1},
        # boost: rennen in een gouden vuurwolk
        'boost':    {'frames': [(9, 17), (9, 18), (9, 19), (10, 0), (10, 1), (10, 2)], 'fps': 20, 'repeat': -1},
    },
    'tails': {
        # vliegen met de armen omlaag: zo draagt hij Sonic
        'carry':    {'frames': [(19, 24), (19, 25), (19, 26)], 'fps': 14, 'repeat': -1},
        # Tails als witte windhoos (de tornado)
        'whirl':    {'frames': [(32, c) for c in range(15, 23)], 'fps': 20, 'repeat': -1},
        # vooruit stoten: de worp
        'throw':    {'frames': [(2, 1), (2, 2), (2, 3)], 'fps': 14, 'repeat': 0},
        # salto's in de lucht (terug naar het platform)
        'flip':     {'frames': [(16, c) for c in range(0, 9)], 'fps': 18, 'repeat': -1},
        # juichen met de armen omhoog (eindpose)
        'cheer':    {'frames': [(23, 3), (23, 4), (23, 5)], 'fps': 10, 'repeat': 0},
        # spin dash opladen (bal met een stofwolk)
        'rev':      {'frames': [(3, c) for c in range(8, 15)], 'fps': 20, 'repeat': -1},
        # rollende bal met een witte zwiep eromheen
        'ball':     {'frames': [(32, c) for c in range(0, 8)], 'fps': 24, 'repeat': -1},
        # staartzwiep met een witte boog (de mep), met de afloop erbij: de boog dooft uit en hij komt tot stilstand
        # in een gevechtshouding (3.7). Eigen duur per frame: aanloop, de raak-frames kort, de afloop langer.
        # (3.4 is een los stukje van de boog, geen frame.)
        'swing':    {'frames': [(3, 0, 90), (3, 1, 60), (3, 2, 70), (3, 3, 80), (3, 5, 90), (3, 6, 110), (3, 7, 200)], 'repeat': 0},
    },
}
ANIMS = CHARACTERS[char]
# frames die we spiegelen: na de staartzwiep draait Tails op de sheet terug naar links (3.6, 3.7); gespiegeld
# blijft de hele zwiep naar rechts kijken, zoals de rest van de aanval
MIRROR = {'tails': {(3, 6), (3, 7)}}.get(char, set())


def crop(r, c):
    x0, y0, x1, y1, lid = rows[r][c]
    spr = a[y0:y1, x0:x1].copy()
    if not SHEET['box']:
        spr[lab[y0:y1, x0:x1] != lid] = 0
    if (r, c) in MIRROR:
        spr = spr[:, ::-1].copy()
    img = Image.fromarray(spr)
    xs = np.nonzero(spr[:, :, 3] > 0)[1]
    img.info['anchor_x'] = (xs.min() + xs.max() + 1) / 2
    return img


used = {}
for an in ANIMS.values():
    for f in an['frames']:
        used[f[:2]] = crop(*f[:2])

PAD = 2
half = max(max(i.info['anchor_x'], i.width - i.info['anchor_x']) for i in used.values())
cw = int(np.ceil(half)) * 2 + PAD * 2
ch = max(i.height for i in used.values()) + PAD * 2
cols = 6
keys = list(used.keys())
atlas = Image.new('RGBA', (cols * cw, ((len(keys) + cols - 1) // cols) * ch), (0, 0, 0, 0))
frames = {}
tex = f'team{char}'
for idx, rc in enumerate(keys):
    spr = used[rc]
    cx, cy = (idx % cols) * cw, (idx // cols) * ch
    atlas.alpha_composite(spr, (cx + int(round(cw / 2 - spr.info['anchor_x'])), cy + ch - PAD - spr.height))
    frames[f'{tex}_{rc[0]}_{rc[1]}'] = {
        'frame': {'x': cx, 'y': cy, 'w': cw, 'h': ch}, 'rotated': False, 'trimmed': False,
        'spriteSourceSize': {'x': 0, 'y': 0, 'w': cw, 'h': ch}, 'sourceSize': {'w': cw, 'h': ch},
    }

os.makedirs(out_dir, exist_ok=True)
atlas.save(os.path.join(out_dir, f'{tex}.png'))
json.dump({'frames': frames,
           'meta': {'image': f'{tex}.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1',
                    'credits': 'Sonic Advance 3 sprites by Sega/Sonic Team, ripped by Ren "Foxx" Ramos'}},
          open(os.path.join(out_dir, f'{tex}.json'), 'w'), indent=1)
def frame_entry(f):
    key = f'{tex}_{f[0]}_{f[1]}'
    # met een eigen duur: frameRate 1000 maakt de basis-tijd 1 ms, de rest zit in 'duration' (zoals build_atlas.py)
    return {'frame': key, 'duration': f[2] - 1} if len(f) == 3 else key


json.dump({name: {'key': f'{tex}_{name}', 'frames': [frame_entry(f) for f in an['frames']],
                  'frameRate': an.get('fps', 1000 if any(len(f) == 3 for f in an['frames']) else 10), 'repeat': an['repeat']}
           for name, an in ANIMS.items()},
          open(os.path.join(out_dir, f'{tex}_anims.json'), 'w'), indent=1)
print(tex, atlas.size, len(keys), 'frames, cel', cw, 'x', ch)

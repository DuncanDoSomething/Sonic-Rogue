"""Plaatjes voor de films van de team moves: verhaalscenes uit Sonic Advance 2 en 3, portretten, en de wolkenlucht: atlas 'filmart' en 'filmsky'.

Gebruik: python tools/build_film_art.py "<map 'Sonic rogue sprites'>" src/assets
Nodig: numpy en Pillow.

Bronnen (allemaal officieel): cutscene/7103.png Sonic Advance 2 Story Scenes (SkyLights), cutscene/7156.png en sa3_cutscenes.png
Sonic Advance 3 Cutscenes (EternalLight), cutscene/sa2_intro.png Sonic Advance 2 Introduction (de lucht), en
cutscene/leaf/*.png blokken uit Leaf Forest Zone (Sonic Advance 2, geript door Techokami).
"""
import json, os, sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1:3]
C = os.path.join(SRC, 'cutscene')
story = Image.open(os.path.join(C, '7103.png')).convert('RGBA')
sa3 = Image.open(os.path.join(C, '7156.png')).convert('RGBA')
faces = np.array(Image.open(os.path.join(C, 'sa3_cutscenes.png')).convert('RGBA'))
# de achtergrond en de grijze slagschaduw achter de portretten weg
faces[np.all(faces[:, :, :3] == (192, 192, 255), axis=2) | np.all(faces[:, :, :3] == (120, 104, 120), axis=2)] = 0


def face(x, y, w, h):
    a = faces[y:y + h, x:x + w]
    ys, xs = np.nonzero(a[:, :, 3])
    return Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy())


P = {
    # Advance 2: Sonic ontmoet Cream, Tails en Knuckles (160x96)
    'cream_wow': (1, 1), 'cream_thanks': (242, 1), 'cream_wave': (1, 139), 'cream_brave': (242, 139),
    'tails_hi': (1, 278), 'tails_plan': (242, 278), 'tails_wave': (1, 416), 'tails_wait': (242, 416),
    'knux_talk': (1, 554), 'knux_joke': (242, 554), 'knux_wave': (1, 692), 'knux_grr': (242, 692),
}
IM = {k: story.crop((x, y, x + 160, y + 96)) for k, (x, y) in P.items()}
# Sonic trekt een sprint, groot in beeld (192x96)
for i, (x, y) in enumerate([(524, 316), (717, 316), (524, 413), (717, 413), (524, 510), (717, 510), (524, 607), (717, 607), (717, 704)]):
    IM[f'run_{i}'] = story.crop((x, y, x + 192, y + 96))
# Advance 3: de hele groep na het einde
IM['beach_girls'] = sa3.crop((8, 344, 168, 408))
IM['beach_hug'] = sa3.crop((176, 344, 336, 408))
IM['beach_tails'] = sa3.crop((344, 344, 504, 408))
for k, r in {'sonic_smile': (2, 3, 72, 58), 'sonic_sweat': (83, 3, 69, 58), 'sonic_wait': (161, 3, 78, 58), 'sonic_sly': (248, 3, 57, 58), 'sonic_point': (314, 1, 87, 60),
             'knux_fist': (3, 70, 78, 61), 'knux_laugh': (82, 70, 76, 61), 'amy_fist': (3, 137, 66, 72), 'amy_hammer': (73, 138, 73, 70), 'cream_go': (3, 217, 74, 72), 'cream_happy': (80, 217, 76, 72)}.items():
    IM['face_' + k] = face(*r)

W, x, y, shelf, frames = 1024, 0, 0, 0, {}
pos = {}
for k, im in sorted(IM.items(), key=lambda t: -t[1].height):
    if x + im.width + 2 > W:
        x, y, shelf = 0, y + shelf + 2, 0
    pos[k] = (x, y)
    x += im.width + 2
    shelf = max(shelf, im.height)
atlas = Image.new('RGBA', (W, y + shelf))
for k, (px, py) in pos.items():
    im = IM[k]
    atlas.paste(im, (px, py))
    frames[k] = {'frame': {'x': px, 'y': py, 'w': im.width, 'h': im.height}, 'rotated': False, 'trimmed': False,
                 'spriteSourceSize': {'x': 0, 'y': 0, 'w': im.width, 'h': im.height}, 'sourceSize': {'w': im.width, 'h': im.height}}
atlas.save(os.path.join(OUT, 'filmart.png'), optimize=True)
json.dump({'frames': frames, 'meta': {'image': 'filmart.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1',
           'credits': 'Sonic Advance 2 Story Scenes ripped by SkyLights; Sonic Advance 3 Cutscenes ripped by EternalLight'}}, open(os.path.join(OUT, 'filmart.json'), 'w'))
# Leaf Forest waar Sonic doorheen rent: een strook van 10 blokken van 96x96 uit het echte level (gras op y = 96, erboven bomen en heuvels)
LEAF = os.path.join(C, 'leaf')


def block(n):
    a = np.array(Image.open(os.path.join(LEAF, f'{n}.png')).convert('RGBA'))
    a[(a[:, :, 0] > 240) & (a[:, :, 1] < 16) & (a[:, :, 2] > 240)] = 0   # magenta = leeg
    return Image.fromarray(a)


GRASS = 96
strip = Image.new('RGBA', (960, GRASS + 48))
behind = [(1, 107), (2, 108), (3, 109), (5, 107), (6, 109), (8, 107), (9, 109)]      # heuvels
stand = [(0, 130), (2, 170), (3, 183), (5, 170), (7, 232), (9, 171)]       # bloemen en palmbomen
for i, n in behind + stand:
    strip.alpha_composite(block(n), (i * 96, GRASS - 96))
for i, n in enumerate([63, 80, 41, 63, 318, 63, 80, 113, 41, 63]):
    b = block(n)
    # van elk blok alleen het gras en de grond (48 hoog), plus wat er net bovenuit steekt
    strip.alpha_composite(b.crop((0, 0, 96, 96)), (i * 96, GRASS - 48))
strip.save(os.path.join(OUT, 'filmleaf.png'), optimize=True)

sky = Image.open(os.path.join(C, 'sa2_intro.png')).convert('RGB')
sky.save(os.path.join(OUT, 'filmsky.png'), optimize=True)
print('filmart', atlas.size, len(frames), 'filmsky', sky.size)

"""Achtergronden voor de aanvallen van de Super-vormen: de lucht boven een zone (omhoog tot de sterren) en de ruimte.

Gebruik: python tools/build_skies.py <sa2_true_area_53.png> <sa3_hub_skies.png> src/assets
Bronnen (The Spriters Resource):
- "Sonic Advance 2 - True Area 53", ripped by raidlandguy            -> bg/area53.png (256x160)
- "Sonic Advance 3 - Hub Skies", ripped by Spitfya and Sciz          -> bg/hubsky_<naam>.png (256x256)
"""
import os, sys
from PIL import Image
A53, HUB, OUT = sys.argv[1:4]
bg = os.path.join(OUT, 'bg')


def save(im, name):
    im = im.convert('RGB'); n = len(im.getcolors(99999)); im.quantize(min(256, n), method=0, dither=0).save(os.path.join(bg, name + '.png'), optimize=True); print(name, im.size, n, 'kleuren')


save(Image.open(A53).convert('RGB').crop((24, 112, 280, 272)), 'area53')
h = Image.open(HUB).convert('RGB')
for i, n in enumerate(('route99', 'sunset', 'toy', 'ocean', 'twinkle', 'cyber', 'chaos')):
    x, y = 32 + (i % 4) * 272, 32 + (i // 4) * 288; save(h.crop((x, y, x + 256, y + 256)), 'hubsky_' + n)

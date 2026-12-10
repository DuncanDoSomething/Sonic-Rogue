"""
Cream's idle uit Sonic Advance 2: de 8 idle-beelden uit de sprite-sheet van Daniel Sidney
(sheet niet in git: .dashtmp/refs/cream_sa2_sheet.png, achtergrond 0,128,128).

Elk beeld wordt uitgeknipt en zo neergezet dat haar hoofd stil blijft staan (uitgelijnd op het eerste beeld);
de voeten verschuiven daardoor hooguit een pixel, als een natuurlijke gewichtsverplaatsing.
Speelt als lus, 110 ms per beeld, net zo vloeiend als de idles van Amy en Sonic.

Schrijft src/assets/cream_idle.png, cream_idle.json (atlas) en cream_idle_anim.json (zoals de GIF-idles),
in hetzelfde formaat als haar andere beelden (40x49, voeten op rij 46).
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'src' / 'assets'
SHEET = ROOT / '.dashtmp' / 'refs' / 'cream_sa2_sheet.png'
BG = (0, 128, 128)
FW, FH, FEET_Y = 40, 49, 46
DURATION = 110
# (x, y, w, h) in de sheet, in volgorde van de animatie, en x in het beeld (zo staat het hoofd stil)
FRAMES = [
    ((1, 622, 20, 30), 10), ((23, 622, 19, 30), 12), ((43, 621, 21, 31), 12), ((65, 620, 23, 32), 12),
    ((90, 621, 22, 31), 11), ((114, 622, 22, 30), 9), ((137, 622, 23, 30), 7), ((162, 621, 21, 31), 10),
]

sheet = Image.open(SHEET).convert('RGBA')
png = Image.new('RGBA', (FW * len(FRAMES), FH), (0, 0, 0, 0))
atlas = {}
for i, ((x, y, w, h), dx) in enumerate(FRAMES):
    c = sheet.crop((x, y, x + w, y + h))
    c.putdata([(0, 0, 0, 0) if p[:3] == BG else p for p in c.getdata()])
    # in de sheet kijkt ze naar rechts, haar andere beelden kijken naar links (het gevecht spiegelt ze): dus spiegelen
    f = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
    f.alpha_composite(c, (dx, FEET_Y - (h - 1)))
    png.alpha_composite(f.transpose(Image.FLIP_LEFT_RIGHT), (i * FW, 0))
    atlas[f'creamidle_{i}'] = {
        'frame': {'x': i * FW, 'y': 0, 'w': FW, 'h': FH}, 'rotated': False, 'trimmed': False,
        'spriteSourceSize': {'x': 0, 'y': 0, 'w': FW, 'h': FH}, 'sourceSize': {'w': FW, 'h': FH},
    }
png.save(ASSETS / 'cream_idle.png')
(ASSETS / 'cream_idle.json').write_text(json.dumps({'frames': atlas, 'meta': {'image': 'cream_idle.png', 'size': {'w': png.width, 'h': FH}, 'scale': '1'}}, indent=1))
(ASSETS / 'cream_idle_anim.json').write_text(json.dumps({
    'key': 'cream_idle', 'texture': 'creamidle',
    'frames': [{'frame': f'creamidle_{i}', 'duration': DURATION} for i in range(len(FRAMES))],
}, indent=1))
print(f'{len(FRAMES)} beelden, lus van {len(FRAMES) * DURATION} ms')

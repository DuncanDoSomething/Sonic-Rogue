"""Duo-art voor de team-move cut-in (variant D), uit de Sonic Advance 3 character select-sheet.

Bron: .dashtmp/refs/sa3_charselect_duo_art.png (Random Talking Bush, The Spriters Resource; niet in git).
Duo's met eigen SA3-art (Sonic+Tails, Sonic+Knuckles, Sonic+Amy, Tails+Knuckles, Cream+Amy) komen er zo uit;
de rest bouwen we zoals SA3 dat zelf doet: de partner gespiegeld naast de speler, half overlappend, speler bovenop.

Schrijft src/assets/duo/<a>_<b>.png (a en b op alfabet). Het character links in het plaatje staat in DUO_LEFT
(src/scenes/teamMoves.ts), zodat het linker kleurpaneel bij hem hoort.
"""
import os
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '.dashtmp', 'refs', 'sa3_charselect_duo_art.png')
OUT = os.path.join(ROOT, 'src', 'assets', 'duo')
BG = {(58, 111, 51), (147, 187, 236), (27, 89, 153)}

sheet = Image.open(SRC).convert('RGBA')


def cell(x, y, w=130, h=130):
    """Eén vak van de sheet, met de achtergrond doorzichtig en strak bijgesneden."""
    c = sheet.crop((x, y, x + w, y + h))
    px = c.load()
    for yy in range(h):
        for xx in range(w):
            if px[xx, yy][:3] in BG:
                px[xx, yy] = (0, 0, 0, 0)
    inner = c.crop((8, 6, w - 8, h - 4))
    return inner.crop(inner.getbbox())


def pair(left, right, overlap=22):
    """Speler links, partner gespiegeld rechts, half eroverheen; de speler ligt bovenop."""
    right = right.transpose(Image.FLIP_LEFT_RIGHT)
    w = left.width + right.width - overlap
    h = max(left.height, right.height)
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    img.paste(right, (left.width - overlap, h - right.height), right)
    img.paste(left, (0, h - left.height), left)
    return img


# losse sprites (rij "Characters")
SONIC, SONIC_CREAM = cell(0, 692), cell(129, 692)
TAILS_OTHER, KNUCKLES = cell(387, 692), cell(645, 692)
KNUCKLES_OTHER = cell(774, 692)
CREAM_OTHER, AMY_OTHER = cell(387, 832), cell(903, 832)

DUOS = {
    # eigen SA3-art (rij "Groups")
    'sonic_tails': cell(0, 1252),
    'knuckles_sonic': cell(129, 1252),
    'amy_sonic': cell(258, 1252),
    'amy_cream': cell(516, 1252),
    'knuckles_tails': cell(842, 1252, 190, 130),
    # samengesteld
    'cream_sonic': pair(SONIC_CREAM, CREAM_OTHER),
    'amy_tails': pair(TAILS_OTHER, AMY_OTHER),
    'cream_tails': pair(TAILS_OTHER, CREAM_OTHER),
    'amy_knuckles': pair(KNUCKLES_OTHER, AMY_OTHER),
    'cream_knuckles': pair(KNUCKLES, CREAM_OTHER),
}

os.makedirs(OUT, exist_ok=True)
for name, img in DUOS.items():
    img.save(os.path.join(OUT, name + '.png'))
    print(name, img.size)

if len(sys.argv) > 1:
    # controle-sheet van alle duo's naast elkaar (2x)
    ims = list(DUOS.values())
    w = sum(i.width for i in ims) + 8 * len(ims)
    h = max(i.height for i in ims)
    check = Image.new('RGBA', (w, h), (40, 40, 60, 255))
    x = 0
    for i in ims:
        check.paste(i, (x, h - i.height), i)
        x += i.width + 8
    check.resize((w * 2, h * 2), Image.NEAREST).save(sys.argv[1])

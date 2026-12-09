"""Markers voor de wereldkaart in de stijl van Sonic Advance 2: een schijfje per zone
(SA2 heeft er twee per zone omdat elke zone twee stages heeft; bij ons is een zone één reeks gevechten).

python -I tools/build_map_markers.py   -> src/assets/menu/map_marker_{open,cleared,target,final}.png (9x9, in de game 2x)
"""
import os
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'assets', 'menu')

# g = buitenring, l = binnenring, c = midden, d = strikje, K = rand
DISC = """
..KKKKK..
.KgggggK.
KggllllgK
KglccclgK
KglccclgK
KglccclgK
KgglllggK
.KgggggK.
..KKKKK..
""".split()
BOW = """
...
KKK
ddd
KdK
KdK
KdK
ddd
KKK
...
""".split()

KINDS = {
    'open':    {'g': (232, 232, 236), 'l': (144, 128, 168), 'c': (255, 255, 255)},
    'cleared': {'g': (255, 214, 90),  'l': (226, 132, 20),  'c': (255, 246, 190)},
    'target':  {'g': (190, 244, 255), 'l': (40, 168, 232),  'c': (255, 255, 255)},
    'final':   {'g': (255, 176, 168), 'l': (208, 40, 40),   'c': (255, 232, 232)},
}
FIXED = {'K': (16, 16, 24), 'd': (84, 74, 84)}


def marker(colors):
    rows = DISC
    im = Image.new('RGBA', (9, 9), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '.':
                continue
            im.putpixel((x, y), (*(colors.get(ch) or FIXED[ch]), 255))
    return im


if __name__ == '__main__':
    for name, cols in KINDS.items():
        marker(cols).save(os.path.join(OUT, f'map_marker_{name}.png'))
    print('ok', list(KINDS))

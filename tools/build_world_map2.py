"""Wereldkaart v2 (dec 2026): van de ChatGPT-kaart in Sonic Rush-stijl (tools/map_ref/world_map_v2_ai.webp) naar
echte pixel art voor de map-scène.

python -I tools/build_world_map2.py <ai-map> <uit.png> [--debug <map>]

De AI-art heeft een pixelraster van ~2,95 px. Per doel-pixel de meest voorkomende kleur van het midden van zijn blok
(strak, geen waas), daarna een beperkt palet.
"""
import sys, os
from collections import Counter
from PIL import Image

SIZE = (678, 226)      # in de game 1x, past precies onder de band bovenin (270 - 44)
COLORS = 160


def mode_down(src, size):
    W, H = size
    bw, bh = src.width / W, src.height / H
    ps = src.load()
    out = Image.new('RGB', size)
    po = out.load()
    for ty in range(H):
        for tx in range(W):
            cnt = Counter()
            sx0, sx1 = tx * bw + bw * 0.2, (tx + 1) * bw - bw * 0.2
            sy0, sy1 = ty * bh + bh * 0.2, (ty + 1) * bh - bh * 0.2
            for sy in range(int(sy0), max(int(sy0) + 1, int(sy1))):
                for sx in range(int(sx0), max(int(sx0) + 1, int(sx1))):
                    r, g, b = ps[min(sx, src.width - 1), min(sy, src.height - 1)]
                    cnt[(r // 8 * 8, g // 8 * 8, b // 8 * 8)] += 1
            po[tx, ty] = cnt.most_common(1)[0][0]
    return out


# Ice Paradise: de vaste schijnwerperbundels weg (de game tekent bewegende bundels, zie mapDetails.ts)
BEAMS = [
    [(403, 141), (412, 141), (403, 96), (378, 96)],     # linker lamp, schuin naar links
    [(473, 141), (482, 141), (471, 101), (452, 101)],   # rechter lamp, schuin naar links
    [(477, 141), (486, 141), (508, 96), (489, 96)],     # rechter lamp, schuin naar rechts
]


def inside(poly, x, y):
    n, c = len(poly), False
    for i in range(n):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


def remove_beams(im):
    """Lichtblauwe/lila bundelkleuren binnen de bundels krijgen de kleur van hun (niet-bundel) buren."""
    px = im.load()
    def beamy(p):
        r, g, b = p
        return b > 200 and r > 40 and r < 190 and g > 60 and g < 210 and abs(r - g) < 90
    pts = [(x, y) for poly in BEAMS for y in range(min(p[1] for p in poly), max(p[1] for p in poly) + 1)
           for x in range(min(p[0] for p in poly), max(p[0] for p in poly) + 1) if inside(poly, x, y)]
    todo = {(x, y) for x, y in pts if beamy(px[x, y])}
    for _ in range(12):
        if not todo:
            break
        nxt = set()
        for x, y in todo:
            near = [px[x + dx, y + dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy) and (x + dx, y + dy) not in todo]
            if near:
                px[x, y] = Counter(near).most_common(1)[0][0]
            else:
                nxt.add((x, y))
        todo = nxt
    return im


def build(src_path):
    src = Image.open(src_path).convert('RGB')
    m = mode_down(src, SIZE)
    m = m.quantize(colors=COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    return remove_beams(m)


if __name__ == '__main__':
    out = build(sys.argv[1])
    out.save(sys.argv[2])
    if '--debug' in sys.argv:
        out.resize((SIZE[0] * 3, SIZE[1] * 3), Image.NEAREST).save(sys.argv[sys.argv.index('--debug') + 1])
    print('ok', out.size)

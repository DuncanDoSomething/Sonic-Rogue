"""Wereldkaart voor de map-scène: van de AI-afbeelding (map_ref/) naar echte pixel art.

python -I tools/build_world_map.py <ai-map.webp/png> <uit.png> [--debug <map>]

1. uitsnijden (het land zit in een band in het midden) en verkleinen naar het echte pixelraster van de AI-art
   (~4,7 px per 'pixel'): 410x135, in de game 2x vergroot = 820x270
2. per pixel de meest voorkomende kleur van zijn blok (strak, geen waas), daarna een beperkt palet
"""
import sys, os
from collections import Counter
from PIL import Image

CROP = (0, 65, 1915, 695)     # x0, y0, x1, y1 in de AI-afbeelding
SIZE = (686, 226)              # in de game 1x, past precies onder de band bovenin (2x was te grof)
# alle coördinaten hieronder zijn uitgezocht op 410x135; K schaalt ze naar SIZE
K = SIZE[1] / 135


def sc(*v):
    return tuple(round(a * K) for a in v)


def sc_rect(x0, y0, x1, y1):
    """handmatige rechthoek schalen, 1 pixel ruimer (afronding)"""
    return (max(0, round(x0 * K) - 1), max(0, round(y0 * K) - 1), round(x1 * K) + 1, round(y1 * K) + 1)
COLORS = 160


def mode_down(src, box, size):
    x0, y0, x1, y1 = box
    W, H = size
    bw, bh = (x1 - x0) / W, (y1 - y0) / H
    ps = src.load()
    out = Image.new('RGB', size)
    po = out.load()
    for ty in range(H):
        for tx in range(W):
            cnt = Counter()
            # middenstuk van het blok (randen zijn vaak overgangen)
            sx0, sx1 = x0 + tx * bw + bw * 0.2, x0 + (tx + 1) * bw - bw * 0.2
            sy0, sy1 = y0 + ty * bh + bh * 0.2, y0 + (ty + 1) * bh - bh * 0.2
            for sy in range(int(sy0), max(int(sy0) + 1, int(sy1))):
                for sx in range(int(sx0), max(int(sx0) + 1, int(sx1))):
                    r, g, b = ps[sx, sy]
                    cnt[(r // 8 * 8, g // 8 * 8, b // 8 * 8)] += 1
            po[tx, ty] = cnt.most_common(1)[0][0]
    return out


# --- zee ----------------------------------------------------------------------------------------
SEA_BASE = (0, 128, 248)
SEA_LINE = (32, 184, 248)
SEA_COLORS = [(0, 128, 248), (24, 184, 248), (32, 184, 248), (0, 136, 248), (24, 176, 248), (0, 128, 240)]


def is_sea(p):
    r, g, b = p
    return b >= 200 and r <= 80 and min((r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2 for c in SEA_COLORS) < 40 ** 2


def wave(x, y):
    """Golfpatroon in de stijl van SA2: elke 5 rijen een golvende lichte lijn, om de band een halve golf verschoven."""
    band = y // 5
    off = [0, 0, 0, 1, 1, 2, 2, 2, 1, 1, 0, 0][(x + (6 if band % 2 else 0)) % 12]
    return SEA_LINE if y % 5 == off else SEA_BASE


def remove_aurora(im, box=sc(176, 0, 234, 32)):
    """Wazige aurora boven Twinkle Snow weg: per kolom alles boven de eerste witte bergpixel wordt zee
    (de donkere randpixel net boven de top blijft). Komt in de game terug als bewegend detail."""
    px = im.load()
    x0, y0, x1, y1 = box
    mountain = lambda p: p[0] > 150 and p[1] > 170 and p[2] > 200 and p[0] - p[1] < 45
    pink = lambda p: p[0] > p[1] + 12 and p[2] > p[1]   # roze en lila-paars (aurora-schijn op de bergen)
    for x in range(x0, x1):
        top = next((y for y in range(y0, y1) if mountain(px[x, y])), y1)
        for y in range(y0, max(y0, top - 1)):
            px[x, y] = SEA_BASE
    # wat er nog roze/paars in de bergen zit: de kleur van de (niet-roze) buren
    for _ in range(4):
        for y in range(y0, y1 + 6):
            for x in range(x0, x1):
                if pink(px[x, y]):
                    near = [px[x + dx, y + dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy) and not pink(px[x + dx, y + dy])]
                    if near:
                        px[x, y] = Counter(near).most_common(1)[0][0]


def remove_spotlights(im, box=sc(235, 35, 285, 80), roof_y=round(60 * K)):
    """Schijnwerperbundels van Ice Paradise weg (komen in de game terug als bewegende bundels).
    Boven de daken: geel en grijs waas wordt zee. Op de gebouwen: gele pixels krijgen de kleur van de buren."""
    px = im.load()
    x0, y0, x1, y1 = box
    yellow = lambda p: p[0] > 140 and p[1] > 140 and p[2] < p[1] - 25
    haze = lambda p: max(p) - min(p) < 70 and 110 < p[0] < 225 and not (p[0] > 215 and p[1] > 215)
    for y in range(y0, y1):
        for x in range(x0, x1):
            p = px[x, y]
            if y < roof_y and (yellow(p) or haze(p)):
                px[x, y] = SEA_BASE
    for _ in range(3):   # een paar rondes, zodat brede bundels van buiten naar binnen dichtgaan
        for y in range(roof_y, y1):
            for x in range(x0, x1):
                if yellow(px[x, y]):
                    near = [px[x + dx, y + dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                            if (dx or dy) and not yellow(px[x + dx, y + dy])]
                    if near:
                        px[x, y] = Counter(near).most_common(1)[0][0]


def erode_grey(im, box):
    """Dunne grijze restjes (stokjes van de aurora, stompjes van de schijnwerpers) die tussen zee staan: weg.
    Een grijze pixel met links én rechts zee wordt zee; herhalen tot er niets meer verandert."""
    px = im.load()
    x0, y0, x1, y1 = box
    grey = lambda p: max(p) - min(p) < 70 and 110 < p[0] < 230 and not is_sea(p)
    sea = lambda p: is_sea(p) or p in (SEA_BASE, SEA_LINE)
    changed = True
    while changed:
        changed = False
        for y in range(y0, y1):
            for x in range(x0, x1):
                p = px[x, y]
                if grey(p) and sea(px[x - 1, y]) and sea(px[x + 1, y]):
                    px[x, y] = SEA_BASE
                    changed = True


def rebuild_sea(im):
    """Al het open water (verbonden met de linkerrand) opnieuw tekenen met een strak golfpatroon."""
    from collections import deque
    W, H = im.size
    px = im.load()
    seen = set()
    q = deque((0, y) for y in range(H))
    q.extend((x, 0) for x in range(W))
    q.extend((x, H - 1) for x in range(W))
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < W and 0 <= y < H) or not is_sea(px[x, y]):
            continue
        seen.add((x, y))
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    for x, y in seen:
        px[x, y] = wave(x, y)
    # losse spikkels in het water (restjes waas): kleine groepjes vale pixels die helemaal door zee omringd zijn
    pale = lambda p: max(p) - min(p) < 90 and p[0] > 100
    done = set()
    for y in range(H):
        for x in range(W):
            if (x, y) in seen or (x, y) in done or not pale(px[x, y]):
                continue
            comp, qq, ok = [], deque([(x, y)]), True
            done.add((x, y))
            while qq:
                cx, cy = qq.popleft()
                comp.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if not (0 <= nx < W and 0 <= ny < H):
                        continue
                    if (nx, ny) in seen:
                        continue
                    if not pale(px[nx, ny]):
                        ok = False          # raakt iets anders dan zee: hoort bij een eiland
                    elif (nx, ny) not in done:
                        done.add((nx, ny))
                        qq.append((nx, ny))
            if ok and len(comp) <= 6:
                for cx, cy in comp:
                    px[cx, cy] = wave(cx, cy)
                    seen.add((cx, cy))
    # en elk heel klein groepje (max 3 pixels, welke kleur ook) dat helemaal in het water staat: ook weg
    done = set()
    for y in range(H):
        for x in range(W):
            if (x, y) in seen or (x, y) in done:
                continue
            comp, qq = [], deque([(x, y)])
            done.add((x, y))
            while qq and len(comp) <= 3:
                cx, cy = qq.popleft()
                comp.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and (nx, ny) not in done:
                        done.add((nx, ny))
                        qq.append((nx, ny))
            if not qq and len(comp) <= 3 and all(0 < cx < W - 1 and 0 < cy < H - 1 for cx, cy in comp):
                for cx, cy in comp:
                    px[cx, cy] = wave(cx, cy)
                    seen.add((cx, cy))
    return len(seen)


def build(src_path):
    src = Image.open(src_path).convert('RGB')
    m = mode_down(src, CROP, SIZE)
    m = m.quantize(colors=COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    remove_aurora(m)
    remove_spotlights(m)
    erode_grey(m, sc(176, 0, 234, 26))     # stokjes boven de bergen van Twinkle Snow
    erode_grey(m, sc(235, 35, 285, 74))    # stompjes van de schijnwerpers op Ice Paradise
    # laatste restjes met de hand (x0, y0, x1, y1, inclusief): worden zee
    px = m.load()
    for x0, y0, x1, y1 in [sc_rect(*r) for r in [
        (190, 16, 192, 19), (191, 20, 191, 21),   # stokje aurora boven de linkertop van Twinkle Snow
        (184, 21, 184, 25), (223, 24, 223, 25),   # dunnere aurora-stokjes
        (266, 59, 272, 69),                       # rechter schijnwerper boven het dak van Ice Paradise
        (246, 45, 256, 50),                       # waas boven de linker schijnwerper
    ]]:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px[x, y] = SEA_BASE
    rebuild_sea(m)
    # restjes die pas op de eindmaat overblijven (coördinaten op die maat)
    final_patches = {
        (343, 113): [(156, 14, 157, 16), (183, 16, 186, 19)],
        (686, 226): [
            (312, 28, 314, 33), (322, 34, 323, 36), (318, 36, 318, 36), (340, 32, 342, 34), (369, 31, 373, 38),  # aurora
            (431, 106, 441, 117),                                                                                 # schijnwerper
        ],
    }
    px = m.load()
    for x0, y0, x1, y1 in final_patches.get(SIZE, []):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px[x, y] = wave(x, y)
    return m


if __name__ == '__main__':
    out = build(sys.argv[1])
    out.save(sys.argv[2])
    print('ok', out.size)

"""Animatie uit een vergrote web-GIF (geen schone vergroting: een kommagetal als schaal, ruis van de compressie, en
een witte achtergrond), terug naar echte sprite-pixels. Zelfde uitvoer als tools/build_idle_gif.py, dus BootScene
laadt hem in GIF_IDLES (en een animatie met dezelfde naam uit de sheet wordt vervangen).

Gebruik: python tools/build_gif_anim.py <character> <gif> <out_dir> --anim victory [--scale 15.09] [--once]
                                        [--mirror] [--colors 28] [--frame-ms 50] [--keep N] [--take N]
                                        [--anchor-dx N] [--lift N]
Tails' victory (19 dec 2026; de voeten op die van zijn idle in de battle, zie onder):
         python tools/build_gif_anim.py tails ../SonicRush/tails/gif/tails_victory.gif src/assets --anim victory
                --scale 15.09 --once --mirror --take 10 --anchor-dx 8 --lift 1
Tails zwaait (de hub):
         python tools/build_gif_anim.py tails ../SonicRush/tails/gif/tails_wave.gif src/assets --anim wave --scale 12

--scale:    hoeveel keer vergroot (een kommagetal mag); zonder: zelf zoeken (randen die het vaakst op een raster vallen).
--colors:   hoogstens zoveel kleuren (dichtbij elkaar liggende kleuren uit de ruis worden één).
--mirror:   de GIF kijkt de andere kant op dan de sheet.
--keep N:   alleen de eerste N GIF-frames (als de GIF na de animatie nog iets anders doet).
--take N:   alleen de eerste N frames na het samenvoegen (Tails' victory: de GIF gaat na de duim weer zitten).
--anchor-dx N: het anker N px naar rechts (in de sheet-richting, na --mirror): de tekening schuift N px naar links.
--lift N:   N lege rijen extra onderin: de tekening staat N px hoger.
            Zo zet je een animatie op de voeten van de sheet: in de battle staat de achterste voet van de idle precies
            op de lijn en de voorste 1 px eronder. Tails' GIF heeft zijn twee voeten op één rij, dus --lift 1 (anders
            zakt hij 1 px), en --anchor-dx 8 (anders verspringt hij 8 px naar achteren als de victory begint).

Hoe: per cel de mediaan van het midden (tegen de ruis), de achtergrond weg vanaf de rand (het wit binnen de zwarte
lijn blijft), de kleuren samengevoegd tot een schoon palet, dubbele frames samen (hun tijd telt op), één uitsnede voor
alle frames zodat hun onderlinge positie blijft, en het anker in het midden van het lichaam.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageSequence
from collections import deque


def label(mask):
    """Samenhangende stukken (4-buren) in een kleine bool-array; geeft (labels, aantal). (Geen scipy: dit draait met python -I.)"""
    lab = np.zeros(mask.shape, dtype=int)
    n = 0
    for y0, x0 in zip(*np.nonzero(mask)):
        if lab[y0, x0]:
            continue
        n += 1
        lab[y0, x0] = n
        q = deque([(y0, x0)])
        while q:
            y, x = q.popleft()
            for ny_, nx_ in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny_ < mask.shape[0] and 0 <= nx_ < mask.shape[1] and mask[ny_, nx_] and not lab[ny_, nx_]:
                    lab[ny_, nx_] = n
                    q.append((ny_, nx_))
    return lab, n

char, src, out_dir = sys.argv[1], sys.argv[2], sys.argv[3]
opt = lambda name, default: sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
ANIM = opt('--anim', 'idle')
MIRROR, ONCE = '--mirror' in sys.argv, '--once' in sys.argv
COLORS = int(opt('--colors', 28))
FRAME_MS = float(opt('--frame-ms', 0))
KEEP = int(opt('--keep', 0))
TAKE = int(opt('--take', 0))
ANCHOR_DX = float(opt('--anchor-dx', 0))
LIFT = int(opt('--lift', 0))
PAD = 2

gif = Image.open(src)
raw = [(np.array(f.convert('RGB')).astype(int), FRAME_MS or f.info.get('duration', 90)) for f in ImageSequence.Iterator(gif)]
if KEEP:
    raw = raw[:KEEP]
H, W = raw[0][0].shape[:2]


def edges(a):
    dx = np.abs(np.diff(a, axis=1)).sum(axis=2) > 120
    dy = np.abs(np.diff(a, axis=0)).sum(axis=2) > 120
    return np.nonzero(dx)[1] + 1, np.nonzero(dy)[0] + 1


def phase(pos, s):
    z = np.exp(2j * np.pi * (pos % s) / s).mean()
    return abs(z), (np.angle(z) % (2 * np.pi)) / (2 * np.pi) * s


# schaal en rasterpositie: over een paar frames samen
xs = np.concatenate([edges(a)[0] for a, _ in raw[::max(1, len(raw) // 6)]])
ys = np.concatenate([edges(a)[1] for a, _ in raw[::max(1, len(raw) // 6)]])
if '--scale' in sys.argv:
    S = float(opt('--scale', 8))
else:
    S = max((phase(xs, s)[0] + phase(ys, s)[0], s) for s in np.arange(4, 24, 0.01))[1]
# fijn bijstellen rond de gegeven schaal
S = max((phase(xs, s)[0] + phase(ys, s)[0], s) for s in np.arange(S - 0.15, S + 0.15, 0.005))[1]
ox, oy = phase(xs, S)[1], phase(ys, S)[1]
nx, ny = int((W - ox) // S), int((H - oy) // S)
r = max(1, int(S / 4))


def sample(a):
    out = np.zeros((ny, nx, 3), dtype=int)
    for j in range(ny):
        cy = int(oy + (j + 0.5) * S)
        for i in range(nx):
            cx = int(ox + (i + 0.5) * S)
            win = a[max(0, cy - r):cy + r + 1, max(0, cx - r):cx + r + 1].reshape(-1, 3)
            out[j, i] = np.median(win, axis=0)
    return out


cells = [(sample(a), d) for a, d in raw]
# achtergrond: alles wat vanaf de rand bereikbaar is en op de hoekkleur lijkt
bg = np.median(np.concatenate([c[[0, -1], :].reshape(-1, 3) for c, _ in cells] + [c[:, [0, -1]].reshape(-1, 3) for c, _ in cells]), axis=0)
masks = []
for c, _ in cells:
    near = np.abs(c - bg).sum(axis=2) < 60
    lab, n = label(near)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    masks.append(~np.isin(lab, list(border)))
# palet: de meest gebruikte kleuren eerst; een kleur dicht bij een paletkleur wordt die kleur
allc = np.concatenate([c[m] for (c, _), m in zip(cells, masks)])
uniq, counts = np.unique(allc, axis=0, return_counts=True)
pal = []
for col in uniq[np.argsort(-counts)]:
    if all(np.abs(col - p).sum() > 54 for p in pal):
        pal.append(col)
    if len(pal) >= COLORS:
        break
pal = np.array(pal)
frames = []
for (c, d), m in zip(cells, masks):
    idx = np.abs(c[:, :, None, :] - pal[None, None, :, :]).sum(axis=3).argmin(axis=2)
    rgba = np.zeros((ny, nx, 4), dtype=np.uint8)
    rgba[..., :3] = pal[idx]
    rgba[..., 3] = np.where(m, 255, 0)
    if frames and np.array_equal(frames[-1][0], rgba):
        frames[-1][1] += d
    else:
        frames.append([rgba, d])
if TAKE:
    frames = frames[:TAKE]

union = np.any(np.stack([f[0][:, :, 3] > 0 for f in frames]), axis=0)
yy, xx = np.nonzero(union)
y0, y1, x0, x1 = yy.min(), yy.max() + 1, xx.min(), xx.max() + 1
crops = [f[0][y0:y1, x0:x1] for f in frames]
if MIRROR:
    crops = [np.ascontiguousarray(c[:, ::-1]) for c in crops]
lab, n = label(crops[0][:, :, 3] > 0)
sizes = np.bincount(lab.ravel())[1:]
bx = np.nonzero(lab == int(np.argmax(sizes)) + 1)[1]
anchor = (bx.min() + bx.max() + 1) / 2 + ANCHOR_DX
w, h = crops[0].shape[1], crops[0].shape[0]
half = int(np.ceil(max(anchor, w - anchor)))
cw, ch = half * 2 + PAD * 2, h + PAD * 2 + LIFT
px = int(round(cw / 2 - anchor))

key = f'{char}{ANIM}'
atlas = Image.new('RGBA', (cw * len(crops), ch), (0, 0, 0, 0))
data = {}
for i, c in enumerate(crops):
    atlas.alpha_composite(Image.fromarray(c), (i * cw + px, PAD))
    data[f'{key}_{i}'] = {'frame': {'x': i * cw, 'y': 0, 'w': cw, 'h': ch}, 'rotated': False, 'trimmed': False,
                          'spriteSourceSize': {'x': 0, 'y': 0, 'w': cw, 'h': ch}, 'sourceSize': {'w': cw, 'h': ch}}
atlas.save(os.path.join(out_dir, f'{char}_{ANIM}.png'))
json.dump({'frames': data, 'meta': {'image': f'{char}_{ANIM}.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1',
           'note': f'from {os.path.basename(src)} (scale {S:.3f}, {len(pal)} colours), tools/build_gif_anim.py'}},
          open(os.path.join(out_dir, f'{char}_{ANIM}.json'), 'w'), indent=1)
json.dump({'key': f'{char}_{ANIM}', 'texture': key, 'repeat': 0 if ONCE else -1,
           'frames': [{'frame': f'{key}_{i}', 'duration': int(round(d))} for i, (_, d) in enumerate(frames)]},
          open(os.path.join(out_dir, f'{char}_{ANIM}_anim.json'), 'w'), indent=1)
print(char, ANIM, f'scale {S:.3f}', 'grid', nx, 'x', ny, 'frames', len(frames), 'cell', cw, ch, 'colours', len(pal), 'loop ms', sum(d for _, d in frames))

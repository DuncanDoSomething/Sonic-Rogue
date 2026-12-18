"""De Sonic Advance 2-sheet van Ice: elk sprite in een groen vakje op geel. Geeft de sprites per rij (van links naar rechts)."""
import numpy as np
from PIL import Image
from _label import dilate, label

GREEN, YELLOW = (0, 184, 48), (240, 207, 19)


def sa2_rows(path):
    a = np.array(Image.open(path).convert('RGBA'))
    rgb = a[:, :, :3].astype(int)
    bg = np.all(np.abs(rgb - YELLOW) < 30, axis=2) | np.all(np.abs(rgb - GREEN) < 30, axis=2) | (a[:, :, 3] == 0)
    # (de lijntjes tussen de vakjes zijn ook geel/groen-achtig: alleen echte sprite-pixels tellen)
    spr = ~bg
    lab, n = label(dilate(spr))
    boxes = []
    for k in range(1, n + 1):
        ys, xs = np.nonzero((lab == k) & spr)
        if len(xs) < 40: continue
        boxes.append((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    boxes.sort(key=lambda b: (b[1] + b[3]) / 2)
    rows = []
    for b in boxes:
        cy = (b[1] + b[3]) / 2
        if rows and abs(cy - rows[-1]['cy']) < 14:
            rows[-1]['b'].append(b); rows[-1]['cy'] = np.mean([(q[1] + q[3]) / 2 for q in rows[-1]['b']])
        else:
            rows.append({'cy': cy, 'b': [b]})
    rows = [sorted(r['b'], key=lambda b: b[0]) for r in rows]
    # een sprite los (zonder het groen)
    clean = a.copy(); clean[bg] = 0
    return rows, clean

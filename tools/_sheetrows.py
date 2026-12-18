"""Sprites op een sheet vinden en in rijen zetten ("rij.kolom", zoals tools/build_atlas.py), zonder scipy."""
import numpy as np
from _label import dilate, label


def sheet_rows(a, min_px=30, row_gap=14):
    """a: RGBA-array. Geeft rijen (van boven naar beneden) met de vakken (x0, y0, x1, y1) van links naar rechts."""
    alpha = a[:, :, 3] > 0
    lab, n = label(dilate(alpha, 2)); L = lab.copy(); L[~alpha] = 0
    ys, xs = np.nonzero(L); ids = L[ys, xs]; o = np.argsort(ids, kind='stable'); ys, xs, ids = ys[o], xs[o], ids[o]
    cuts = np.nonzero(np.diff(ids))[0] + 1; boxes = []
    for gy, gx in zip(np.split(ys, cuts), np.split(xs, cuts)):
        if len(gy) >= min_px: boxes.append((int(gx.min()), int(gy.min()), int(gx.max()) + 1, int(gy.max()) + 1))
    boxes.sort(key=lambda b: (b[1] + b[3]) / 2); rows = []
    for b in boxes:
        cy = (b[1] + b[3]) / 2
        if rows and abs(cy - rows[-1]['cy']) < row_gap:
            rows[-1]['b'].append(b); rows[-1]['cy'] = np.mean([(x[1] + x[3]) / 2 for x in rows[-1]['b']])
        else: rows.append({'cy': cy, 'b': [b]})
    return [sorted(r['b'], key=lambda b: b[0]) for r in rows]

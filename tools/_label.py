"""Losse stukken in een plaatje vinden zonder scipy: (groepen, label-plaatje, vakken). Alleen numpy nodig."""
import numpy as np


def dilate(m, n=1):
    for _ in range(n):
        o = m.copy()
        o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]
        m = o
    return m


def label(m):
    """Label per aaneengesloten stuk (4 richtingen) met stukjes rij als bouwstenen. Geeft (labels, aantal)."""
    h, w = m.shape
    lab = np.zeros((h, w), np.int32)
    parent = [0]

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    prev = []
    for y in range(h):
        d = np.diff(np.concatenate(([0], m[y].astype(np.int8), [0])))
        runs = []
        pi = 0
        for x0, x1 in zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]):
            while pi < len(prev) and prev[pi][1] <= x0:
                pi += 1
            root, k = 0, pi
            while k < len(prev) and prev[k][0] < x1:
                r = find(prev[k][2])
                if root and r != root:
                    parent[max(r, root)] = min(r, root)
                    root = min(r, root)
                else:
                    root = root or r
                k += 1
            if not root:
                root = len(parent)
                parent.append(root)
            runs.append((x0, x1, root))
            lab[y, x0:x1] = root
        prev = runs
    remap = np.zeros(len(parent), np.int32)
    n = 0
    for i in range(1, len(parent)):
        if find(i) == i:
            n += 1
            remap[i] = n
    for i in range(1, len(parent)):
        remap[i] = remap[find(i)]
    return remap[lab], n


def boxes(lab, n):
    """(x0, y0, x1, y1) per label 1..n"""
    ys, xs = np.nonzero(lab)
    l = lab[ys, xs]
    x0, y0 = np.full(n + 1, 1 << 30), np.full(n + 1, 1 << 30)
    x1, y1 = np.zeros(n + 1, int), np.zeros(n + 1, int)
    np.minimum.at(x0, l, xs); np.minimum.at(y0, l, ys); np.maximum.at(x1, l, xs + 1); np.maximum.at(y1, l, ys + 1)
    return [(int(x0[i]), int(y0[i]), int(x1[i]), int(y1[i])) for i in range(1, n + 1)]

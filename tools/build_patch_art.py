# -*- coding: utf-8 -*-
"""De eindbaas als raadsel in de patch notes (PATCH NOTES op het startscherm): het hoofd van de Hyper Eggrobo als donker silhouet,
met alleen zijn kroon en het glas van zijn raam nog aan, en een rode gloed erachter.

Bron: de atlas van tools/build_hyperrobo.py (rip van raidlandguy). Alles is met code uit die sprite gemaakt.
Gebruik: python tools/build_patch_art.py [map]
Maakt:   src/assets/menu/patch_secret.png (het silhouet), patch_secret_lit.png (wat er brandt) en patch_secret_glow.png (de gloed).
         Alle drie even groot, 1 pixel = 1 GBA-pixel; in de game op 2x, net als de robot zelf.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'src', 'assets')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(A, 'menu')
PAD = 20                                               # ruimte rondom, voor de gloed
INK, RIM, GLOW = (12, 8, 26), (118, 40, 62), (204, 28, 44)

f = json.load(open(os.path.join(A, 'hyperrobo.json')))['frames']['hr_egg_empty_0']['frame']
head = np.array(Image.open(os.path.join(A, 'hyperrobo.png')).convert('RGBA').crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])))
h, w = head.shape[:2]
shape, (r, g, b), yy = head[..., 3] > 0, [head[..., i].astype(int) for i in range(3)], np.arange(h)[:, None]
glass = (b > 110) & (b > r + 60) & (yy < 43)
crown = (r > 170) & (b < 110) & (r > b + 90) & (yy < 24)
lit = shape & (glass | crown)


def save(name, rgba):
    im = Image.new('RGBA', (w + PAD * 2, h + PAD * 2))
    im.paste(Image.fromarray(rgba), (PAD, PAD))
    im.save(os.path.join(OUT, name + '.png'), optimize=True)
    return im


dark = np.zeros((h, w, 4), np.uint8)
dark[shape] = (*INK, 255)
# (een dun randje licht van de gloed, anders valt zijn omtrek weg tegen de ruimte)
inner = shape & np.roll(shape, 1, 0) & np.roll(shape, -1, 0) & np.roll(shape, 1, 1) & np.roll(shape, -1, 1)
dark[shape & ~inner] = (*RIM, 255)
body = save('patch_secret', dark)
save('patch_secret_lit', np.where(lit[..., None], head, 0).astype(np.uint8))
# de gloed: in trapjes zoals pixelart, en alleen buiten het silhouet
m = body.getchannel('A')
soft = np.array(m.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(6.5))) // 28 * 28
halo = np.zeros(soft.shape + (4,), np.uint8)
halo[..., :3], halo[..., 3] = GLOW, np.where(np.array(m) > 0, 0, soft)
Image.fromarray(halo).save(os.path.join(OUT, 'patch_secret_glow.png'), optimize=True)
print('ok', body.size, 'brandt:', int(lit.sum()), 'pixels')

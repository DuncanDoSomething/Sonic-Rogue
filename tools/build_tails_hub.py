"""Tails voor de Sonic Factory (de start-relic): zijn idle, juichen (de oude SA2-victory uit de sheet) en vliegen, met
elk frame op dezelfde plek, zodat hij niet verspringt als hij van de ene naar de andere animatie gaat.

Gebruik: python tools/build_tails_hub.py src/assets/factory   -> tails_hub.png, tails_hub.json, tails_hub_anims.json

Duncan (19 dec 2026): als Tails op de grond staat, moet zijn ACHTERSTE voet op de vloer staan (net als Sonic in de hub,
SINK = 1 in FactoryScene): de achterste voet staat 1 px hoger dan de voorste, dus wie op de onderste pixel uitlijnt,
laat de achterste voet zweven. In de sheet (Tails kijkt naar links) is de achterste voet de linker schoen, zijn zool
ligt op rij 55 en de voorste op rij 56. In de hub: origin (0.5, 1) op vloer + 3 (SINK 1 + de 2 lege rijen onderin).

- staan (idle, juichen): elk frame zo geschoven dat de neus van de achterste schoen op dezelfde kolom staat als in de
  idle (in de oude victory staan zijn voeten 5 tot 8 px verder, en ze schuiven ook binnen de animatie);
- vliegen: in de lucht telt het lijf: elk frame zo geschoven dat zijn ogen op dezelfde kolom staan als in de idle.
"""
import json, os, sys
import numpy as np
from PIL import Image

A = 'src/assets'
out_dir = sys.argv[1]
sheet = np.array(Image.open(f'{A}/tails.png').convert('RGBA'))
frames = json.load(open(f'{A}/tails.json'))['frames']
anims = json.load(open(f'{A}/tails_anims.json'))
name = lambda f: f if isinstance(f, str) else f['frame']
dur = lambda f, rate: f.get('duration', 0) if isinstance(f, dict) else 0


def cell(k):
    f = frames[k]['frame']
    return sheet[f['y']:f['y'] + f['h'], f['x']:f['x'] + f['w']]


def toe(c):
    """(kolom van de neus van de achterste schoen, rij van zijn zool): de meest linkse kolom die de onderste twee rijen raakt"""
    a = c[:, :, 3] > 0
    low = np.array([np.nonzero(a[:, x])[0].max() if a[:, x].any() else -1 for x in range(a.shape[1])])
    bottom = low.max()
    x = int(np.nonzero(low >= bottom - 1)[0].min())
    return x, int(low[x])


def eye_x(c):
    m = (c[:, :, 3] > 0) & (c[:, :, 2] > 150) & (c[:, :, 0] < 120) & (c[:, :, 1] < 200)
    return float(np.nonzero(m)[1].mean())


idle0 = cell(name(anims['idle']['frames'][0]))
TOE_X, TOE_Y = toe(idle0)
EYE_X = eye_x(idle0)
plan = [('idle', 'idle', 'feet'), ('cheer', 'victory', 'feet'), ('fly', 'fly', 'eyes')]
out, meta = [], {}
for key, src, how in plan:
    a = anims[src]
    rows = []
    for f in a['frames']:
        c = cell(name(f))
        if how == 'feet':
            x, y = toe(c)
            assert y == TOE_Y, (name(f), y, TOE_Y)  # de zool van de achterste voet ligt in elk frame op dezelfde rij
            dx = TOE_X - x
        else:
            dx = int(round(EYE_X - eye_x(c)))
        # schuiven binnen de cel (er mag niets van de tekening afvallen)
        cols = np.nonzero((c[:, :, 3] > 0).any(axis=0))[0]
        assert cols.min() + dx >= 0 and cols.max() + dx < c.shape[1], (name(f), dx)
        moved = np.zeros_like(c)
        if dx >= 0:
            moved[:, dx:] = c[:, :c.shape[1] - dx]
        else:
            moved[:, :dx] = c[:, -dx:]
        rows.append((moved, f, dx))
    meta[key] = (a, rows)
    out += [r[0] for r in rows]
    print(key, 'verschuiving per frame:', [r[2] for r in rows])

ch, cw = idle0.shape[:2]
atlas = Image.new('RGBA', (cw * len(out), ch), (0, 0, 0, 0))
data, anim_out, i = {}, {}, 0
for key, (a, rows) in meta.items():
    names = []
    for k, (img, f, _) in enumerate(rows):
        n = f'tailshub_{key}_{k}'
        atlas.alpha_composite(Image.fromarray(img), (i * cw, 0))
        data[n] = {'frame': {'x': i * cw, 'y': 0, 'w': cw, 'h': ch}, 'rotated': False, 'trimmed': False,
                   'spriteSourceSize': {'x': 0, 'y': 0, 'w': cw, 'h': ch}, 'sourceSize': {'w': cw, 'h': ch}}
        names.append((n, f))
        i += 1
    rate = a.get('frameRate', 10)
    # (zoals factory_anims.json: frameRate 1000 en elke frame zijn eigen duur; BootScene laadt het in CHARACTERS)
    anim_out[f'tailshub_{key}'] = {'key': f'tailshub_{key}', 'frameRate': 1000, 'repeat': a.get('repeat', -1),
                                   'frames': [{'frame': n, 'duration': dur(f, rate) or int(round(1000 / rate))} for n, f in names]}
os.makedirs(out_dir, exist_ok=True)
atlas.save(os.path.join(out_dir, 'tails_hub.png'))
json.dump({'frames': data, 'meta': {'image': 'tails_hub.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1',
           'note': 'tools/build_tails_hub.py: Tails in the Sonic Factory, frames from tails.png, aligned per frame'}},
          open(os.path.join(out_dir, 'tails_hub.json'), 'w'), indent=1)
json.dump(anim_out, open(os.path.join(out_dir, 'tails_hub_anims.json'), 'w'), indent=1)
print('ok', atlas.size, 'neus achterste voet', (TOE_X, TOE_Y), 'ogen x', EYE_X)

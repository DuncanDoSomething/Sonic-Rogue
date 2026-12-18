"""Overzicht van Sonic's animaties in de Sonic Factory, zoals ze in het spel achter elkaar komen (met de SA3-timing).

Gebruik: python tools/factory_overview.py   -> .dashtmp/rec/factory_sonic_overview.(gif|mp4)
Elk vakje speelt een stukje "spel": bv. remmen = de inzet, de rem-lus en dan de slip-draai. De streep is de vloer:
zo zie je ook hoe hij staat. Hij kijkt naar rechts (de sheet kijkt naar links).
"""
import json, os, shutil, subprocess
from PIL import Image, ImageDraw, ImageFont

A = 'src/assets/factory'
FF = 'C:/ffmpeg/bin/ffmpeg.exe'
TICK = 1000 / 60
SC = 2
img = Image.open(f'{A}/factory.png').convert('RGBA')
js = json.load(open(f'{A}/factory.json'))['frames']
an = json.load(open(f'{A}/factory_anims.json'))
f12, f10 = ImageFont.truetype('arialbd.ttf', 13), ImageFont.truetype('arialbd.ttf', 10)


def frames(key):
    """[(frame, ms)] zoals Phaser het afspeelt (frameRate 1000 = 1 ms + de duur van elk frame)."""
    return [(f['frame'], 1 + f['duration']) for f in an[key]['frames']]


def step(key, ms=None, rate=1.0, times=1):
    """Een stukje: deze animatie zo lang (ms), of (zonder ms) tot hij klaar is (`times` keer)."""
    tl = frames(key)
    total = sum(d for _, d in tl) / rate
    return (key, tl, rate, ms if ms is not None else total * times)


def player(steps):
    total = sum(s[3] for s in steps)
    def at(t):
        t %= total
        for key, tl, rate, ms in steps:
            if t < ms:
                u = (t * rate) % sum(d for _, d in tl) if an[key]['repeat'] == -1 or ms > sum(d for _, d in tl) / rate else t * rate
                for k, d in tl:
                    if u < d: return k, key
                    u -= d
                return tl[-1][0], key
            t -= ms
        return steps[-1][1][-1][0], steps[-1][0]
    return at, total


# (naam, uitleg, stappen)
SHOW = [
    ('STAND / IDLE', 'bounce, blink, toe tap (SA3 script)', [step('fac_idle', times=2)]),
    ('LONG WAIT', 'after 6 s: lies down, "..."', [step('fac_wait'), step('fac_wait_loop', 2400)]),
    ('WALK', 'run 1 (up to 1.25 px/f)', [step('fac_run0', 3000, 0.75)]),
    ('WALK FAST', 'run 2 (up to 2.5)', [step('fac_run1', 3000, 1.5)]),
    ('JOG', 'run 3 (up to 4)', [step('fac_run2', 3000, 2.4)]),
    ('RUN', 'run 4 (up to 7)', [step('fac_run3', 3000, 4.1)]),
    ('TOP SPEED', 'run 5 (7 and up)', [step('fac_run4', 3000, 5.6)]),
    ('BRAKE', 'skid, then the skid-turn', [step('fac_brake_in'), step('fac_brake', 900), step('fac_skidturn'), step('fac_idle', 700)]),
    ('TOP-SPEED BRAKE', 'hand down, sparks', [step('fac_slide_in'), step('fac_slide', 1100), step('fac_skidturn'), step('fac_idle', 600)]),
    ('TURN', 'standing still: 2 frames', [step('fac_idle', 900), step('fac_turn'), step('fac_idle', 900)]),
    ('CROUCH', 'down, hold, stand up', [step('fac_crouch'), step('fac_crouch', 900), step('fac_crouch_up'), step('fac_idle', 700)]),
    ('LOOK UP', 'up, hold, back', [step('fac_lookup'), step('fac_lookup_loop', 1600), step('fac_lookup_back'), step('fac_idle', 600)]),
    ('SPIN DASH', 'charge, squeeze on each rev', [step('fac_dash', 300)] + [step('fac_dash_rev'), step('fac_dash', 260)] * 4 + [step('fac_roll', 700)]),
    ('ROLL', 'down while running', [step('fac_roll', 2000)]),
    ('JUMP', 'ball, legs out before landing', [step('fac_ball', 600), step('fac_uncurl_in'), step('fac_uncurl', 300), step('fac_idle', 600)]),
    ('SPRING', 'Advance 2 frames, SA3 timing', [step('fac_spring_in'), step('fac_spring', 700), step('fac_apex'), step('fac_fall', 900), step('fac_idle', 500)]),
    ('FALL', 'after the top of a spring jump', [step('fac_fall', 2400)]),
    ('PUSH', 'hands stay on the wall', [step('fac_push_in'), step('fac_push', 2400)]),
    ('EDGE (FACING)', 'teetering on the machine', [step('fac_edgef_in'), step('fac_edgef', 2400)]),
    ('EDGE (BACK)', 'back to the drop', [step('fac_edgeb_in'), step('fac_edgeb', 2400)]),
]

cw0 = max(js[f'{k}_0']['frame']['w'] for k in an if k.startswith('fac_') and f'{k}_0' in js)
ch0 = max(js[f'{k}_0']['frame']['h'] for k in an if k.startswith('fac_') and f'{k}_0' in js)
CW, CH, COLS = cw0 * SC + 24, ch0 * SC + 52, 7
cells = [(n, sub, *player(st)) for n, sub, st in SHOW]
LONG = max(total for *_, total in cells)
rows = (len(cells) + COLS - 1) // COLS
W, H = COLS * CW, rows * CH + 30
tmp = '.dashtmp/rec/_frames_factory'
shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
n = int(LONG / TICK)
for i in range(n):
    t = i * TICK
    im = Image.new('RGB', (W, H), (34, 38, 64)); d = ImageDraw.Draw(im)
    d.text((8, 8), 'SONIC IN THE FACTORY: every animation with its SA3 timing (frames and ticks from the SA3 decompilation)', fill=(255, 210, 58), font=f12)
    for j, (name, sub, at, total) in enumerate(cells):
        x0, y0 = (j % COLS) * CW, 30 + (j // COLS) * CH
        d.rectangle((x0 + 2, y0 + 2, x0 + CW - 3, y0 + CH - 3), fill=(46, 52, 86))
        key, anim = at(t)
        fr = js[key]['frame']
        spr = img.crop((fr['x'], fr['y'], fr['x'] + fr['w'], fr['y'] + fr['h'])).transpose(Image.FLIP_LEFT_RIGHT)
        spr = spr.resize((spr.width * SC, spr.height * SC), Image.NEAREST)
        floor = y0 + CH - 22
        d.line((x0 + 10, floor, x0 + CW - 11, floor), fill=(150, 150, 170), width=2)
        # (de cellen hebben 2 px rand onder de voeten; 1 px over de rand van de vloer, zoals in de game)
        im.paste(spr, (x0 + (CW - spr.width) // 2, floor - spr.height + (2 - 1) * SC), spr)
        d.text((x0 + 7, y0 + 5), name, fill=(255, 255, 255), font=f12)
        d.text((x0 + 7, y0 + 20), sub, fill=(150, 200, 255), font=f10)
        d.text((x0 + 7, y0 + CH - 17), anim, fill=(120, 130, 170), font=f10)
    im.save(f'{tmp}/{i:04d}.png')
os.makedirs('.dashtmp/rec', exist_ok=True)
gif, mp4 = '.dashtmp/rec/factory_sonic_overview.gif', '.dashtmp/rec/factory_sonic_overview.mp4'
subprocess.run([FF, '-y', '-loglevel', 'error', '-framerate', '60', '-i', f'{tmp}/%04d.png', '-vf',
                'fps=30,split[a][b];[a]palettegen=max_colors=255[p];[b][p]paletteuse=dither=none', gif], check=True)
subprocess.run([FF, '-y', '-loglevel', 'error', '-framerate', '60', '-i', f'{tmp}/%04d.png', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                '-crf', '16', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', mp4], check=True)
shutil.rmtree(tmp, ignore_errors=True)
print('overzicht', W, H, n, 'frames', round(LONG / 1000, 1), 's', round(os.path.getsize(gif) / 1e6, 1), 'MB')

# Overzicht-GIFs van sprite-animaties (alleen voor previews).
# python tools/anim_overview.py badniks <ids...>   -> .dashtmp/rec/badniks_overview.(gif|mp4)
# python tools/anim_overview.py chars <name>...      -> .dashtmp/rec/chars_overview.(gif|mp4)
import json, os, re, subprocess, sys, shutil
from PIL import Image, ImageDraw, ImageFont

A = 'src/assets'
FF = 'C:/ffmpeg/bin/ffmpeg.exe'
STEP = 40  # ms per GIF-frame
f12 = ImageFont.truetype('arialbd.ttf', 12)
f11 = ImageFont.truetype('arialbd.ttf', 11)


def fighters_meta():
    src = open('src/data/fighters.ts', encoding='utf-8').read()
    out = {}
    for m in re.finditer(r"^  (\w+):\s*\{ type: '\w+', id: '(\w+)', name: '([^']+)'[^\n]*", src, re.M):
        line = m.group(0)
        out[m.group(2)] = {'name': m.group(3), 'faces_right': 'facesRight: true' in line}
    return out


def timeline(frames, fps, durs):
    """[(frame_key, ms)]"""
    base = 1000 / fps
    return [(k, base + d) for k, d in zip(frames, durs)]


def frame_at(tl, t, loop):
    total = sum(ms for _, ms in tl)
    if loop:
        t %= total
    elif t >= total:
        return tl[-1][0]
    for k, ms in tl:
        if t < ms:
            return k
        t -= ms
    return tl[-1][0]


def crop(atlas_img, atlas_json, key):
    fr = atlas_json['frames'][key]['frame']
    return atlas_img.crop((fr['x'], fr['y'], fr['x'] + fr['w'], fr['y'] + fr['h']))


def render(cells, cols, cw, ch, total_ms, out_name, title):
    rows = (len(cells) + cols - 1) // cols
    W, H = cols * cw, rows * ch + 28
    tmp = f'.dashtmp/rec/_frames_{out_name}'
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp)
    n = total_ms // STEP
    for i in range(n):
        t = i * STEP
        img = Image.new('RGB', (W, H), (34, 38, 64))
        d = ImageDraw.Draw(img)
        d.text((8, 7), title, fill=(255, 210, 58), font=f12)
        for j, cell in enumerate(cells):
            x0, y0 = (j % cols) * cw, 28 + (j // cols) * ch
            d.rectangle((x0 + 2, y0 + 2, x0 + cw - 3, y0 + ch - 3), fill=(46, 52, 86))
            spr, label, sub = cell(t)
            img.paste(spr, (x0 + (cw - spr.width) // 2, y0 + ch - 18 - spr.height), spr)
            d.text((x0 + 6, y0 + 4), label, fill=(255, 255, 255), font=f11)
            if sub:
                d.text((x0 + 6, y0 + ch - 16), sub, fill=(150, 200, 255), font=f11)
        img.save(f'{tmp}/{i:04d}.png')
    gif, mp4 = f'.dashtmp/rec/{out_name}.gif', f'.dashtmp/rec/{out_name}.mp4'
    fps = 1000 // STEP
    subprocess.run([FF, '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', f'{tmp}/%04d.png',
                    '-vf', 'split[a][b];[a]palettegen=max_colors=255[p];[b][p]paletteuse=dither=none', gif], check=True)
    subprocess.run([FF, '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', f'{tmp}/%04d.png',
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', mp4], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    print(out_name, W, H, n, 'frames')


def badniks(ids):
    meta = fighters_meta()
    atlas_img = Image.open(f'{A}/badniks.png').convert('RGBA')
    atlas_json = json.load(open(f'{A}/badniks.json'))
    anims = json.load(open(f'{A}/badnik_anims.json'))
    SC = 2
    IDLE_MS, ATTACK_HOLD = 1600, 500
    cells = []
    cw = ch = 0
    for bid in ids:
        idle = timeline(anims[f'{bid}_idle'], 8, [0] * len(anims[f'{bid}_idle']))
        att = timeline(anims.get(f'{bid}_attack', anims[f'{bid}_idle']), 12, [0] * len(anims.get(f'{bid}_attack', anims[f'{bid}_idle'])))
        att_ms = sum(ms for _, ms in att)
        flip = meta.get(bid, {}).get('faces_right', False)
        fr0 = crop(atlas_img, atlas_json, idle[0][0])
        cw, ch = max(cw, fr0.width * SC + 20), max(ch, fr0.height * SC + 40)

        def cell(t, idle=idle, att=att, att_ms=att_ms, flip=flip, bid=bid):
            cyc = IDLE_MS + att_ms + ATTACK_HOLD
            tt = t % cyc
            if tt < IDLE_MS:
                k, sub = frame_at(idle, tt, True), 'idle'
            elif tt < IDLE_MS + att_ms + ATTACK_HOLD:
                k, sub = frame_at(att, tt - IDLE_MS, False), 'ATTACK'
            spr = crop(atlas_img, atlas_json, k)
            if flip:
                spr = spr.transpose(Image.FLIP_LEFT_RIGHT)
            spr = spr.resize((spr.width * SC, spr.height * SC), Image.NEAREST)
            return spr, f"{meta.get(bid, {}).get('name', bid)} ({bid})", sub
        cells.append(cell)
    render(cells, 7, max(cw, 150), ch, 3600, 'badniks_overview', 'NEW BADNIKS: idle, then attack (as they face in battle)')


def chars(names):
    meta = fighters_meta()
    SC = 2
    cells = []
    cw = ch = 0
    for name in names:
        img = Image.open(f'{A}/{name}.png').convert('RGBA')
        js = json.load(open(f'{A}/{name}.json'))
        an = json.load(open(f'{A}/{name}_anims.json'))
        for aname, a in an.items():
            keys = [f if isinstance(f, str) else f['frame'] for f in a['frames']]
            durs = [0 if isinstance(f, str) else f['duration'] for f in a['frames']]
            tl = timeline(keys, a['frameRate'], durs)
            loop = a['repeat'] == -1
            tot = sum(ms for _, ms in tl)
            fr0 = crop(img, js, keys[0])
            cw, ch = max(cw, fr0.width * SC + 20), max(ch, fr0.height * SC + 40)

            def cell(t, tl=tl, loop=loop, tot=tot, img=img, js=js, name=name, aname=aname):
                tt = t if loop else t % (tot + 700)
                spr = crop(img, js, frame_at(tl, tt, loop))
                spr = spr.resize((spr.width * SC, spr.height * SC), Image.NEAREST)
                return spr, f"{meta.get(name, {}).get('name', name)}", aname
            cells.append(cell)
    render(cells, 8, max(cw, 130), ch, 4000, 'chars_overview', 'ZONE BOSSES + ROUGE: every animation (loops / replays)')


if __name__ == '__main__':
    os.makedirs('.dashtmp/rec', exist_ok=True)
    (badniks if sys.argv[1] == 'badniks' else chars)(sys.argv[2:])

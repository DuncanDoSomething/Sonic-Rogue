"""Overzicht-GIF van opgenomen moves (tools/record_moves.mjs): een raster waarin elke move in een lus speelt.

Omgeving: COLS (kolommen), ZOOM (2 = dubbel zo groot) en CROP=x,y,breedte,hoogte (uitsnede in spelpixels).
Gebruik: python tools/moves_overview.py <map met mp4's> <uit zonder extensie> "<titel>" "<bestand>|<naam>|<regel>[|<start s>]" ...
"""
import os, shutil, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

src, out, title, *cells = sys.argv[1:]
FF = 'C:/ffmpeg/bin/ffmpeg.exe'
FPS, COLS = 20, int(os.environ.get('COLS', 3))
# uitsnede in spelpixels: het veld, zonder het tekstvak onderin
X0, Y0, CW, CH = map(int, os.environ.get('CROP', '0,0,480,216').split(','))
ZOOM = int(os.environ.get('ZOOM', 1))
HEAD, TOP = 30, 30
big, small = ImageFont.truetype('arialbd.ttf', 15), ImageFont.truetype('arial.ttf', 12)
tmp = out + '_tmp'
shutil.rmtree(tmp, ignore_errors=True)
clips = []
for i, c in enumerate(cells):
    f, name, line, *start = c.split('|')
    d = f'{tmp}/{i}'
    os.makedirs(d)
    subprocess.run([FF, '-y', '-loglevel', 'error', '-ss', start[0] if start else '0', '-i', f'{src}/{f}.mp4',
                    '-vf', f'fps={FPS},scale=480:270:flags=neighbor,crop={CW}:{CH}:{X0}:{Y0},scale={CW * ZOOM}:{CH * ZOOM}:flags=neighbor', f'{d}/%04d.png'], check=True)
    clips.append((name, line, [f'{d}/{n}' for n in sorted(os.listdir(d))]))
total = max(len(c[2]) for c in clips)
CW, CH = CW * ZOOM, CH * ZOOM
rows = (len(clips) + COLS - 1) // COLS
W, H = COLS * CW + (COLS + 1) * 6, TOP + rows * (CH + HEAD + 6) + 6
os.makedirs(f'{tmp}/all')
for t in range(total):
    im = Image.new('RGB', (W, H), (18, 22, 48))
    d = ImageDraw.Draw(im)
    d.text((10, 6), title, fill=(255, 210, 58), font=big)
    for i, (name, line, frames) in enumerate(clips):
        x, y = 6 + (i % COLS) * (CW + 6), TOP + (i // COLS) * (CH + HEAD + 6)
        d.rectangle((x, y, x + CW - 1, y + HEAD - 1), fill=(26, 58, 160))
        d.text((x + 8, y + 1), name, fill=(255, 255, 255), font=big)
        d.text((x + 8, y + 16), line, fill=(154, 216, 255), font=small)
        im.paste(Image.open(frames[t % len(frames)]), (x, y + HEAD))
    im.save(f'{tmp}/all/{t:04d}.png')
for ext, args in (('gif', ['-vf', 'split[a][b];[a]palettegen=max_colors=255:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle']),
                  ('mp4', ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2'])):
    subprocess.run([FF, '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{tmp}/all/%04d.png', *args, f'{out}.{ext}'], check=True)
shutil.copy(f'{tmp}/all/{min(total - 1, 16):04d}.png', out + '_frame.png')
shutil.rmtree(tmp, ignore_errors=True)
print(W, H, total, 'frames', *(f'{ext}: {os.path.getsize(out + "." + ext) / 1e6:.1f} MB' for ext in ('gif', 'mp4')))

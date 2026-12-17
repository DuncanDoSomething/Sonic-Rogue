"""Plakt de opnames van tools/record_badniks.mjs aan elkaar.

  python tools/badnik_videos.py overview <map> <uit.mp4>          alle aanvallen, 9 tegelijk met naam, elke pagina twee keer
  python tools/badnik_videos.py compare <oud> <nieuw> <uit.mp4>   oud links en nieuw rechts, elke aanval twee keer
"""
import glob, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FF, FPS = 'C:/ffmpeg/bin/ffmpeg.exe', 30
FONT = lambda n: ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', n)
ROOT = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'fighters.ts')
SRC = open(ROOT, encoding='utf-8').read()
NAME = dict(re.findall(r"id: '(\w+)', name: '([^']+)', atlas", SRC))
MOVE = {m: n for m, n in re.findall(r"^  (\w+):\s*\{ id: '\1'.*? name: '([^']+)', power", SRC, re.M)}


def frames(path, w, h):
    raw = subprocess.run([FF, '-loglevel', 'error', '-i', path, '-vf', f'fps={FPS},crop=960:452:0:0,scale={w}:{h}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)


def title(f):
    b, m = os.path.splitext(os.path.basename(f))[0].split('_', 1)
    return f'{NAME.get(b, b)}: {"Big bomb" if m == "bombBlast" else MOVE.get(m, m)}'


def writer(out, w, h):
    return subprocess.Popen([FF, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-an', '-c:v', 'libx264', '-crf', '21', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)


def label(canvas, x, y, w, h, t, size, fill=(255, 225, 80)):
    im = Image.new('RGB', (w, h), (16, 20, 52))
    ImageDraw.Draw(im).text((8, (h - size) // 2 - 1), t, font=FONT(size), fill=fill)
    canvas[y:y + h, x:x + w] = np.array(im)


mode, args = sys.argv[1], sys.argv[2:]
if mode == 'cut':
    # (aangeroepen door record_badniks.mjs) knipt één opname in losse aanvallen, op de blokjes onderin beeld
    src, out, *names = args
    raw = subprocess.run([FF, '-loglevel', 'error', '-i', src, '-vf', 'fps=25,crop=140:20:0:520,scale=7:1:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    bits = np.frombuffer(raw, np.uint8).reshape(-1, 7) > 128
    codes = np.where(bits[:, 0], (bits[:, 1:] * (1 << np.arange(6))).sum(axis=1), 0)
    for i, n in enumerate(names):
        at = np.nonzero(codes == i + 1)[0]
        if not len(at):
            print('GEEN BEELD', n)
            continue
        subprocess.run([FF, '-y', '-loglevel', 'error', '-ss', f'{at[0] / 25:.3f}', '-t', f'{(at[-1] - at[0] + 1) / 25:.3f}', '-i', src, '-an', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', os.path.join(out, n + '.mp4')])
    sys.exit()
if mode == 'overview':
    src, out = args
    cw, ch, lh, cols = 480, 226, 24, 3
    files = sorted(glob.glob(src + '/*.mp4'), key=title)
    p = writer(out, cw * cols, (ch + lh) * cols)
    for k in range(0, len(files), 9):
        part = files[k:k + 9]
        clips = [frames(f, cw, ch) for f in part]
        canvas = np.zeros(((ch + lh) * cols, cw * cols, 3), np.uint8)
        for i, f in enumerate(part):
            label(canvas, (i % cols) * cw, (i // cols) * (ch + lh), cw, lh, title(f), 16)
        for t in list(range(max(map(len, clips)))) * 2:
            for i, c in enumerate(clips):
                x, y = (i % cols) * cw, (i // cols) * (ch + lh) + lh
                canvas[y:y + ch, x:x + cw] = c[min(t, len(c) - 1)]
            p.stdin.write(canvas.tobytes())
else:
    old, new, out = args
    cw, ch, lh = 680, 320, 34
    p = writer(out, cw * 2 + 4, ch + lh)
    for f in sorted(glob.glob(old + '/*.mp4'), key=title):
        a, b = frames(f, cw, ch), frames(os.path.join(new, os.path.basename(f)), cw, ch)
        canvas = np.zeros((ch + lh, cw * 2 + 4, 3), np.uint8)
        label(canvas, 0, 0, cw, lh, 'OUD   ' + title(f), 20, (170, 180, 210))
        label(canvas, cw + 4, 0, cw, lh, 'NIEUW   ' + title(f), 20)
        n = max(len(a), len(b)) + 8
        for t in list(range(n)) * 2:
            canvas[lh:, :cw] = a[min(t, len(a) - 1)]
            canvas[lh:, cw + 4:] = b[min(t, len(b) - 1)]
            p.stdin.write(canvas.tobytes())
p.stdin.close()
p.wait()
print(out, round(os.path.getsize(out) / 1e6, 1), 'MB')

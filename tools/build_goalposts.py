"""Goal post-borden voor de HUD (links van je HP-box), zoals het einde van een act in Sonic 1/Advance.

Het portret vult het bord (assets/menu/portrait_<id>.png) op een vlak in de kleur van het character.
Shadow: zijn buste uit officiele Sonic Battle-art, omgezet naar pixels (tools/goalpost/shadow_bust.png), op een rood
vlak met een schuine streep (zijn eigen kleur is te donker voor zijn zwarte vacht).
Extra borden: Eggman (KO: rood gezicht op donker) en per character het peace-handje op zijn eigen vlak (gewonnen).
Het Eggman-gezicht en het handje komen uit de Sonic Advance-goal post (tools/goalpost/sa1_sign_*.png).
Silver: zijn portret komt uit het bord dat tools/build_silver.py neerzet; hier krijgt het dezelfde rand als de rest
(dus na build_silver.py dit script nog een keer draaien).

Het bord heeft ronde hoeken (Duncan koos optie C uit de mock-ups, 18 dec 2026). Elke hoek is een rij-profiel (CORNER):
per rij vanaf de bovenkant hoeveel pixels er links leeg blijven, dezelfde bocht naar beneden. De ringen erbinnen
(zwarte rand, twee glansrandjes, zwart lijntje) volgen de bocht vanzelf: hoe ver een pixel van de buitenkant zit, in
rechte stapjes. Zo blijft elke ring 1 pixel dik, ook in de bocht. Met CORNER = [0] krijg je het oude, vierkante bord.

Maakt in src/assets/menu: goal_<id>.png, goal_<id>_win.png, goal_egg.png, goal_back.png (elk ook _mid = half gedraaid)
en goal_thin.png.
    python tools/build_goalposts.py
"""
from collections import deque
from PIL import Image, ImageDraw

MENU = 'src/assets/menu/'
SRC = 'tools/goalpost/'
PW, PH, POLE = 54, 42, 14
IW, IH = PW - 8, PH - 8          # binnenkant van het bord (46x34)
HEROES = {
    'sonic': (0x1a4ad8, 0x0a1a6a), 'tails': (0xf09a1a, 0x7a4000), 'knuckles': (0xe8443a, 0x7a1020),
    'amy': (0xff6fb5, 0x8a1a50), 'cream': (0xc8803a, 0x7a4a10),
}
CORNER = [7, 4, 3, 2, 1, 1, 1, 0]
BLACK = (0, 0, 0, 255)
LIGHT = [(250, 250, 250, 255), (215, 215, 215, 255)]
DARK = [(90, 90, 90, 255), (120, 120, 120, 255)]


def rgb(h):
    return ((h >> 16) & 255, (h >> 8) & 255, h & 255)


def depths():
    """Per pixel van het bord: 0 = buitenrand, 1 en 2 = glans, 3 = zwart lijntje, 4+ = portret; -1 = leeg (de hoek)."""
    def inset(y):
        return CORNER[y] if y < len(CORNER) else 0

    inside = [[min(x, PW - 1 - x) >= inset(min(y, PH - 1 - y)) for x in range(PW)] for y in range(PH)]
    # afstand tot de buitenkant in rechte stapjes (de rand van het plaatje telt ook als buiten)
    dist = [[10 ** 6] * PW for _ in range(PH)]
    q = deque()
    for y in range(PH):
        for x in range(PW):
            if not inside[y][x]:
                dist[y][x] = 0
                q.append((x, y))
            elif x in (0, PW - 1) or y in (0, PH - 1):
                dist[y][x] = 1
                q.append((x, y))
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < PW and 0 <= ny < PH and dist[ny][nx] > dist[y][x] + 1:
                dist[ny][nx] = dist[y][x] + 1
                q.append((nx, ny))
    return [[dist[y][x] - 1 if inside[y][x] else -1 for x in range(PW)] for y in range(PH)]


DEPTH = depths()


def frame(inner):
    """Het bord met rand, boutje en paal; `inner` (46x34) komt erin, de hoeken van het portret gaan mee in de bocht."""
    W, H = PW, PH + POLE + 3
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    top = 3
    d.rectangle([W // 2 - 4, 0, W // 2 + 3, top], fill=BLACK)
    d.rectangle([W // 2 - 3, 1, W // 2 + 2, top], fill=(200, 200, 200, 255))
    d.line([W // 2 - 3, 1, W // 2 + 2, 1], fill=(255, 255, 255, 255))
    px = W // 2 - 2
    d.rectangle([px - 1, top + PH - 2, px + 4, H - 1], fill=BLACK)
    for i, c in enumerate([(150, 150, 150), (235, 235, 235), (190, 190, 190), (110, 110, 110)]):
        d.line([px + i, top + PH - 2, px + i, H - 2], fill=c + (255,))
    p, q = im.load(), inner.load()
    for y in range(PH):
        for x in range(PW):
            k = DEPTH[y][x]
            if k < 0:
                continue
            if k in (0, 3):
                p[x, top + y] = BLACK
            elif k in (1, 2):
                # licht aan de kant van boven en links, donker rechts en onder (gelijk = donker)
                light = min(y, x) < min(PH - 1 - y, PW - 1 - x)
                p[x, top + y] = (LIGHT if light else DARK)[k - 1]
            else:
                p[x, top + y] = q[x - 4, y - 4]
    return im


def squash(im, w):
    """Half gedraaid: het bord smaller, de paal blijft staan."""
    W, H = im.size
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    t = im.crop((0, 0, W, 3 + PH)).resize((w, 3 + PH), Image.NEAREST)
    out.alpha_composite(t, ((W - w) // 2, 0))
    out.alpha_composite(im.crop((0, 3 + PH, W, H)), (0, 3 + PH))
    return out


def gradient(a, b):
    bg = Image.new('RGBA', (IW, IH))
    d = ImageDraw.Draw(bg)
    for y in range(IH):
        t = y / (IH - 1)
        d.line([0, y, IW, y], fill=tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3)) + (255,))
    return bg


def with_portrait(bg, hero):
    por = Image.open(f'{MENU}portrait_{hero}.png').convert('RGBA')
    x = IW - por.width + 3 if por.width > IW - 6 else (IW - por.width) // 2 + 3
    bg.alpha_composite(por, (x, IH - por.height + 4))
    return bg


def centered(img, box, bgcol):
    bg = Image.new('RGBA', (IW, IH), bgcol)
    part = img.crop(box)
    bg.alpha_composite(part, ((IW - part.width) // 2, (IH - part.height) // 2))
    return bg


def save(name, inner):
    f = frame(inner)
    f.save(f'{MENU}goal_{name}.png')
    squash(f, 30).save(f'{MENU}goal_{name}_mid.png')
    return f


def hero_bg(hero):
    if hero == 'shadow':
        sh = gradient((0x9a, 0x14, 0x24), (0x14, 0x0c, 0x18))
        ImageDraw.Draw(sh).polygon([(30, 0), (38, 0), (14, IH), (6, IH)], fill=(0xe8, 0x30, 0x30, 90))
        return sh
    a, b = HEROES[hero]
    return gradient(rgb(a), rgb(b))


def mid(bg, im):
    bg.alpha_composite(im, ((IW - im.width) // 2, (IH - im.height) // 2))
    return bg


hand = Image.open(f'{SRC}peace_hand.png').convert('RGBA')
for hero in [*HEROES, 'shadow']:
    if hero == 'shadow':
        bust = Image.open(f'{SRC}shadow_bust.png').convert('RGBA')
        inner = hero_bg(hero)
        inner.alpha_composite(bust, (IW - bust.width + 3, IH - bust.height + 12))
        save(hero, inner)
    else:
        save(hero, with_portrait(hero_bg(hero), hero))
    # gewonnen: het peace-handje op het vlak van het character
    save(f'{hero}_win', mid(hero_bg(hero), hand))

# Silver: zijn portret uit het bord van tools/build_silver.py, in de rand van de rest (twee keer draaien geeft hetzelfde:
# de hoekjes die nu rand zijn, worden weer rand); gewonnen: het handje op zijn blauwgroen
silver = Image.open(f'{MENU}goal_silver.png').convert('RGBA').crop((4, 7, 4 + IW, 7 + IH))
save('silver', silver)
save('silver_win', mid(gradient((24, 164, 160), (12, 80, 78)), hand))

# KO: Eggman, rood gezicht op een donker vlak
face = Image.open(f'{SRC}eggman_face.png').convert('RGBA')
p = face.load()
for x in range(face.width):
    for y in range(face.height):
        r, g, b, al = p[x, y]
        if al:
            t = r / 255
            p[x, y] = (int(60 * (1 - t) + 255 * t), int(8 * (1 - t) + 70 * t), int(8 * (1 - t) + 40 * t), 255)
save('egg', mid(gradient((0x30, 0x30, 0x38), (0x08, 0x08, 0x10)), face))

# de achterkant: grijs met een lijntje dat de bocht van de rand volgt
back = Image.new('RGBA', (IW, IH), (150, 150, 150, 255))
bp = back.load()
for y in range(IH):
    for x in range(IW):
        if DEPTH[y + 4][x + 4] == 6:
            bp[x, y] = (120, 120, 120, 255)
save('back', back)
squash(frame(back), 6).save(f'{MENU}goal_thin.png')
print('ok')

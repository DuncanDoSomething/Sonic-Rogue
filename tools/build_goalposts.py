"""Goal post-borden voor de HUD (links van je HP-box), zoals het einde van een act in Sonic 1/Advance.

Het portret vult het bord (assets/menu/portrait_<id>.png) op een vlak in de kleur van het character.
Shadow: zijn buste uit officiele Sonic Battle-art, omgezet naar pixels (tools/goalpost/shadow_bust.png), op een rood
vlak met een schuine streep (zijn eigen kleur is te donker voor zijn zwarte vacht).
Extra borden: Eggman (KO: rood gezicht op donker) en per character het peace-handje op zijn eigen vlak (gewonnen).
Het Eggman-gezicht en het handje komen uit de Sonic Advance-goal post (tools/goalpost/sa1_sign_*.png).

Maakt in src/assets/menu: goal_<id>.png, goal_<id>_win.png, goal_egg.png, goal_back.png (elk ook _mid = half gedraaid)
en goal_thin.png.
    python tools/build_goalposts.py
"""
from PIL import Image, ImageDraw

MENU = 'src/assets/menu/'
SRC = 'tools/goalpost/'
PW, PH, POLE = 54, 42, 14
IW, IH = PW - 8, PH - 8          # binnenkant van het bord (46x34)
HEROES = {
    'sonic': (0x1a4ad8, 0x0a1a6a), 'tails': (0xf09a1a, 0x7a4000), 'knuckles': (0xe8443a, 0x7a1020),
    'amy': (0xff6fb5, 0x8a1a50), 'cream': (0xc8803a, 0x7a4a10),
}


def rgb(h):
    return ((h >> 16) & 255, (h >> 8) & 255, h & 255)


def frame(inner):
    """Het bord met rand, boutje en paal; `inner` (46x34) komt erin."""
    W, H = PW, PH + POLE + 3
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    top = 3
    d.rectangle([W // 2 - 4, 0, W // 2 + 3, top], fill=(0, 0, 0, 255))
    d.rectangle([W // 2 - 3, 1, W // 2 + 2, top], fill=(200, 200, 200, 255))
    d.line([W // 2 - 3, 1, W // 2 + 2, 1], fill=(255, 255, 255, 255))
    px = W // 2 - 2
    d.rectangle([px - 1, top + PH - 2, px + 4, H - 1], fill=(0, 0, 0, 255))
    for i, c in enumerate([(150, 150, 150), (235, 235, 235), (190, 190, 190), (110, 110, 110)]):
        d.line([px + i, top + PH - 2, px + i, H - 2], fill=c + (255,))
    d.rectangle([0, top, W - 1, top + PH - 1], fill=(0, 0, 0, 255))
    d.rectangle([1, top + 1, W - 2, top + PH - 2], fill=(170, 170, 170, 255))
    d.line([1, top + 1, W - 2, top + 1], fill=(250, 250, 250, 255))
    d.line([1, top + 1, 1, top + PH - 2], fill=(250, 250, 250, 255))
    d.line([2, top + 2, W - 3, top + 2], fill=(215, 215, 215, 255))
    d.line([2, top + 2, 2, top + PH - 3], fill=(215, 215, 215, 255))
    d.line([1, top + PH - 2, W - 2, top + PH - 2], fill=(90, 90, 90, 255))
    d.line([W - 2, top + 1, W - 2, top + PH - 2], fill=(90, 90, 90, 255))
    d.line([2, top + PH - 3, W - 3, top + PH - 3], fill=(120, 120, 120, 255))
    d.line([W - 3, top + 2, W - 3, top + PH - 3], fill=(120, 120, 120, 255))
    d.rectangle([3, top + 3, W - 4, top + PH - 4], fill=(0, 0, 0, 255))
    im.alpha_composite(inner, (4, top + 4))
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

back = Image.new('RGBA', (IW, IH), (150, 150, 150, 255))
ImageDraw.Draw(back).rectangle([2, 2, IW - 3, IH - 3], outline=(120, 120, 120, 255))
save('back', back)
squash(frame(back), 6).save(f'{MENU}goal_thin.png')
print('ok')

# -*- coding: utf-8 -*-
"""De plaatjes van de wiki: een paar bladen met sprites (PNG) en wiki/img/sprites.json met waar alles staat.

Bron: de atlassen van de game zelf (src/assets), en wat alleen de game kan tekenen (node tools/wiki_capture.mjs, in node_modules/.cache/wiki).
Gebruik: node tools/wiki_capture.mjs && python tools/build_wiki_art.py
Maakt:   wiki/img/*.png en wiki/img/sprites.json. 1 pixel = 1 GBA-pixel, de wiki maakt ze zelf groter.

Een nieuwe move heeft een pose nodig: zet hem in POSE. tests/wiki.test.ts zegt het als er een plaatje mist.
"""
import glob, json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A, M = os.path.join(ROOT, 'src/assets') + '/', os.path.join(ROOT, 'src/assets/menu') + '/'
SHOTS, OUT = os.path.join(ROOT, 'node_modules/.cache/wiki') + '/', os.path.join(ROOT, 'wiki/img') + '/'

# Een pose per move: (animatie, plek in de animatie van 0 tot 1). Meer dan een laag kan ook, dan met een verschuiving erbij.
POSE = {
    'sonic': {
        'spinAttack': [('sonic_windmill', .5)], 'quickStep': [('sonic_dashto', .5)], 'bounceAttack': [('sfx_bounce', .5), ('sonic_balldown', .5)],
        'homingAttack': [('sfx_airburst', .5), ('sonic_ball', .5)], 'homingChain': [('sonic_ballet', .5)], 'homingMark': [('sonic_rocket', .5)], 'blueTornado': [('sup_tornado', .5)],
        'spinDash': [('sonic_topkick', .5)], 'mirageDash': [('sonic_kick', .5)], 'sonicWind': [('sfx_gust', .5), ('sonic_windspin', .5)], 'batonDash': [('sonic_eagle', .5)],
        'lightSpeed': [('sonicss_charge', .5)], 'superSonic': [('sonicss_fist', .5)], 'superTempo': [('sonic_flare', .5)]},
    'tails': {
        'spinAttack': [('tails_jab', .5)], 'twinTails': [('tails_typhoon', .5)], 'spareBattery': [('tails_flick', .5)],
        'copterDive': [('tails_dive', .5)], 'copterDrill': [('tails_tornado', .5)], 'airLift': [('tails_carry', .5)],
        'glovePunch': [('tails_swing', .5)], 'dummyRing': [('tails_cheer', .5)], 'powerGlove': [('tails_summon', .5)], 'magicHand': [('tfx_handflick', .5)],
        'thunderShoot': [('tails_airfire', .5)], 'thunderCannon': [('tails_gunfire', .5)], 'thunderField': [('tails_call', .5)]},
    'knuckles': {
        'spinAttack': [('knx_straight', .5)], 'oneTwo': [('knx_double', .5)], 'ironJab': [('knx_upper', .5)],
        'guard': [('knx_guard', .5)], 'tagGuard': [('knx_turn', .5)], 'spikeGuard': [('knx_enrage', .5)], 'teamGuard': [('kfx_rock', .5)],
        'drillPunch': [('knx_firefist', .5)], 'megatonHook': [('knx_whirl', .5)], 'deepImpact': [('knx_deepa', .5)], 'treasureDig': [('knx_drill', .5)],
        'maximumHeat': [('heavypunch', .5)], 'sharedHeat': [('knx_charge', .5)], 'instantHeat': [('knx_fireglide', .5)]},
    'amy': {
        'spinAttack': [('amy_straight', .5)], 'heartThrob': [('amy_blowkiss', .5)], 'luckyCard': [('amy_hooray', .5)],
        'hammerSmash': [('amy_dunk', .5)], 'cheerHammer': [('amy_juggle', .5)], 'roseBarrage': [('amy_airslam', .5)], 'heavyHammer': [('amy_biglift', .5)],
        'hammerTwirl': [('amy_spinloop', .5)], 'hammerStorm': [('amy_riser', .5)], 'teamTwirl': [('amy_pirouette', .5)], 'dizzyTwirl': [('amy_airturn', .5)], 'risingTwirl': [('amy_upswing', .5)],
        'tornadoHammer': [('afx_tornado', .5)], 'roseTyphoon': [('afx_airtornado', .5)], 'allIn': [('amy_bigspin', .5)]},
    'cream': {
        'spinAttack': [('crm_salom', .5)], 'earWhip': [('crm_ballet', .5)], 'flowerToss': [('crm_hop', .5)],
        'cheeseAttack': [('sbfx_chaocannon', .5)], 'cheeseMissile': [('chz_cometin', .5)], 'lullaby': [('crm_heal', .5)],
        'chaoSwarm': [('chao_red', .5, -17, 5), ('chao_blue', .5, 17, 5), ('chao_pink', .5, 0, -8)],
        'chaoCheer': [('crm_summon', .5)], 'braveCheer': [('crm_emerald', .5)], 'bigHug': [('crm_umbrella', .5)], 'pepRally': [('crm_happy', .5)],
        'chaoAttack': [('victory', .5)], 'chaoArmy': [('chz_tornado', .5)], 'guardianChao': [('omo_burst', .5)]},
    'shadow': {
        'spinAttack': [('shd_chop', .5)], 'chaosDrain': [('shd_cast', .5)], 'chaosUpper': [('shd_upper', .5)],
        'chaosBoost': [('shd_gather', .5)], 'bloodChaos': [('shd_front', .5)], 'sharedChaos': [('shd_armsup', .5)], 'chaosFocus': [('shd_crouch', .5)],
        'chaosControl': [('tpin', .5)], 'chaosRift': [('sdx_magic', .5)], 'chaosSnap': [('shd_magic', .5)], 'chaosLance': [('sh_spear', .5)],
        'superBarrage': [('shadowss_throw', .5)], 'superShadow': [('shadowss_idle', .5)], 'chaosRampage': [('sdx_burst', .5)]},
    'silver': {
        'spinAttack': [('slv_flipkick', .5)], 'teleportDash': [('slv_punch', .5)], 'psychicKnife': [('slv_dashair', .5)],
        'grabAll': [('slv_sweep', .5)], 'psychoshock': [('svx_sphere', .5)], 'scrapMagnet': [('slv_gather', .5)], 'stormFront': [('svx_tornado', .5)],
        'psychoSmash': [('slv_axe', .5)], 'holdSmash': [('slv_airthrow', .5)], 'noUse': [('silver_guard', .5)], 'debrisStorm': [('slv_jump', .5)],
        'meteorSmash': [('slv_focus', .5)], 'grandMeteor': [('dbr_meteor', .5)], 'espSilver': [('silveresp_pose', .5)]},
}
SECRET = ('shadow', 'silver')               # deze helden krijgen ook een donkere omtrek ("wie is dat?")
POSE_MAX = 60                               # een pose past in een vakje van 60 x 60


# ---------------------------------------------------------------- knippen uit de atlassen van de game
def load(path): return Image.open(path).convert('RGBA')
def trim(im): return im.crop(im.getbbox()) if im.getbbox() else im
def mirror(im): return im.transpose(Image.FLIP_LEFT_RIGHT)


_atlas = {}
def atlas(name):
    if name not in _atlas:
        d = json.load(open(A + name + '.json'))
        fs = d.get('frames') or d['textures'][0]['frames']
        _atlas[name] = load(A + name + '.png'), {f['filename']: f for f in fs} if isinstance(fs, list) else fs
    return _atlas[name]


def frame(name, key, pivot=(.5, 1)):
    """Een plaatje, en waar zijn linkerbovenhoek staat ten opzichte van zijn draaipunt (net als in Phaser)."""
    img, frames = atlas(name); f = frames[key]; r = f['frame']
    size, at, p = f.get('sourceSize') or r, f.get('spriteSourceSize') or dict(x=0, y=0), f.get('pivot') or f.get('anchor') or dict(x=pivot[0], y=pivot[1])
    return img.crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h'])), at['x'] - p['x'] * size['w'], at['y'] - p['y'] * size['h']


def strip(ims, flip=False):
    """Plaatjes [(plaatje, x, y, ms)] in even grote vakken naast elkaar, zodat ze op hun plek blijven staan: (strip, animatie)."""
    ims = [(im, int(round(x)), int(round(y)), ms) for im, x, y, ms in ims]
    x0, y0 = min(x for _, x, _, _ in ims), min(y for _, _, y, _ in ims)
    x1, y1 = max(x + im.width for im, x, _, _ in ims), max(y + im.height for im, _, y, _ in ims)
    cells = []
    for im, x, y, _ in ims:
        c = Image.new('RGBA', (x1 - x0, y1 - y0)); c.paste(im, (x - x0, y - y0), im); cells.append(mirror(c) if flip else c)
    box = [c.getbbox() for c in cells]; b = (min(q[0] for q in box), min(q[1] for q in box), max(q[2] for q in box), max(q[3] for q in box))
    w, h = b[2] - b[0], b[3] - b[1]; s = Image.new('RGBA', (w * len(cells), h))
    for i, c in enumerate(cells): s.paste(c.crop(b), (i * w, 0))
    return s, dict(n=len(cells), fw=w, d=[int(round(q[3])) for q in ims])


def anim(name, key, flip=False):
    """Een animatie uit <name>_anims.json."""
    v = json.load(open(A + name + '_anims.json'))[key]; ms = 1000 / (v.get('frameRate') or 8)
    return strip([frame(name, f['frame'] if isinstance(f, dict) else f) + ((f.get('duration') if isinstance(f, dict) else None) or ms,) for f in v['frames']], flip)


# ---------------------------------------------------------------- een blad maken
sprites = {}
def sheet(name, items, width):
    """items = {naam: plaatje of (strip, animatie)}. De hoogste eerst, in rijen, met 2 pixels ertussen."""
    items = {k: v if isinstance(v, tuple) else (v, {}) for k, v in items.items()}
    at, x, y, row = {}, 0, 0, 0
    for k in sorted(items, key=lambda k: (-items[k][0].height, k)):
        im = items[k][0]
        if x + im.width > width: x, y, row = 0, y + row + 2, 0
        at[k] = x, y; x += im.width + 2; row = max(row, im.height)
    big = Image.new('RGBA', (width, y + row)); sprites[name] = dict(_=dict(w=width, h=y + row))
    for k, (x, y) in at.items():
        im, info = items[k]; big.paste(im, (x, y)); sprites[name][k] = dict(x=x, y=y, w=im.width, h=im.height, **info)
    big.save(OUT + name + '.png', optimize=True)
    print('%-8s %4d x %-4d %3d plaatjes %4d KB' % (name, big.width, big.height, len(items), os.path.getsize(OUT + name + '.png') // 1024))


def main():
    os.makedirs(OUT, exist_ok=True)

    # 1. kleine iconen: relics, types, traits, hoofden en emeralds
    icons = {os.path.basename(p)[:-4]: trim(load(p)) for p in glob.glob(SHOTS + 'icon/*.png')}
    icons['shard'] = trim(frame('bg/emeralds', 'emerald_green_0')[0])
    for t in ('speed', 'fly', 'power', 'chaos'): icons['type_' + t] = load(M + 'type_%s.png' % t)
    for p in glob.glob(M + 'trait_*.png'): icons[os.path.basename(p)[:-4]] = load(p)
    for h in ('sonic', 'tails', 'knuckles', 'amy', 'cream', 'shadow', 'silver', 'eggman', 'rouge', 'gamma', 'chaos0', 'emerl'): icons['head_' + h] = trim(frame('ui/ui', 'head_' + h)[0])
    for c in ('red', 'blue', 'yellow', 'green', 'white', 'cyan', 'purple'): icons['em_' + c] = trim(frame('bg/emeralds', 'emerald_%s_0' % c)[0])
    ring = Image.new('RGBA', (64, 16))
    for i in range(4): ring.paste(load(SHOTS + 'icon/ui__ring_%d.png' % i), (i * 16, 0))
    icons['ring'] = ring, dict(n=4, fw=16, d=[120] * 4)
    sheet('icons', icons, 512)

    # 2. een pose per move
    anims = {}
    for p in sorted(glob.glob(A + '*_anims.json')):
        name = os.path.basename(p)[:-11]; d = json.load(open(p))
        if not isinstance(d, dict) or not os.path.exists(A + name + '.json'): continue
        for k, v in d.items():
            if isinstance(v, dict) and 'frames' in v: anims.setdefault(k, []).append((name, v['frames']))
    moves = {}
    for hero, poses in POSE.items():
        for move, layers in poses.items():
            c = Image.new('RGBA', (220, 220))
            for key, at, *shift in layers:
                name, fs = next((q for q in anims[key] if q[0] == hero), anims[key][0]); f = fs[min(len(fs) - 1, int(at * len(fs)))]
                im = mirror(frame(name, f['frame'] if isinstance(f, dict) else f)[0]); dx, dy = shift or (0, 0)
                c.paste(im, (110 - im.width // 2 + dx, 110 - im.height // 2 + dy), im)
            im = trim(c); k = min(POSE_MAX / im.width, POSE_MAX / im.height)
            if k < .62: im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)        # (de grote meteoor)
            elif k < 1:                                                                               # een beetje te groot: het midden
                x, y, r = im.width // 2, im.height // 2, POSE_MAX // 2
                im = trim(im.crop((max(0, x - r), max(0, y - r), min(im.width, x + r), min(im.height, y + r))))
            moves[hero + '.' + move if move == 'spinAttack' else move] = im
    sheet('moves', moves, 640)

    # 3. de helden groot: van het keuzescherm, hun cut-in en portret; plus Eggman, Tails en het raadsel van de eindbaas
    big = {}
    for h in POSE:
        big['art_' + h], big['por_' + h] = trim(load(M + 'cs_art_%s.png' % h)), trim(load(M + 'portrait_%s.png' % h))
        big['cut_' + h] = trim(load(A + 'cutin/%s.png' % ('shadowbase' if h == 'shadow' else h)))
    for h in SECRET:
        for kind in ('art', 'cut', 'por'):
            im = big[kind + '_' + h]; dark = Image.new('RGBA', im.size, (12, 14, 24, 255))
            dark.putalpha(im.split()[3].point(lambda v: 255 if v > 90 else 0)); big[kind + '_' + h + '_x'] = dark
    for k in ('talk_tails_happy', 'talk_eggman_smug', 'talk_eggman_angry', 'guide_tails'): big[k] = trim(load(M + k + '.png'))
    for k in ('patch_secret', 'patch_secret_glow'): big[k] = load(M + k + '.png')                    # (even groot, ze liggen op elkaar)
    sheet('heroes', big, 900)

    # 4. de helden zoals ze in het gevecht staan
    idle = {}
    for h in POSE:
        if os.path.exists(A + h + '_idle_anim.json'):
            idle[h] = strip([frame(h + '_idle', f['frame']) + (f.get('duration', 100),) for f in json.load(open(A + h + '_idle_anim.json'))['frames']], True)
        else: idle[h] = anim(h, 'silver_idle' if h == 'silver' else 'idle', True)
    sheet('idle', idle, 1100)

    # 5. de machines van Eggman (per zone), de eindbaas en de zone bosses
    boss = {z: anim('eggbosses', 'eb_' + k) for z, k in dict(route99='hammer3_idle1', leafforest='hammer2_idle', sunset='ball_idle', musicplant='totem_idle0', toy='cube_idleopen',
                                                             twinkle='chaser_idle', iceparadise='aero_idle', hotcrater='bomber_idle', skycanyon='saucer_idle', mallet='mallet_idle').items()}
    boss['robo'] = anim('eggrobo', 'idle')
    for k in ('smash', 'jam', 'egg'): boss[k] = anim('hyperrobo', 'hr_%s_idle' % k)
    for k in ('chaos0', 'gamma', 'gemerl'): boss[k] = anim(k, 'idle')
    sheet('bosses', boss, 1360)

    # 6. de badniks
    zones, idles = json.load(open(SHOTS + 'zones.json')), json.load(open(A + 'badnik_anims.json'))
    sheet('badniks', {b: strip([frame('badniks', f) + (160,) for f in idles[b + '_idle']]) for z in zones for b in z['enemies']}, 700)

    # 7. de zones; Sunset Hill en de ruimte krijgen twee keer dezelfde helft, dan klopt de naad overal
    for z in [q['id'] for q in zones] + ['final']:
        im = Image.open(SHOTS + 'zone_%s.png' % z).convert('RGB')
        if z in ('sunset', 'final'): im.paste(mirror(im.crop((0, 0, 240, 128))), (240, 0))
        im.quantize(128, method=0, dither=0).save(OUT + 'zone-%s.png' % z, optimize=True)

    # 8. het logo, de lucht van het startscherm, de tegel op de achtergrond, en een ring voor in het tabblad
    trim(load(SHOTS + 'logo.png')).save(OUT + 'logo.png', optimize=True); trim(load(SHOTS + 'logo_heroes.png')).save(OUT + 'logo-heroes.png', optimize=True)
    Image.open(M + 'title_sky.png').save(OUT + 'sky.png', optimize=True); Image.open(M + 'cs_tile.png').save(OUT + 'tile.png', optimize=True)
    load(SHOTS + 'icon/ui__ring_0.png').resize((64, 64), Image.NEAREST).save(OUT + 'icon.png', optimize=True)
    json.dump(sprites, open(OUT + 'sprites.json', 'w', newline='\n'), separators=(',', ':'))
    print('samen %d KB' % (sum(os.path.getsize(p) for p in glob.glob(OUT + '*')) // 1024))


if __name__ == '__main__': main()

"""De type-icoontjes met een dun wit randje, plus een kleinere versie en alleen het plaatje.

Gebruik: python tools/build_type_icons.py
Bron: tools/type_icons/type_*.png (14 x 14 met een zwart randje; speed en fly uit Sonic Advance 3, power uit Sonic Battle, chaos een emerald).
Uit: src/assets/menu/type_<t>.png (16 x 16), type_<t>_s.png (14 x 14, voor op een portretje) en type_<t>_core.png (10 x 10, zonder rand).
Kleiner maken gaat door bij te snijden, niet door te schalen: geschaald pixel-art wordt vlekkerig.
"""
from PIL import Image

OUTER, INNER = (255, 255, 255, 255), (8, 8, 24, 255)


def frame(pic):
    w, h = pic.size
    im = Image.new('RGBA', (w + 4, h + 4), (0, 0, 0, 0))
    for y in range(h + 4):
        for x in range(w + 4):
            cx, cy = min(x, w + 3 - x), min(y, h + 3 - y)
            if cx + cy == 0:
                continue  # afgeronde hoek
            im.putpixel((x, y), OUTER if min(cx, cy) == 0 else INNER)
    im.paste(pic, (2, 2), pic)
    return im


for t in ('speed', 'fly', 'power', 'chaos'):
    pic = Image.open(f'tools/type_icons/type_{t}.png').convert('RGBA').crop((1, 1, 13, 13))
    core = pic.crop((1, 1, 11, 11))
    frame(pic).save(f'src/assets/menu/type_{t}.png')
    frame(core).save(f'src/assets/menu/type_{t}_s.png')
    core.save(f'src/assets/menu/type_{t}_core.png')

# ---------------------------------------------------------------- counter-traits: zelfde maat en randje, paars, met een eigen tekentje
# '#' = wit, 'o' = rood (doorgestreept / breuk), 'g' = goud, 'c' = cyaan, 'p' = roze, 'a' = oranje
GLYPHS = {
    'lockOn': ['....##....', '..##..##..', '.#......#.', '.#..oo..#.', '#..oooo..#', '#..oooo..#', '.#..oo..#.', '.#......#.', '..##..##..', '....##....'],
    'hardening': ['##########', '#........#', '#...cc...#', '#..cccc..#', '#.cc..cc.#', '#...cc...#', '#..cccc..#', '.#cc..cc#.', '..#....#..', '...####...'],
    'steady': ['....##....', '...#..#...', '....##....', '..######..', '....##....', '....##....', '#...##...#', '##..##..##', '.##.##.##.', '...####...'],
    'quick': ['..........', 'cc...cc...', '.cc...cc..', '..cc...cc.', '...cc...cc', '...cc...cc', '..cc...cc.', '.cc...cc..', 'cc...cc...', '..........'],
    'critArmor': ['oo..gg...g', 'ooo.gg..g.', '.ooogggg..', '..ooogg...', 'ggggooogg.', '.ggggooogg', '...ggooo..', '..ggggooo.', '.g..gg.ooo', 'g...gg..oo'],
    'nullField': ['...aaaa...', '...aaaa...', '...aaaa...', '...aaaa...', 'aaaaaaaaaa', '.aaaaaaaa.', '..aaaaaa..', '...aaaa...', '....aa....', '..........'],
    'boostJammer': ['oo...cccc.', 'ooo.cccc..', '.ooocccc..', '..oooccccc', '..cooocccc', '...cooocc.', '....cooo..', '...ccc.oo.', '..cc....oo', '.cc......o'],
    'antiHeal': ['.ppp..ppp.', 'pppp.ppppp', 'ppppp.pppp', 'pppp.ppppp', 'ppppp.pppp', '.ppp.pppp.', '..ppp.pp..', '...p.pp...', '....pp....', '..........'],
    'rival': ['....##....', '....##....', '...####...', '##########', '.########.', '..######..', '..######..', '.###..###.', '.##....##.', '#........#'],
}
COL = {'#': (255, 255, 255, 255), 'o': (255, 74, 58, 255), 'g': (255, 210, 58, 255), 'c': (106, 216, 255, 255), 'p': (255, 138, 190, 255), 'a': (255, 154, 90, 255)}
for name, rows in GLYPHS.items():
    top, low = ((200, 50, 60), (90, 14, 30)) if name == 'rival' else ((122, 58, 214), (52, 18, 110))
    pic = Image.new('RGBA', (12, 12))
    for y in range(12):
        c = tuple(round(a + (b - a) * y / 11) for a, b in zip(top, low)) + (255,)
        for x in range(12):
            pic.putpixel((x, y), c)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                pic.putpixel((x + 1, y + 1), COL[ch])
    frame(pic).save(f'src/assets/menu/trait_{name}.png')

# ---------------------------------------------------------------- de vaste regels van Eggman's bosses (src/data/bossRules.ts): oranje, net als het "!"
RULES = {
    # (de eindbaas: een oog dat je bestudeert, je held tussen twee vuisten, en een stopwatch)
    'itLearns': ['.g..gg..g.', '..........', '...####...', '.###oo###.', '###oggo###', '###oggo###', '.###oo###.', '...####...', '..........', '.g..gg..g.'],
    'twoFists': ['..........', '.##....##.', 'g###..###g', 'g##.cc.##g', 'g###cc###g', 'g##.cc.##g', 'g###cc###g', '.##....##.', '..........', '..........'],
    'lastStand': ['....gg....', '..g####g..', '..######..', '.###o####.', '.###o####.', '.###ooo##.', '.########.', '..######..', '...####...', '..........'],
    # (een open hand die grijpt, in een gouden manchet)
    'bigHand': ['...#.#....', '.#.#.#.#..', '.#.#.#.#..', '.#.#.#.#..', '.#######.#', '.#######.#', '.#########', '..#######.', '...#####..', '...ggggg..'],
    # (de doodskopbom in de loop van zijn kanon)
    'returnFire': ['.ggg......', 'ggggg.....', 'g.g.g#....', 'ggggg##o..', '.g.g##o##.', '...##o###.', '....######', '.....#####', '......###.', '..........'],
    # (een bom die naar beneden valt)
    'bombingRun': ['#.gg..gg.#', '#.gggggg.#', '...g##g...', '..######..', '..######..', '..oooooo..', '..######..', '..######..', '...####...', '....##....'],
    # (een wiel met een sneeuwvlok)
    'frostWheels': ['...#..#...', '..######..', '.##c..c##.', '##..cc..##', '.#.cccc.#.', '.#.cccc.#.', '##..cc..##', '.##c..c##.', '..######..', '...#..#...'],
    'knockOff': ['gggggg....', 'gggggg....', '.####.....', '.####.##..', '.####....#', '.####.##..', '.####...#.', 'gggggg....', 'gggggg....', '..........'],
    'feedback': ['.....gg...', '....gg....', '...ggggg..', '.....gg...', '....gg....', '...gg.....', '..######..', '##oggggo##', '..######..', '..........'],
    'momentum': ['..####....', '.######.gg', '###..###..', '##.##.##gg', '##.##.##..', '###..###gg', '.######...', '..####..gg', '..........', '..........'],
    'rollDice': ['....gggggg', '....g.gg.g', '....gggggg', '.......ggg', '######.g.g', '#.##.#.ggg', '######....', '######....', '#.##.#....', '######....'],
    'hammerDown': ['..........', 'gg.####.gg', 'gg######gg', 'gg######gg', 'gg.####.gg', '....##....', '....##....', '....##....', '....##....', '....##....'],
}
for name, rows in RULES.items():
    top, low = (236, 104, 34), (112, 30, 10)
    pic = Image.new('RGBA', (12, 12))
    for y in range(12):
        c = tuple(round(a + (b - a) * y / 11) for a, b in zip(top, low)) + (255,)
        for x in range(12):
            pic.putpixel((x, y), c)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                pic.putpixel((x + 1, y + 1), COL[ch])
    frame(pic).save(f'src/assets/menu/trait_{name}.png')

# ---------------------------------------------------------------- badnik-traits en moves met een bijeffect: blauwgroen, net als hun oude label
COL.update({'k': (24, 20, 34, 255), 'y': (255, 210, 58, 255), 'r': (255, 74, 58, 255), 'g': (90, 230, 110, 255), 'b': (90, 160, 255, 255), 'v': (205, 135, 255, 255), 'o': (255, 150, 50, 255)})
BADNIK = {
    'hardShell': ['..........', '...####...', '..##..##..', '.#..##..#.', '.#.#..#.#.', '#..#..#..#', '##########', '.########.', '..........', '..........'],
    'charger': ['.....yyy..', '....yyy...', '...yyy....', '..yyyyyy..', '....yyy...', '...yyy....', '..yyy.....', '..yy......', '..y.......', '..........'],
    'spikes': ['..........', '....#.....', '...###....', '#..###..#.', '##.###.##.', '##########', '##########', '..........', '..........', '..........'],
    'piggyBank': ['...yyyy...', '..y....y..', '.y..gg..y.', '.y.gggg.y.', '.y..gg..y.', '.y..gg..y.', '..y....y..', '...yyyy...', '..........', '..........'],
    'shellUp': ['....yy....', '...y..y...', '..........', '...####...', '..#cccc#..', '.#cccccc#.', '##########', '.########.', '..........', '..........'],
    'bomber': ['.......oy.', '......o...', '...kkko...', '..kkkkkk..', '.kk#kkkkk.', '.k##kkkkk.', '.kkkkkkkk.', '.kkkkkkkk.', '..kkkkkk..', '...kkkk...'],
    'mirror': ['....##....', '...#cc#...', '..#c##c#..', '.#c#cc#c#.', '#c#cccc#c#', '.#c#cc#c#.', '..#c##c#..', '...#cc#...', '....##....', '..........'],
    'thief': ['...yyyy...', '..yyyyyy..', '.kkkkkkkk.', '.k#kkkk#k.', '.kkkkkkkk.', '.yy....yy.', '..yy..yy..', '...yyyy...', '..........', '..........'],
}
ARROW = ['...####...', '...#xx#...', '...#xx#...', '...#xx#...', '####xx####', '#xxxxxxxx#', '.#xxxxxx#.', '..#xxxx#..', '...#xx#...', '....##....']
for stat, ch in (('atk', 'r'), ('def', 'g'), ('spd', 'b'), ('acc', 'y')):
    BADNIK[stat + 'Down'] = [row.replace('x', ch) for row in ARROW]
BADNIK.update({
    'poison': ['..........', '...vvv....', '..vv#vv...', '..vvvvv...', '...vvv.vv.', '......v#v.', '..vv..vvv.', '.v#vv.....', '.vvvv.....', '..vv......'],
    'freeze': ['....#.....', '.#..#..#..', '..#.#.#...', '...###....', '#########.', '...###....', '..#.#.#...', '.#..#..#..', '....#.....', '..........'],
    'boostDrain': ['cc.cc.cc..', 'cc.cc.cc..', '..........', '....rr....', '....rr....', '..rrrrrr..', '...rrrr...', '....rr....', '..........', '..........'],
    'firstStrike': ['..........', 'yy...yy...', '.yy...yy..', '..yy...yy.', '...yy...yy', '...yy...yy', '..yy...yy.', '.yy...yy..', 'yy...yy...', '..........'],
})
for name, rows in BADNIK.items():
    top, low = (40, 168, 200), (10, 58, 90)
    pic = Image.new('RGBA', (12, 12))
    for y in range(12):
        c = tuple(round(a + (b - a) * y / 11) for a, b in zip(top, low)) + (255,)
        for x in range(12):
            pic.putpixel((x, y), c)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                pic.putpixel((x + 1, y + 1), COL[ch])
    frame(pic).save(f'src/assets/menu/trait_{name}.png')

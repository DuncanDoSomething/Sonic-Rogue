"""De aanvallen van Super Sonic, elke beurt een andere: atlas 'superkit'.

Gebruik: python tools/build_super_moves.py "<map 'Sonic rogue sprites'>" src/assets
Nodig: numpy en Pillow (zie _moveatlas.py).

Bron: character sprites/Super Sonic/joete_battle.gif, "Super Sonic: Battle Style Version 3" van Joe T.E. (fanmade, naar de Sonic uit
Sonic Battle, geript door Arsenic). Joe T.E. MOET in de credits staan (README.md en CreditsScene.ts).
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from _moveatlas import MoveAtlas, cut, load

SRC, OUT = sys.argv[1:3]
sh = load(os.path.join(SRC, 'character sprites', 'Super Sonic', 'joete_battle.gif'), [(255, 255, 255)])
A = MoveAtlas()
R = dict(sheet=sh, mirror=True, anchor='mid')     # (de sheet kijkt naar rechts)
F = dict(sheet=sh, mirror=True, anchor='feet')
fx = lambda rects: [cut(sh, *r, mirror=True) for r in rects]

# ------------------------------------------------------------------ Sonic
A.char('sup_float', rects=[(0, 87, 23, 38), (24, 86, 23, 37), (48, 85, 23, 36), (72, 84, 23, 35), (96, 85, 23, 36), (120, 86, 23, 37)], ms=80, repeat=-1, dy=[0, 1, 2, 3, 2, 1], **R)
A.char('sup_fly', rects=[(0, 133, 41, 22), (42, 134, 41, 22), (84, 133, 42, 24), (127, 134, 42, 24), (170, 135, 41, 22), (212, 134, 41, 22), (254, 131, 42, 24), (297, 130, 42, 24)], ms=45, repeat=-1, dy=[8] * 8, **R)
A.char('sup_gone', rects=[(0, 164, 30, 33), (30, 164, 31, 33), (61, 164, 29, 33), (91, 164, 29, 33)], ms=[30, 35, 35, 40], **R)
A.char('sup_back', rects=[(151, 164, 28, 33), (180, 164, 29, 33), (210, 164, 30, 33)], ms=[40, 40, 60], **R)
A.char('sup_flare', rects=[(1, 202, 62, 38), (63, 202, 61, 38), (125, 202, 62, 38), (189, 202, 63, 38)], ms=40, repeat=-1, **R)
A.char('sup_jab', rects=[(0, 246, 26, 38), (27, 246, 38, 38), (66, 246, 38, 36), (105, 247, 24, 35)], ms=[30, 40, 40, 30], **F)
A.char('sup_kick', rects=[(130, 247, 27, 34), (158, 247, 39, 35), (198, 247, 28, 35)], ms=[45, 80, 60], **F)
A.char('sup_curl', rects=[(227, 247, 33, 33)], ms=50, **R)
A.char('sup_ball', rects=[(551, 1022, 26, 24), (578, 1022, 24, 24), (603, 1022, 24, 24), (628, 1022, 24, 24)], ms=32, repeat=-1, dy=[5] * 4, **R)
A.char('sup_uncurl', rects=[(363, 247, 34, 34), (398, 249, 31, 31), (430, 251, 30, 27), (461, 247, 27, 37)], ms=[45, 45, 45, 70], **R)
A.char('sup_gather', rects=[(0, 296, 27, 38), (28, 292, 24, 42)], ms=[130, 60], **R)
A.char('sup_burst', rects=[(537, 289, 27, 45), (565, 290, 26, 44), (592, 292, 24, 42)], ms=70, repeat=-1, **R)
A.char('sup_jump', rects=[(0, 424, 22, 40), (23, 421, 22, 40), (46, 419, 23, 38), (70, 420, 23, 35), (94, 421, 24, 32)], ms=50, **R)
A.char('sup_fall', rects=[(207, 426, 27, 35), (235, 428, 30, 36), (266, 428, 35, 41), (302, 430, 35, 41)], ms=60, repeat=-1, **R)
A.char('sup_throw', rects=[(2, 611, 25, 32), (28, 610, 31, 32), (60, 611, 35, 32), (96, 610, 30, 34), (127, 612, 32, 33), (160, 612, 28, 34), (189, 611, 36, 36)], ms=[50, 50, 45, 45, 45, 45, 60], **R)
A.char('sup_aim', rects=[(391, 433, 23, 32), (415, 433, 24, 31)], ms=90, **R)
A.char('sup_dive', rects=[(441, 426, 37, 43), (479, 427, 40, 42), (520, 429, 34, 38)], ms=45, repeat=-1, **R)
# KO: het goud trekt uit hem weg terwijl hij valt (de witte frames staan in een bruin vak)
wit = load(os.path.join(SRC, 'character sprites', 'Super Sonic', 'joete_battle.gif'), [(255, 255, 255), (104, 64, 0)])
A.char('sup_ko', rects=[(204, 880, 20, 39), (225, 880, 22, 40)], ms=[120, 80], **R)
A.char('sup_kowhite', rects=[(249, 881, 28, 37), (278, 883, 33, 34), (313, 888, 36, 27), (350, 891, 35, 28), (386, 891, 36, 31), (423, 894, 34, 26)], ms=62, sheet=wit, mirror=True, anchor='mid')
A.char('sup_koout', rects=[(459, 893, 36, 26), (496, 896, 38, 24), (535, 904, 36, 21)], ms=[110, 120, 140], **R)
# ------------------------------------------------------------------ effecten
A.fx('sup_field', fx([(53 + 51 * i, 288, 50, 50) for i in range(9)]), 34, repeat=-1)      # Chaos Field, Sonic zit erin
A.fx('sup_tornado', fx([(0, 1111, 52, 54), (61, 1112, 52, 53), (123, 1113, 52, 54), (184, 1112, 52, 54), (246, 1112, 52, 55), (307, 1115, 52, 55), (371, 1117, 52, 54)]), 38, repeat=-1, bottom=True)
A.fx('sup_tornadoout', fx([(434, 1119, 52, 52), (498, 1138, 32, 34), (538, 1141, 33, 32), (579, 1151, 29, 22), (615, 1160, 27, 14)]), 45, bottom=True)
A.fx('sup_bomb', fx([(293, 613, 14, 15), (308, 613, 14, 15), (323, 613, 14, 15)]), 45, repeat=-1)
A.save(OUT, 'superkit', 'Super Sonic: Battle Style Version 3 by Joe T.E. (original Sonic sprites ripped by Arsenic)')

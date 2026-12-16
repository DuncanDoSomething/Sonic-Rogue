"""De moves van Tails (basis en Move Upgrades): atlas 'tailsfx'.

Gebruik: python tools/build_tails_moves.py "<map 'Sonic rogue sprites'>" src/assets
Nodig: numpy en Pillow (zie _moveatlas.py).

Bronnen (allemaal officiele sprites), in character sprites/Tails:
- 10040.png   Sonic Battle, ripped by QuadFactor: stoten, staartslagen, Magic Upper (handschoen op een veer), Energy Ball (handkanon),
              Flick, Big Hand (de hand uit de put), Chu2 Bomb (het robotmuisje), vliegen
- 154244.png  Sonic Advance 2, ripped by Ice: duikvlucht met de staarten als propeller, blauwe staartslag-bogen, de rolsprong
- 7146.png    Sonic Advance 3, ripped by Ren "Foxx" Ramos: de wervelwind, iemand optillen, de bal met windring
"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from _moveatlas import MoveAtlas, cut, load

SRC, OUT = sys.argv[1:3]
T = os.path.join(SRC, 'character sprites', 'Tails')
sb = load(os.path.join(T, '10040.png'), [(0, 112, 112), (0, 72, 72)])
s2 = load(os.path.join(T, '154244.png'), [(0, 184, 48), (153, 217, 234), (24, 128, 56), (80, 96, 64)])
s3 = load(os.path.join(T, '7146.png'))
A = MoveAtlas()
SB = dict(sheet=sb, mirror=True)     # (Sonic Battle en Advance 2 kijken naar rechts, Advance 3 naar links)

# ------------------------------------------------------------------ vliegen en bewegen
A.char('tails_hover', rects=[(60, 398, 45, 38), (110, 401, 40, 35), (156, 404, 38, 32), (199, 403, 39, 33)], ms=45, repeat=-1, **SB)
A.char('tails_hop', rects=[(62, 221, 42, 32), (108, 220, 37, 33), (151, 222, 34, 31), (190, 222, 38, 31)], ms=45, repeat=-1, **SB)
A.char('tails_leap', rects=[(19, 263, 17, 45), (42, 263, 20, 45), (68, 267, 24, 40), (98, 268, 30, 36), (133, 269, 34, 30)], ms=55, anchor='head', **SB)
A.char('tails_drop', rects=[(51, 317, 31, 33), (89, 313, 28, 38), (123, 314, 31, 37)], ms=60, repeat=-1, **SB)
A.char('tails_land', rects=[(12, 356, 31, 32), (49, 364, 37, 24), (91, 360, 34, 28)], ms=[60, 80, 90], **SB)
A.char('tails_dashto', rects=[(120, 896, 36, 39), (161, 896, 37, 35), (203, 896, 37, 33), (245, 896, 36, 37)], ms=45, repeat=-1, **SB)
# kop naar beneden, de staarten als propeller erboven
A.char('tails_dive', s2, [(587, 744, 33, 46), (629, 744, 30, 47), (671, 737, 29, 49), (711, 746, 30, 45), (750, 745, 34, 46), (794, 744, 31, 46), (829, 737, 29, 49), (868, 745, 31, 46)],
       30, -1, mirror=True, anchor='mid')
A.char('tails_flip', s2, [(805, 6, 26, 31), (840, 3, 31, 26), (881, 5, 26, 31), (915, 5, 31, 26)], 42, -1, mirror=True, anchor='mid')
# (de gewone vlieghouding; niet de rij eronder, daar is hij uitgeput van het vliegen)
A.char('tails_carry', s3, [(349, 754, 30, 34), (385, 753, 28, 35), (425, 754, 42, 34), (474, 754, 32, 34)], 40, -1)
# de bal met een windring eromheen, en de wervelwind met Tails erin
A.char('tails_ring', s3, [(251, 1245, 31, 32), (294, 1246, 32, 32), (338, 1248, 31, 31), (376, 1248, 32, 32), (414, 1248, 30, 31), (451, 1245, 32, 32), (495, 1245, 31, 31), (537, 1245, 31, 31)],
       28, -1, anchor='mid')
A.char('tails_tornado', s3, [(11, 1118, 52, 44), (77, 1118, 52, 43), (146, 1118, 52, 44), (213, 1117, 54, 45), (279, 1117, 50, 46), (342, 1117, 46, 45), (401, 1117, 47, 46), (460, 1117, 50, 46)],
       36, -1, anchor='mid')

# ------------------------------------------------------------------ klappen (Sonic Battle)
A.char('tails_jab', rects=[(8, 532, 35, 31), (48, 530, 34, 33), (87, 532, 46, 31), (137, 532, 45, 31), (188, 532, 38, 31), (231, 531, 39, 32)], ms=[35, 35, 60, 60, 50, 50], **SB)
A.char('tails_swing2', rects=[(10, 573, 35, 31), (50, 573, 24, 31), (80, 574, 37, 30), (122, 574, 34, 30), (161, 573, 36, 31), (201, 573, 34, 31), (240, 573, 29, 31), (275, 573, 29, 31)],
       ms=[40, 45, 70, 60, 55, 50, 50, 60], **SB)
A.char('tails_hook2', rects=[(14, 617, 33, 30), (52, 616, 27, 31), (85, 617, 27, 30), (118, 613, 37, 34), (160, 615, 39, 32), (205, 616, 36, 31), (246, 616, 38, 31), (289, 615, 39, 32)],
       ms=[40, 40, 50, 70, 70, 60, 50, 60], **SB)
CYC = [(9, 808, 40, 33), (54, 809, 38, 32), (97, 811, 35, 30), (137, 810, 46, 31), (188, 810, 40, 31), (233, 809, 40, 33), (278, 809, 38, 31), (321, 808, 39, 32), (365, 808, 36, 33), (406, 808, 31, 34)]
A.char('tails_cyclone', rects=CYC, ms=[40, 35, 35, 50, 50, 50, 55, 55, 55, 60], **SB)
# (alleen het rondje, om door te draaien)
A.char('tails_typhoon', rects=[(137, 853, 46, 31), (188, 853, 40, 31), (233, 853, 46, 31), (284, 853, 40, 31)], ms=34, repeat=-1, **SB)
A.char('tails_dunk', rects=[(13, 953, 32, 40), (50, 952, 39, 33), (94, 954, 37, 32), (136, 954, 32, 40), (173, 955, 29, 40), (207, 956, 38, 41), (250, 956, 38, 32), (293, 955, 36, 33)],
       ms=[50, 50, 45, 45, 55, 60, 60, 60], **SB)
# iets weggooien of met zijn vingers knippen
A.char('tails_flick', rects=[(8, 1399, 39, 31), (52, 1400, 36, 32), (93, 1397, 29, 36), (125, 1397, 35, 35), (165, 1399, 36, 31), (206, 1398, 32, 32), (243, 1398, 35, 32), (283, 1399, 42, 31)],
       ms=[50, 50, 60, 60, 70, 110, 70, 80], **SB)
A.char('tails_airflick', rects=[(8, 1446, 39, 32), (52, 1446, 36, 32), (93, 1444, 29, 36), (127, 1443, 35, 35), (167, 1444, 36, 31), (208, 1441, 31, 34), (244, 1441, 35, 34), (284, 1442, 37, 33)],
       ms=[35, 35, 40, 40, 50, 80, 60, 60], **SB)
A.char('tails_cheer', rects=[(60, 491, 38, 30), (101, 487, 38, 34), (144, 488, 33, 33), (182, 489, 35, 32), (60, 491, 38, 30), (101, 487, 38, 34), (227, 489, 37, 32), (268, 490, 36, 31)],
       ms=[70, 70, 70, 70, 70, 70, 260, 90], **SB)
# Magic Upper: alleen Tails zelf (door de knieen, en omhoog wijzen); de handschoen op de veer staat er los bij
UP = [(9, 766, 42, 29), (56, 766, 37, 29), (105, 764, 31, 31), (152, 763, 37, 32), (203, 762, 33, 33), (253, 760, 37, 35), (305, 762, 37, 33)]
solo = sb.copy()
for x, y, w, h in [(134, 793, 10, 6), (185, 783, 15, 16), (236, 748, 14, 52), (287, 748, 14, 19), (290, 748, 11, 52), (287, 780, 14, 20), (338, 748, 14, 18), (338, 780, 13, 20), (341, 748, 10, 52)]:
    solo[y:y + h, x:x + w] = 0   # (de handschoen, de veer en de put weg)
A.char('tails_call', solo, UP, ms=[50, 60, 90, 50, 70, 80, 260], mirror=True)
# Energy Ball: het handkanon tevoorschijn halen, vuren (terugslag) en weer wegstoppen
GUN = [(98, 1015, 40, 31), (143, 1007, 40, 39), (188, 1010, 40, 36), (233, 1011, 40, 35), (277, 1013, 41, 33), (323, 1014, 48, 32), (376, 1013, 48, 33)]
A.char('tails_gunout', rects=GUN, ms=[40, 45, 45, 50, 55, 60, 60], **SB)
A.char('tails_gunhold', rects=[(376, 1013, 48, 33)], ms=100, repeat=-1, **SB)
A.char('tails_gunfire', rects=[(429, 1013, 47, 33), (481, 1013, 45, 33), (531, 1013, 45, 33), (581, 1013, 47, 33), (633, 1013, 48, 33)], ms=[40, 45, 60, 60, 70], **SB)
A.char('tails_gunaway', rects=[(685, 1013, 48, 33), (738, 1013, 48, 33), (791, 1013, 43, 33), (839, 1013, 42, 33), (886, 1013, 42, 33), (933, 1014, 36, 32)], ms=45, **SB)
A.char('tails_airgun', rects=[(89, 1165, 38, 37), (132, 1169, 46, 33), (183, 1170, 43, 32), (231, 1171, 42, 31), (285, 1171, 47, 31)], ms=[40, 40, 40, 40, 80], **SB)
A.char('tails_airfire', rects=[(337, 1170, 41, 35), (383, 1168, 35, 44), (423, 1167, 32, 48), (285, 1171, 47, 31)], ms=[40, 50, 50, 60], **SB)

# ------------------------------------------------------------------ effecten
SHOT = [(15, 1343), (42, 1343), (69, 1343), (96, 1343), (123, 1343), (150, 1343), (177, 1343), (204, 1343), (231, 1343), (258, 1343), (285, 1343)]


def box(a, x, y, w, h, mirror=False):
    """Vak van vaste grootte (niet bijsnijden: de plek in het vak telt)."""
    spr = a[y:y + h, x:x + w]
    return Image.fromarray(np.ascontiguousarray(spr[:, ::-1] if mirror else spr))


A.fx('tfx_ball', [box(sb, x, y, 24, 24) for x, y in SHOT], 42, -1)
A.fx('tfx_ballout', [cut(sb, *r) for r in [(313, 1343, 24, 24), (341, 1343, 24, 24), (369, 1343, 24, 24)]], 55)
# de hand uit de put: omhoog, de vingers tegen elkaar, KNIP, en weg
HAND = [(14, 1522, 6, 4), (25, 1508, 14, 18), (44, 1494, 24, 32), (73, 1499, 26, 27), (104, 1497, 26, 29), (135, 1494, 29, 32), (169, 1495, 29, 31), (203, 1495, 26, 31)]
A.fx('tfx_handup', [cut(sb, *r, mirror=True) for r in HAND[:5]], [60, 60, 110, 90, 140], bottom=True)
A.fx('tfx_handflick', [cut(sb, *r, mirror=True) for r in HAND[5:]], [60, 70, 200], bottom=True)
A.fx('tfx_handaway', [cut(sb, *r, mirror=True) for r in [(234, 1494, 24, 32), (263, 1501, 31, 25), (299, 1494, 14, 32), (322, 1494, 2, 32)]], 55, bottom=True)
# de handschoen op zijn veer (Magic Upper), los van Tails
GL = [(186, 780, 13, 19), (236, 755, 13, 44), (287, 751, 13, 48), (338, 754, 13, 45), (387, 752, 13, 47), (433, 755, 14, 44)]
A.fx('tfx_spring', [cut(sb, *r) for r in GL], [50, 45, 60, 60, 60, 70], bottom=True)
A.fx('tfx_springaway', [cut(sb, *r) for r in [(485, 764, 12, 35), (537, 766, 9, 32)]], 60, bottom=True)
# alleen de vuist (liggend, voor de ketting), en een schakel
A.fx('tfx_fist', [cut(sb, 287, 751, 13, 19).transpose(Image.ROTATE_90)], 100)
A.fx('tfx_link', [cut(sb, 487, 672, 7, 6)], 100)
# het robotmuisje (Chu2 Bomb): tevoorschijn komen en lopen
A.fx('tfx_mousein', [cut(sb, *r, mirror=True) for r in [(15, 1552, 24, 1), (44, 1547, 20, 8), (69, 1537, 11, 26), (85, 1543, 15, 15)]], 45, bottom=True)
A.fx('tfx_mouse', [cut(sb, *r, mirror=True) for r in [(111, 1544, 13, 13), (129, 1544, 14, 14), (148, 1544, 13, 13), (166, 1544, 13, 13), (184, 1544, 14, 14), (203, 1544, 13, 13)]], 55, -1, bottom=True)
# staartslag: de blauwe bogen (Advance 2); klein en groot
A.fx('tfx_crescent', [cut(s2, *r, mirror=True) for r in [(806, 294, 22, 16), (837, 290, 37, 20), (880, 291, 27, 19), (916, 292, 16, 17)]], 45)
A.fx('tfx_crescentbig', [cut(s2, *r, mirror=True) for r in [(806, 317, 23, 18), (840, 319, 44, 25), (885, 320, 32, 23), (924, 315, 18, 18)]], 50)

A.save(OUT, 'tailsfx', 'Tails from Sonic Battle, ripped by QuadFactor; from Sonic Advance 2, ripped by Ice; from Sonic Advance 3, ripped by Ren "Foxx" Ramos')

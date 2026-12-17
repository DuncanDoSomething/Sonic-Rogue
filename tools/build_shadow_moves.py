"""De moves van Shadow (basis en Move Upgrades) en Super Shadow als vorm: atlas 'shadowkit'.

Gebruik: python tools/build_shadow_moves.py "<map 'Sonic rogue sprites'>" src/assets
Nodig: numpy en Pillow (zie _moveatlas.py).

Bronnen:
- character sprites/Shadow/10045.png   Sonic Battle, ripped by QuadFactor: raketschoenen, teleports, alle klappen, en de effecten van
                                       Chaos Nightmare, Chaos Upper, Shadow Slider, Chaos Magic, Chaos Burst en Roaming Chaos
- character sprites/Shadow/18232.png   Super Shadow battle style (Shadow Mastah, voor het Pixeltendo Sonic Battle Project)
(build_shadow.py maakt de rest: zijn gewone atlas, 'shadowfx', cut-in en portret)
"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from _moveatlas import MoveAtlas, cut, load

SRC, OUT = sys.argv[1:3]
D = os.path.join(SRC, 'character sprites', 'Shadow')
sb = load(os.path.join(D, '10045.png'), [(0, 112, 112), (0, 72, 72)])
ss = load(os.path.join(D, '18232.png'), [(90, 56, 49)])
A = MoveAtlas()
SB = dict(sheet=sb, mirror=True)   # (Sonic Battle kijkt naar rechts, Super Shadow naar links)
SS = dict(sheet=ss)

# ------------------------------------------------------------------ bewegen
A.char('shd_skate', rects=[(335, 101, 43, 34), (385, 101, 40, 35), (432, 101, 43, 33), (482, 102, 43, 34)], ms=38, repeat=-1, **SB)
A.char('shd_kickoff', rects=[(76, 98, 31, 36), (112, 98, 27, 35), (145, 99, 42, 35), (194, 99, 38, 36), (238, 99, 42, 35), (287, 99, 41, 36)], ms=34, **SB)
A.char('shd_brake', rects=[(10, 195, 31, 31), (48, 195, 36, 31), (91, 194, 32, 32), (130, 194, 34, 31), (326, 193, 33, 32), (366, 193, 25, 32), (401, 192, 26, 32)], ms=[40, 40, 40, 40, 60, 60, 90], **SB)
A.char('shd_vanish', rects=[(8, 281, 28, 35), (47, 283, 34, 32), (87, 283, 34, 34), (127, 283, 34, 32), (167, 283, 35, 32)], ms=[40, 30, 35, 35, 35], **SB)
A.char('shd_appear', rects=[(167, 283, 35, 32), (127, 283, 34, 32), (87, 283, 34, 34), (47, 283, 34, 32)], ms=32, **SB)
A.char('shd_airvanish', rects=[(11, 1145, 32, 34), (48, 1145, 32, 34), (85, 1145, 32, 34), (122, 1145, 32, 34)], ms=32, **SB)
A.char('shd_airappear', rects=[(122, 1145, 32, 34), (85, 1145, 32, 34), (48, 1145, 32, 34), (174, 1146, 30, 34)], ms=32, **SB)
A.char('shd_jump', rects=[(9, 329, 33, 38), (47, 330, 31, 37), (83, 337, 31, 26), (119, 330, 30, 34), (154, 333, 30, 30), (189, 335, 32, 28)], ms=42, **SB)
A.char('shd_fall', rects=[(76, 380, 32, 36), (113, 377, 34, 39), (152, 377, 33, 39)], ms=[60, 70, 70], **SB)
A.char('shd_land', rects=[(12, 428, 26, 32), (43, 430, 27, 30), (75, 426, 24, 34)], ms=[60, 70, 80], **SB)
# ------------------------------------------------------------------ klappen
A.char('shd_chop', rects=[(8, 641, 28, 36), (41, 641, 30, 36), (76, 642, 38, 35), (119, 645, 42, 32), (166, 645, 42, 32), (213, 643, 31, 34)], ms=[30, 35, 45, 45, 60, 50], **SB)
A.char('shd_kick', rects=[(10, 694, 28, 33), (43, 693, 30, 34), (78, 687, 35, 39), (118, 690, 34, 36), (157, 691, 25, 35), (187, 692, 30, 34), (222, 695, 36, 31), (263, 693, 36, 34)], ms=[30, 35, 55, 45, 40, 40, 50, 60], **SB)
A.char('shd_backkick', rects=[(11, 737, 25, 35), (41, 737, 27, 35), (73, 739, 39, 35), (117, 745, 37, 26), (159, 743, 40, 28), (204, 739, 35, 32), (244, 739, 38, 32), (287, 739, 36, 32), (328, 737, 36, 34)],
       ms=[30, 35, 40, 60, 70, 50, 50, 50, 60], **SB)
A.char('shd_rocket', rects=[(9, 1099, 35, 35), (49, 1100, 28, 33), (82, 1100, 35, 33), (122, 1100, 30, 33), (157, 1102, 31, 31), (193, 1099, 30, 36), (228, 1099, 29, 35)], ms=[45, 35, 35, 35, 60, 60, 70], **SB)
A.char('shd_rocketspin', rects=[(49, 1100, 28, 33), (82, 1100, 35, 33), (122, 1100, 30, 33), (157, 1102, 31, 31)], ms=32, repeat=-1, **SB)
A.char('shd_eagle', rects=[(14, 1189, 32, 35)], ms=80, repeat=-1, **SB)
A.char('shd_eagleghost', rects=[(51, 1189, 32, 35)], ms=80, repeat=-1, **SB)
A.char('shd_upper', rects=[(11, 902, 27, 34), (43, 902, 27, 34), (75, 903, 26, 33), (106, 904, 33, 32), (144, 904, 31, 32), (180, 904, 31, 32), (216, 905, 31, 31), (252, 904, 31, 32), (432, 902, 30, 34)],
       ms=[45, 60, 80, 40, 60, 60, 60, 60, 80], **SB)
A.char('shd_slider', rects=[(170, 997, 32, 33), (207, 997, 32, 33), (244, 997, 32, 33), (281, 997, 32, 33)], ms=36, repeat=-1, **SB)
A.char('shd_slideout', rects=[(328, 997, 33, 33), (366, 997, 33, 33), (404, 996, 31, 34)], ms=70, **SB)
# ------------------------------------------------------------------ chaos-moves
A.char('shd_windup', rects=[(10, 792, 27, 32), (42, 789, 30, 35), (77, 786, 28, 38), (110, 784, 26, 40)], ms=[60, 60, 70, 90], **SB)
A.char('shd_armsup', rects=[(77, 786, 28, 38), (110, 784, 26, 40)], ms=90, repeat=-1, **SB)
A.char('shd_nightloop', rects=[(148, 785, 33, 38), (186, 786, 31, 37)], ms=40, repeat=-1, **SB)
A.char('shd_nightout', rects=[(229, 785, 33, 38), (267, 786, 35, 37), (307, 784, 34, 39), (346, 791, 36, 32), (387, 789, 36, 34)], ms=[60, 60, 70, 70, 90], **SB)
A.char('shd_magic', rects=[(12, 1234, 31, 37), (48, 1234, 26, 37), (79, 1234, 26, 37), (110, 1235, 26, 36), (141, 1236, 27, 35), (173, 1236, 38, 35), (216, 1236, 40, 35), (261, 1234, 41, 37), (307, 1234, 36, 37), (352, 1234, 34, 37), (391, 1235, 31, 36)],
       ms=[50, 60, 60, 60, 60, 60, 60, 60, 60, 80, 90], **SB)
A.char('shd_airmagic', rects=[(11, 1283, 32, 36), (48, 1281, 35, 38), (88, 1282, 38, 37), (264, 1283, 28, 35), (297, 1283, 29, 34)], ms=60, **SB)
A.char('shd_cast', rects=[(14, 1652, 29, 33), (49, 1653, 27, 32), (81, 1654, 24, 31), (110, 1651, 32, 34), (147, 1652, 37, 33), (189, 1652, 29, 33), (223, 1651, 29, 34), (257, 1651, 31, 34), (293, 1650, 28, 35)],
       ms=[50, 60, 80, 50, 90, 70, 70, 70, 90], **SB)
A.char('shd_aircast', rects=[(13, 1695, 27, 34), (45, 1696, 26, 32), (76, 1695, 43, 35), (124, 1697, 29, 33), (158, 1696, 28, 35), (191, 1696, 28, 35), (224, 1696, 29, 34)], ms=[60, 80, 100, 60, 60, 60, 70], **SB)
A.char('shd_turnaway', rects=[(11, 1415, 27, 33), (43, 1416, 25, 32), (73, 1415, 25, 33), (103, 1414, 26, 34), (134, 1413, 29, 35)], ms=60, **SB)
A.char('shd_fistup', rects=[(351, 1408, 26, 40), (382, 1408, 26, 40)], ms=80, repeat=-1, **SB)
A.char('shd_gather', rects=[(413, 1411, 26, 37), (444, 1411, 26, 37), (475, 1411, 26, 37), (506, 1412, 26, 36), (537, 1412, 26, 36), (568, 1412, 26, 36)], ms=55, repeat=-1, **SB)
A.char('shd_release', rects=[(599, 1413, 30, 35), (634, 1413, 28, 35), (667, 1413, 30, 35), (702, 1413, 31, 35), (737, 1413, 33, 35), (775, 1413, 31, 35)], ms=[40, 50, 60, 70, 80, 90], **SB)
A.char('shd_front', rects=[(44, 54, 27, 35)], ms=100, repeat=-1, **SB)
A.char('shd_point', rects=[(144, 8, 28, 36), (177, 8, 30, 36)], ms=[80, 160], **SB)
A.char('shd_crouch', rects=[(11, 552, 27, 33), (43, 553, 28, 32), (76, 551, 27, 34)], ms=[60, 80, 90], **SB)

# ------------------------------------------------------------------ effecten (Sonic Battle)
N = [(15, 853, 50, 25), (70, 851, 54, 29), (129, 850, 56, 31)]
A.fx('sdx_night', [cut(sb, *r, mirror=True) for r in N], 34, -1)
A.fx('sdx_nightout', [cut(sb, *r, mirror=True) for r in [(721, 853, 50, 25), (776, 851, 52, 27), (833, 850, 54, 29)]], 55)
A.fx('sdx_upper', [cut(sb, *r, mirror=True) for r in [(14, 949, 23, 25), (42, 947, 26, 29), (73, 946, 27, 31), (105, 948, 23, 25), (133, 947, 26, 29), (164, 946, 27, 31), (196, 949, 23, 25), (227, 948, 22, 27), (254, 947, 24, 29)]], 34)
A.fx('sdx_slide', [cut(sb, *r, mirror=True) for r in [(94, 1055, 38, 24), (141, 1059, 34, 20), (184, 1060, 37, 19), (230, 1066, 39, 13), (278, 1064, 35, 15)]], 40, -1, bottom=True)
A.fx('sdx_magic', [cut(sb, *r, mirror=True) for r in [(14, 1350, 30, 28), (50, 1347, 42, 34), (98, 1346, 46, 36), (150, 1343, 48, 42), (204, 1340, 48, 48), (258, 1341, 48, 48), (312, 1340, 48, 48), (366, 1340, 48, 48), (423, 1340, 42, 48), (474, 1340, 38, 48), (518, 1341, 38, 48), (571, 1344, 20, 42)]], 42)
A.fx('sdx_burst', [cut(sb, *r, mirror=True) for r in [(95, 1518, 52, 39), (156, 1505, 58, 52), (224, 1504, 60, 53), (294, 1503, 61, 54), (366, 1507, 58, 50), (434, 1505, 56, 53), (500, 1504, 58, 54), (569, 1505, 57, 50),
                                                  (14, 1572, 57, 51), (82, 1571, 59, 53), (152, 1575, 59, 49), (222, 1572, 62, 53), (295, 1572, 62, 53), (368, 1572, 63, 53), (442, 1572, 58, 54), (518, 1574, 43, 52)]], 45, bottom=True)
A.fx('sdx_orb', [cut(sb, *r) for r in [(14, 1750, 9, 15), (28, 1751, 11, 13), (44, 1752, 11, 11), (60, 1755, 7, 5), (72, 1753, 15, 9), (92, 1752, 13, 11), (110, 1752, 11, 11), (126, 1754, 5, 7)]], 40, -1)
A.fx('sdx_rune', [cut(sb, *r) for r in [(165, 1742, 31, 31), (201, 1742, 31, 31), (237, 1743, 29, 29), (271, 1743, 29, 29), (305, 1744, 27, 27), (337, 1744, 27, 27)]], 50, -1)
A.fx('sdx_runeout', [cut(sb, *r) for r in [(375, 1742, 31, 31), (411, 1742, 31, 31), (447, 1743, 29, 29), (481, 1743, 29, 29), (516, 1743, 27, 29), (549, 1744, 27, 27), (583, 1745, 21, 25)]], 55)

# ------------------------------------------------------------------ Super Shadow als vorm (idle, run, spin, hurt, pose, charge) en zijn losse houdingen
A.char('shadowss_idle', rects=[(408, 735, 33, 38), (444, 735, 31, 39), (478, 736, 33, 38), (486, 793, 30, 39), (446, 792, 33, 39), (408, 791, 31, 39)], ms=120, repeat=-1, dy=[0, 1, 2, 2, 1, 0], **SS)
A.char('shadowss_run', rects=[(455, 849, 30, 35), (488, 849, 29, 35)], ms=60, repeat=-1, **SS)
A.char('shadowss_spin', rects=[(22, 266, 37, 33), (62, 264, 37, 35), (102, 263, 32, 36), (137, 266, 37, 33), (177, 264, 37, 35), (217, 263, 32, 36)], ms=36, repeat=-1, anchor='mid', **SS)
A.char('shadowss_hurt', rects=[(22, 225, 30, 35), (55, 226, 29, 34), (87, 224, 30, 36)], ms=[70, 90, 90], **SS)
A.char('shadowss_pose', rects=[(413, 107, 31, 35), (447, 107, 29, 35)], ms=[120, 400], repeat=-1, anchor='mid', **SS)
A.char('shadowss_charge', rects=[(87, 391, 28, 39), (118, 390, 26, 40)], ms=80, repeat=-1, anchor='mid', **SS)
A.char('shadowss_chop', rects=[(22, 347, 34, 34), (59, 349, 31, 32), (93, 349, 31, 32), (127, 348, 31, 33)], ms=[60, 45, 45, 50], **SS)
A.char('shadowss_punch', rects=[(22, 615, 26, 34), (51, 615, 26, 34), (80, 616, 25, 33), (108, 616, 33, 33), (144, 613, 32, 36), (179, 613, 34, 36)], ms=[35, 35, 50, 40, 60, 60], **SS)
# gewonnen: hand door zijn stekels, een veeg opzij, en hij wijst naar wat er van de vijand over is
A.char('shadowss_win', rects=[(51, 615, 26, 34), (80, 616, 25, 33), (108, 616, 33, 33), (144, 613, 32, 36), (179, 613, 34, 36)], ms=[260, 170, 60, 90, 720], **SS)
A.char('shadowss_rocket', rects=[(282, 849, 35, 35), (320, 851, 28, 33), (350, 851, 35, 33), (388, 851, 30, 33), (421, 853, 31, 31), (455, 849, 30, 35), (488, 849, 29, 35)], ms=[40, 32, 32, 32, 50, 50, 60], **SS)
A.char('shadowss_throw', rects=[(136, 735, 34, 38), (173, 735, 33, 38), (209, 741, 26, 32), (238, 743, 27, 30), (268, 739, 24, 34)], ms=[60, 60, 60, 80, 70], **SS)
A.char('shadowss_roar', rects=[(62, 537, 35, 36), (100, 534, 27, 39)], ms=[110, 110], anchor='mid', **SS)
A.char('shadowss_scream', rects=[(497, 534, 27, 39)], ms=80, repeat=-1, anchor='mid', **SS)
A.char('shadowss_out', rects=[(75, 111, 26, 32), (104, 109, 32, 34), (139, 109, 32, 34), (174, 119, 33, 24)], ms=30, anchor='mid', **SS)
A.char('shadowss_in', rects=[(210, 119, 33, 24), (246, 119, 33, 24), (282, 114, 30, 29), (348, 108, 27, 35)], ms=30, anchor='mid', **SS)
# de transformatie: hij tuimelt, wordt lichter, helemaal wit, en is dan goud
A.char('shadowss_tumble', rects=[(39, 18, 31, 26), (73, 15, 31, 29), (107, 11, 35, 33), (145, 6, 40, 38), (188, 12, 33, 32)], ms=60, anchor='mid', **SS)
A.char('shadowss_change', rects=[(224, 13, 33, 31), (260, 8, 27, 36), (290, 10, 31, 34), (324, 8, 22, 36)], ms=[80, 80, 80, 120], anchor='mid', **SS)
A.char('shadowss_born', rects=[(383, 4, 31, 39), (417, 4, 33, 39), (453, 4, 31, 39), (487, 4, 33, 39)], ms=[80, 90, 100, 120], anchor='mid', **SS)
A.fx('sdx_boom', [cut(ss, *r) for r in [(43, 984, 48, 37), (94, 986, 43, 35), (140, 966, 48, 55), (191, 964, 46, 57), (240, 962, 44, 59), (287, 965, 44, 56)]], [50, 60, 70, 80, 80, 90], bottom=True)
A.fx('sdx_bust', [cut(ss, 16, 869, 82, 80)], 100)

# cut-in voor Super Shadow: de grote tekening van gewone Shadow, met een rood randje (anders valt zwart op zwart weg)
art = np.array(cut(sb, 1085, 1874, 142, 140))
big = np.zeros((art.shape[0] + 4, art.shape[1] + 4, 4), np.uint8)
big[2:-2, 2:-2] = art
m = big[:, :, 3] > 0
edge = np.zeros_like(m)
for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    edge |= np.roll(m, (dy, dx), (0, 1))
big[edge & ~m] = (255, 70, 84, 255)
Image.fromarray(big).save(os.path.join(OUT, 'cutin', 'shadowbase.png'), optimize=True)

A.save(OUT, 'shadowkit', 'Shadow: Sonic Battle, ripped by QuadFactor; Super Shadow: Shadow Mastah (Pixeltendo Sonic Battle Project)')

"""De moves van Amy (basis en Move Upgrades): atlas 'amyfx'.

Gebruik: python tools/build_amy_moves.py "<map 'Sonic rogue sprites'>" "<map met de Advance 2-sheet (gif)>" src/assets
Nodig: numpy en Pillow (zie _moveatlas.py).

Bronnen (allemaal officiele sprites):
- character sprites/Amy/10042.png   Sonic Battle, ripped by QuadFactor: bokshandschoenen, alle hamerslagen, Girl Tornado, de roze
                                    tornado's, Gift (kushand) en het cadeautje
- character sprites/Amy/7148.png    Sonic Advance 3, ripped by Ren "Foxx" Ramos: de reuzenhamer, de pirouette met harten, de ballonnen,
                                    pogo op de hamer, juichen en uitpuffen
- Sonic Advance 2 Amy (gif), ripped by Daniel Sidney: hamerslag met harten, jongleren met de hamer, kushand, de harten
"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from _label import label
from _moveatlas import MoveAtlas, cut, load

SRC, A2DIR, OUT = sys.argv[1:4]
D = os.path.join(SRC, 'character sprites', 'Amy')
sb = load(os.path.join(D, '10042.png'), [(0, 112, 112)])
s3 = load(os.path.join(D, '7148.png'))
s2 = load(os.path.join(A2DIR, 'Game Boy Advance - Sonic Advance 2 - Playable Characters - Amy Rose.gif'))
s2[s2[:, :, 3] < 128] = 0
A = MoveAtlas()
SB = dict(sheet=sb, mirror=True, anchor='hair')    # (Sonic Battle en Advance 2 kijken naar rechts, Advance 3 naar links)
S2 = dict(sheet=s2, mirror=True, anchor='hair')
S3 = dict(sheet=s3, anchor='hair')


def piece(a, rect, k=0):
    """Het k-de grootste losse stuk uit een vak."""
    x, y, w, h = rect
    sub = a[y:y + h, x:x + w].copy()
    lab, n = label(sub[:, :, 3] > 0)
    order = sorted(range(1, n + 1), key=lambda i: -int((lab == i).sum()))
    sub[lab != order[k]] = 0
    ys, xs = np.nonzero(sub[:, :, 3])
    return Image.fromarray(np.ascontiguousarray(sub[ys.min():ys.max() + 1, xs.min():xs.max() + 1]))


# ------------------------------------------------------------------ bewegen
A.char('amy_sprint', rects=[(80, 230, 30, 31), (115, 231, 28, 32), (148, 230, 29, 32), (182, 231, 30, 32), (217, 230, 28, 33)], ms=45, repeat=-1, **SB)
A.char('amy_leap', rects=[(13, 274, 21, 38), (39, 275, 23, 37), (67, 276, 28, 35), (100, 279, 30, 31)], ms=55, **SB)
A.char('amy_dropin', rects=[(46, 324, 32, 32), (83, 322, 31, 34), (119, 322, 30, 34)], ms=70, repeat=-1, **SB)
A.char('amy_landing', rects=[(9, 367, 28, 30), (42, 368, 25, 29), (72, 366, 24, 31)], ms=[60, 80, 80], **SB)
A.char('amy_lunge', rects=[(65, 872, 28, 33), (99, 874, 32, 31), (136, 874, 31, 30)], ms=60, repeat=-1, **SB)
# ------------------------------------------------------------------ bokshandschoenen en hamerslagen (Sonic Battle)
A.char('amy_jab', rects=[(11, 531, 22, 33), (38, 531, 23, 33), (66, 530, 31, 34), (102, 531, 29, 33), (136, 531, 25, 33)], ms=[30, 30, 60, 50, 40], **SB)
A.char('amy_straight', rects=[(14, 574, 27, 33), (46, 574, 23, 33), (74, 574, 30, 33), (109, 574, 29, 33), (143, 575, 22, 32)], ms=[30, 35, 70, 50, 40], **SB)
A.char('amy_upper', rects=[(14, 625, 25, 30), (44, 624, 27, 31), (76, 617, 23, 38), (104, 618, 23, 37), (132, 620, 25, 35), (162, 622, 26, 33), (193, 622, 24, 33)],
       ms=[40, 45, 80, 70, 60, 50, 60], **SB)
A.char('amy_crush', rects=[(11, 665, 30, 33), (46, 665, 32, 33), (83, 666, 31, 32), (119, 666, 39, 32), (163, 666, 48, 32), (216, 665, 39, 33), (260, 664, 48, 34), (313, 666, 40, 32),
                           (358, 668, 46, 33), (409, 667, 43, 33), (457, 666, 35, 34), (497, 666, 34, 34)], ms=[45, 40, 35, 35, 35, 35, 35, 40, 70, 70, 80, 90], **SB)
A.char('amy_upswing', rects=[(13, 716, 22, 36), (40, 714, 24, 38), (69, 715, 24, 37), (98, 718, 29, 34), (132, 719, 39, 41), (176, 719, 46, 41), (227, 713, 36, 45), (268, 713, 45, 39),
                             (318, 714, 26, 38), (363, 716, 27, 36), (395, 717, 25, 35), (425, 718, 25, 34)], ms=[40, 40, 35, 35, 35, 45, 60, 60, 60, 60, 60, 60], **SB)
A.char('amy_airslam', rects=[(12, 814, 36, 38), (53, 813, 34, 39), (92, 812, 35, 40), (132, 808, 23, 45), (160, 817, 37, 43), (202, 817, 38, 41), (245, 822, 37, 36), (287, 822, 22, 35), (314, 824, 29, 30)],
       ms=[45, 45, 45, 60, 45, 70, 90, 70, 70], **SB)
A.char('amy_dunk', rects=[(13, 924, 31, 33), (49, 921, 28, 35), (82, 925, 29, 31), (116, 925, 28, 31), (149, 917, 41, 40), (195, 917, 38, 43), (238, 919, 37, 41), (280, 926, 36, 34), (321, 925, 30, 33)],
       ms=[40, 45, 40, 40, 45, 45, 70, 80, 70], **SB)
A.char('amy_spinup', rects=[(12, 971, 20, 32), (37, 970, 22, 33), (64, 971, 29, 32)], ms=[60, 60, 60], **SB)
A.char('amy_spinloop', rects=[(98, 972, 48, 31), (151, 972, 39, 31), (195, 972, 48, 31), (248, 972, 42, 31)], ms=34, repeat=-1, **SB)
A.char('amy_spinout', rects=[(295, 972, 48, 31), (348, 971, 40, 32), (393, 973, 46, 33), (444, 973, 43, 33), (492, 972, 35, 34), (532, 972, 34, 34), (571, 972, 21, 32), (597, 972, 27, 32)],
       ms=[40, 40, 50, 60, 90, 90, 60, 60], **SB)
A.char('amy_airspin', rects=[(99, 1016, 48, 31), (152, 1016, 39, 31), (196, 1016, 48, 31), (249, 1016, 42, 31)], ms=34, repeat=-1, **SB)
# kushand: adem halen, en de hartjes blazen
A.char('amy_blowkiss', rects=[(9, 1199, 31, 35), (45, 1200, 29, 34), (79, 1201, 22, 33), (111, 1201, 26, 33), (155, 1201, 21, 33), (193, 1201, 23, 33), (221, 1202, 21, 32), (247, 1203, 23, 31),
                              (275, 1204, 24, 30), (304, 1203, 21, 31), (330, 1202, 21, 32)], ms=[60, 70, 80, 90, 90, 70, 60, 60, 110, 60, 60], **SB)
A.char('amy_hug', rects=[(45, 488, 21, 33), (71, 488, 22, 33), (98, 488, 22, 33), (71, 488, 22, 33)], ms=90, repeat=-1, **SB)

# ------------------------------------------------------------------ de reuzenhamer (Advance 3)
A.char('amy_biglift', rects=[(790, 504, 43, 60), (840, 500, 34, 61)], ms=90, repeat=-1, **S3)
A.char('amy_bigspin', rects=[(891, 504, 48, 54), (947, 518, 49, 33), (9, 581, 47, 38), (67, 586, 49, 33), (127, 568, 34, 58)], ms=48, **S3)
A.char('amy_bigslam', rects=[(127, 568, 34, 58), (168, 578, 54, 40), (230, 572, 59, 60), (298, 575, 57, 57), (364, 577, 62, 55), (438, 598, 58, 34), (506, 601, 58, 31)],
       ms=[40, 35, 70, 70, 80, 110, 160], **S3)
A.char('amy_bigstand', rects=[(438, 598, 58, 34), (506, 601, 58, 31)], ms=160, repeat=-1, **S3)
# pirouette met harten, en dan de hamer op haar schouder
A.char('amy_pirouette', rects=[(9, 1736, 52, 36), (78, 1736, 41, 36), (139, 1736, 30, 36), (190, 1735, 52, 37), (258, 1736, 47, 36), (323, 1736, 29, 36), (359, 1736, 34, 36)], ms=55, repeat=-1, **S3)
A.char('amy_shoulder', rects=[(609, 1736, 41, 36), (659, 1734, 38, 38), (709, 1732, 39, 40), (753, 1734, 39, 38), (797, 1735, 39, 37), (929, 1734, 41, 38), (981, 1735, 41, 37), (929, 1734, 41, 38)],
       ms=[60, 60, 60, 60, 120, 90, 90, 160], **S3)
A.char('amy_balloon', rects=[(757, 365, 21, 61), (793, 364, 26, 64), (828, 364, 26, 64), (863, 364, 26, 64), (900, 364, 26, 64), (937, 364, 26, 64), (968, 364, 24, 64)], ms=80, repeat=-1, **S3)
A.char('amy_pogo', rects=[(604, 847, 23, 40), (638, 845, 34, 40), (682, 846, 35, 36), (725, 845, 23, 42)], ms=50, **S3)
A.char('amy_riser', rects=[(758, 847, 36, 39), (808, 846, 38, 45), (861, 837, 39, 50), (913, 840, 40, 52), (967, 838, 39, 50)], ms=[45, 40, 60, 80, 120], **S3)
A.char('amy_airturn', rects=[(214, 847, 40, 32), (268, 847, 24, 32), (307, 847, 40, 32), (357, 851, 37, 29), (410, 851, 21, 29), (446, 851, 37, 29)], ms=36, repeat=-1, **S3)
A.char('amy_hooray', rects=[(150, 1798, 29, 34), (184, 1795, 33, 37), (235, 1780, 22, 52), (269, 1781, 23, 51), (306, 1796, 37, 36), (352, 1794, 33, 38)], ms=[70, 60, 90, 90, 80, 90], **S3)
A.char('amy_tired', rects=[(47, 1802, 18, 30), (83, 1804, 18, 28)], ms=170, repeat=-1, **S3)
# ------------------------------------------------------------------ Advance 2: hamerslag met harten, jongleren, kusje
A.char('amy_heartslam', rects=[(406, 208, 26, 41), (434, 208, 30, 41), (466, 208, 41, 41), (509, 208, 44, 41), (555, 208, 45, 42), (602, 208, 36, 41), (640, 205, 27, 44), (669, 204, 46, 45),
                               (717, 200, 45, 49), (1, 260, 45, 49), (48, 260, 45, 49), (95, 262, 48, 47), (145, 262, 49, 47)], ms=[35, 35, 35, 35, 40, 45, 60, 45, 50, 55, 60, 70, 80], **S2)
JUG = [(184, 635, 39, 34), (225, 618, 38, 51), (265, 609, 37, 60), (304, 615, 35, 54), (341, 618, 34, 51), (376, 619, 33, 50), (411, 621, 35, 48), (448, 628, 35, 41), (485, 636, 34, 33)]
A.char('amy_juggle', rects=JUG, ms=[60, 70, 70, 70, 70, 60, 60, 60, 80], **S2)
A.char('amy_wink', rects=[(554, 635, 24, 34), (580, 634, 26, 35), (668, 634, 28, 35), (698, 634, 28, 35), (728, 634, 28, 35), (758, 634, 31, 35), (2, 674, 31, 35)], ms=[50, 60, 80, 80, 80, 120, 120], **S2)
A.char('amy_twinkle', rects=[(206, 674, 25, 34), (233, 673, 19, 35), (254, 673, 34, 35), (290, 673, 33, 35)], ms=[60, 60, 140, 160], **S2)

# ------------------------------------------------------------------ effecten
A.fx('afx_tornado', [cut(sb, 14 + 64 * i, 1058, 53, 57, mirror=True) for i in range(10)], 45, -1, bottom=True)
A.fx('afx_tornadoout', [cut(sb, *r, mirror=True) for r in [(654, 1058, 53, 57), (724, 1079, 32, 34), (777, 1080, 32, 32), (829, 1087, 29, 23)]], 55, bottom=True)
A.fx('afx_airtornado', [cut(sb, 14 + 64 * i, 1132, 53, 42, mirror=True) for i in range(10)], 45, -1)
# cadeautje: uit het niets, en dan dansen
A.fx('afx_giftin', [cut(sb, *r) for r in [(31, 1284, 10, 24), (49, 1289, 18, 14), (75, 1287, 16, 18)]], 55, bottom=True)
A.fx('afx_gift', [cut(sb, *r) for r in [(99, 1286, 12, 19), (148, 1288, 14, 16), (118, 1290, 18, 13), (148, 1288, 14, 16)]], [130, 110, 130, 110], -1, bottom=True)
# harten in drie maten (Advance 2)
HEARTS = [cut(s2, *r) for r in [(12, 260, 15, 13), (108, 262, 11, 10), (594, 279, 7, 6)]]
A.fx('afx_heart', HEARTS, 100)
# en in het groen, voor genezing (rood en groen omgewisseld)
A.fx('afx_healheart', [Image.fromarray(np.ascontiguousarray(np.array(h)[:, :, [1, 0, 2, 3]])) for h in HEARTS], 100)


def pink(img):
    """Blauw effect (Sonic Battle, Sonic) in roze: wit blijft wit, hoe donkerder hoe dieper het roze."""
    a = np.array(img)
    lum = a[:, :, :3].astype(float).mean(axis=2)
    for k, ramp in enumerate([(176, 232, 255, 255, 255), (32, 72, 136, 206, 255), (112, 152, 200, 232, 255)]):
        a[:, :, k] = np.interp(lum, [90, 130, 180, 220, 250], ramp)
    return Image.fromarray(a)


son = load(os.path.join(SRC, 'character sprites', 'Sonic', '10039.png'), [(0, 112, 112), (0, 72, 72)])
for name, y0, y1, xs, ms in [('afx_quake', 2320, 2392, [66, 102, 147, 195, 248, 313, 375, 439, 505, 568, 629, 696, 766, 836, 910], 38),
                             ('afx_bounce', 2580, 2645, [60, 129, 201, 275, 349, 423, 493, 557, 622, 702, 775], 41)]:
    A.fx(name, [pink(cut(son, x, y0, x2 - x, y1 - y0, mirror=True)) for x, x2 in zip(xs, xs[1:])], ms, bottom=True)
# de hamer los, in vier standen (uit het jongleren), en de kop van de reuzenhamer met een steel eraan
A.fx('afx_hammer', [piece(s2, r, 1) for r in JUG[1:5]], 60, -1)
head = np.array(cut(s3, 506, 601, 19, 31))
h, w = head.shape[:2]
big = np.zeros((h, w + 46, 4), np.uint8)
big[:, :w] = head
mid = h // 2
for dy, col in ((-3, (24, 24, 24)), (-2, (248, 216, 80)), (-1, (248, 184, 32)), (0, (216, 144, 24)), (1, (152, 88, 8)), (2, (24, 24, 24))):
    big[mid + dy, w:w + 45] = (*col, 255)
big[mid - 3:mid + 3, w + 45] = (24, 24, 24, 255)
A.fx('afx_bighammer', [Image.fromarray(big)], 100)
A.fx('afx_bighead', [Image.fromarray(head)], 100)

A.save(OUT, 'amyfx', 'Amy from Sonic Battle, ripped by QuadFactor; from Sonic Advance 2, ripped by Daniel Sidney; from Sonic Advance 3, ripped by Ren "Foxx" Ramos')

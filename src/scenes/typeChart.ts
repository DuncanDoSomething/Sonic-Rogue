// ---------------------------------------------------------------------------
// Type-overzicht (knopje onder de ?, of T): Speed > Fly > Power > Speed, als driehoek met pijlen.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { KIT, bold, centerIn, text } from './uiKit';
import { FIGHTER_TYPES, TYPE_BEATS, TYPE_STRONG, TYPE_WEAK, type BaseType, type FighterType } from '../data/fighters';

/** opening (graden) tussen een icoon en het begin/de punt van een pijl */
const GAP = 36;
const NAME: Record<FighterType, string> = { speed: 'SPEED', fly: 'FLY', power: 'POWER', chaos: 'CHAOS' };
const COL: Record<FighterType, string> = { speed: '#6aa8ff', fly: '#ffd23a', power: '#ff6a5a', chaos: '#5af0a0' };

/** Klein knopje (zelfde stijl als ? en het menu) met drie gekleurde puntjes in een driehoek. */
export function addTypeButton(scene: Phaser.Scene, x: number, y: number, onClick: () => void) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x10131c, 0.85).fillRoundedRect(-8, -8, 16, 16, 3);
  g.lineStyle(1, 0x5a6690).strokeRoundedRect(-7.5, -7.5, 15, 15, 3);
  // drie puntjes met pijltjes ertussen
  g.lineStyle(1, 0x9ae89a, 0.9).strokeCircle(0, 0.5, 3.5);
  g.fillStyle(0x3a78ff).fillCircle(0, -3.5, 2.2);
  g.fillStyle(0xf2c230).fillCircle(3.6, 2.6, 2.2);
  g.fillStyle(0xe8443a).fillCircle(-3.6, 2.6, 2.2);
  c.add(g);
  c.setSize(16, 16).setInteractive(new Phaser.Geom.Rectangle(-6, -2, 28, 20), Phaser.Geom.Rectangle.Contains);
  c.input!.cursor = 'pointer';
  c.on('pointerdown', onClick);
  return c;
}

/** Gebogen pijl van a naar b (om het midden heen), in Heroes-stijl: dikke zwarte rand, goud, lichtrandje. */
function arrow(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, from: number, to: number) {
  // de zwarte rand van de punt steekt 3 px uit: die telt mee, zodat de punt precies op `to` eindigt
  to -= Phaser.Math.RadToDeg(3 / r);
  const at = (deg: number, rr = r) => { const a = Phaser.Math.DegToRad(deg); return new Phaser.Math.Vector2(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); };
  const n = 20;
  const arc = (rr: number, stop: number) => Array.from({ length: n + 1 }, (_, i) => at(from + (stop - from) * (i / n), rr));
  // de punt
  const end = at(to), back = at(to - 4);
  const ang = Math.atan2(end.y - back.y, end.x - back.x);
  const head = (len: number, wid: number, push = 0) => {
    const tx = end.x + Math.cos(ang) * push, ty = end.y + Math.sin(ang) * push;
    const bx = tx - Math.cos(ang) * len, by = ty - Math.sin(ang) * len;
    const nx = Math.cos(ang + Math.PI / 2) * wid, ny = Math.sin(ang + Math.PI / 2) * wid;
    return [tx, ty, bx + nx, by + ny, bx - nx, by - ny] as const;
  };
  const stop = to - 7;
  g.lineStyle(11, KIT.ink, 1).strokePoints(arc(r, stop));
  g.fillStyle(KIT.ink).fillTriangle(...head(17, 11, 3));
  g.lineStyle(6, KIT.goldDark, 1).strokePoints(arc(r, stop));
  g.lineStyle(3, KIT.gold, 1).strokePoints(arc(r - 1, stop));
  g.fillStyle(KIT.goldDark).fillTriangle(...head(12, 7.5));
  g.fillStyle(KIT.gold).fillTriangle(...head(10, 4.5, -1));
}

/** Het overzicht zelf (op het hele scherm, klik of toets sluit het). `chaos`: zit Silver in je team, dan staat zijn type eronder. */
export function buildTypeChart(scene: Phaser.Scene, W: number, H: number, chaos = false) {
  const c = scene.add.container(0, 0);
  c.add(scene.add.rectangle(0, 0, W, H, 0x05060c, 0.7).setOrigin(0).setInteractive());
  const pw = 236, ph = chaos ? 224 : 196, px = Math.round(W / 2 - pw / 2), py = Math.round(H / 2 - ph / 2) + 2;
  const g = scene.add.graphics();
  c.add(g);
  // Heroes bold venster met een gouden titelplaatje erop
  bold(g, px, py, pw, ph, KIT.blue, KIT.blueDark, 10);
  bold(g, px + 18, py - 9, 138, 18, KIT.gold, KIT.goldDark, 6);
  c.add(centerIn(text(scene, 0, 0, 'TYPE MATCHUPS', KIT.textInk), px + 18, py - 9, 138, 18, 6));

  // driehoek: Speed boven, Fly rechtsonder, Power linksonder; de pijl wijst naar wie je verslaat
  const cx = W / 2 + 4, cy = py + 100, r = 60;
  const pos: Record<BaseType, number> = { speed: -90, fly: 30, power: 150 };
  for (const t of FIGHTER_TYPES) {
    const from = pos[t], to = pos[TYPE_BEATS[t]] < from ? pos[TYPE_BEATS[t]] + 360 : pos[TYPE_BEATS[t]];
    // (zelfde opening aan beide kanten van elk icoon: drie even lange bogen op één cirkel, rotatie-symmetrisch)
    arrow(g, cx, cy, r, from + GAP, to - GAP);
  }
  c.add(text(scene, cx, cy - 6, `${TYPE_STRONG}x`, KIT.textGold, 16, '#000000', 5).setOrigin(0.5));
  c.add(text(scene, cx, cy + 11, 'damage', '#ffffff', 8, '#000000', 3).setOrigin(0.5));

  for (const t of FIGHTER_TYPES) {
    const a = Phaser.Math.DegToRad(pos[t]);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    c.add(scene.add.image(x, y, `type_${t}`).setScale(2));
    c.add(text(scene, x, y + 20, NAME[t], COL[t], 8, '#000000', 3).setOrigin(0.5, 0));
  }
  c.add(text(scene, W / 2, py + 178, `Other way: ${TYPE_WEAK}x`, '#d8def8', 8, '#000000', 3).setOrigin(0.5, 0));
  // Silver: neutraal tegen alles (zijn upgrades kunnen een move wel een gewoon type geven)
  if (chaos) {
    c.add(scene.add.image(px + 36, py + 204, 'type_chaos').setScale(1.5));
    c.add(text(scene, px + 52, py + 200, NAME.chaos, COL.chaos, 8, '#000000', 3));
    c.add(text(scene, px + 100, py + 200, 'always 1x', '#ffffff', 8, '#000000', 3));
  }
  return c;
}

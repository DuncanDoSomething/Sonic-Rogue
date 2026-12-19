// ---------------------------------------------------------------------------
// Een zone kiezen op de wereldkaart: twee plaatjes van de zones naast elkaar onderin, en (na een klik) een venster met alles
// over die zone, in tabs zoals How to Play: het zone-effect, elk onderdeel daarvan, wat Calm of Wild doet en de badniks.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { FIGHTERS } from '../data/fighters';
import type { RouteOption } from '../data/routes';
import { zoneTopics, type ZoneTopic } from '../data/zoneGuide';
import { ZONES } from '../data/zones';
import { controls } from '../controls';
import { BACKDROPS } from './Backdrop';
import { startAmbience } from './ambience';
import { backArrow } from './keyBar';
import { richText } from './richText';
import { KIT, bold, centerIn, slant, text } from './uiKit';

const W = 480, H = 270;
const ART_W = 480, ART_H = 111;
/** welk stuk van de achtergrond je ziet (bovenkant, in pixels van het plaatje van 480 x 111) */
const CROP_Y: Record<string, number> = { sunset: 30, musicplant: 30, toy: 40, twinkle: 34, iceparadise: 40, hotcrater: 50, skycanyon: 30, leafforest: 50, route99: 40 };
const int = (c: string) => Phaser.Display.Color.HexStringToColor(c);

/** Een plaatje van de achtergrond van een zone, op de helft (dus elke pixel van de game is hier 1 pixel) en twee keer zo breed. */
export function zoneArt(s: Phaser.Scene, zone: string): string {
  const key = `zoneart_${zone}`;
  if (s.textures.exists(key)) return key;
  // (de eindbaas: de ruimte van het laatste gevecht)
  const built = BACKDROPS[backdropOf(zone)].build(s, ART_H * 2), c = built.container;
  for (const o of [...c.list] as Array<Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite>) {
    // (de zoeklichten van Ice Paradise werken met een masker: hier alleen de gewone achtergrond)
    if (o.mask) { o.setVisible(false); continue; }
    if (o instanceof Phaser.GameObjects.TileSprite) { o.setSize(ART_W * 2, o.height); continue; }
    // een los plaatje loopt niet door: gespiegeld ernaast, dan sluit het altijd aan
    if (o.displayWidth >= W) c.add(s.add.image(o.x + o.displayWidth, o.y, o.texture.key, o.frame.name).setOrigin(0).setScale(o.scaleX, o.scaleY).setFlipX(true).setAlpha(o.alpha));
  }
  const dt = s.textures.addDynamicTexture(key, ART_W, ART_H)!;
  c.setScale(0.5);
  dt.draw(c, 0, 0);
  built.stop();
  c.destroy();
  return key;
}
/**
 * Het level van een zone dat beweegt: de echte achtergrond uit het gevecht met zijn sfeer (de zoeklichten van Ice Paradise,
 * sneeuw, vonkjes, ...), in `into` en alleen binnen de vorm `pts`. De achtergrond (480 x 222, zoals in het gevecht) staat met
 * zijn linkerbovenhoek op (x, y). Geeft een stop-functie terug.
 */
export function liveZone(s: Phaser.Scene, zone: string, into: Phaser.GameObjects.Container, pts: number[][], x: number, y: number): () => void {
  const mg = s.make.graphics({}, false);
  mg.fillStyle(0xffffff).fillPoints(pts.map(([px, py]) => new Phaser.Geom.Point(px, py)), true);
  const mask = mg.createGeometryMask(), bd = backdropOf(zone), b = BACKDROPS[bd].build(s, ART_H * 2);
  b.container.setPosition(x, y).setMask(mask);
  into.add(b.container);
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), bx = Math.min(...xs), by = Math.min(...ys);
  const amb = startAmbience(s, bd, { into, mask, x: bx, y: by, w: Math.max(...xs) - bx, h: Math.max(...ys) - by });
  let done = false;
  return () => { if (done) return; done = true; b.stop(); amb(true); b.container.destroy(); mg.destroy(); };
}
/** Welke achtergrond (BACKDROPS) bij een zone hoort; de eindbaas vecht in de ruimte. */
export const backdropOf = (zone: string) => zone === 'final' ? 'finalspace' : (ZONES.find(x => x.id === zone) ?? ZONES[0]).backdrop;
/** Dat plaatje, bijgesneden tot w x h met de linkerbovenhoek op (x, y). Altijd vanaf hetzelfde stuk, dus kaart en venster zijn gelijk. */
export function artBox(s: Phaser.Scene, zone: string, x: number, y: number, w: number, h: number) {
  const cx = 9, cy = Math.min(ART_H - h, CROP_Y[zone] ?? 40);
  return s.add.image(x - cx, y - cy, zoneArt(s, zone)).setOrigin(0).setCrop(cx, cy, w, h);
}
/** Donker verloop van onderen, zodat de naam goed te lezen is. */
const shade = (g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number) => g.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0, 0.75, 0.75).fillRect(x, y, w, h);

/** Goud geblokte finish-vlag van twee rijen. */
function flag(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, size: number, h: number) {
  for (let row = 0; row < 2; row++) for (let i = 0; i * size < w; i++) g.fillStyle((i + row) % 2 ? KIT.goldDark : KIT.gold).fillRect(x + i * size, y + row * h, Math.min(size, w - i * size), h);
}

function tagOf(s: Phaser.Scene, c: Phaser.GameObjects.Container, x: number, y: number, wild: boolean, w = wild ? 62 : 54, h = 14) {
  const g = s.add.graphics();
  bold(g, x, y, w, h, wild ? KIT.red : KIT.blue, wild ? KIT.redDark : KIT.blueDark, 5);
  c.add([g, centerIn(text(s, 0, 0, wild ? 'WILD!' : 'CALM', KIT.text, 8, '#000000', 3), x, y, w, h, 5)]);
}

// ---------------------------------------------------------------- de balk achter de twee zones
/** Heroes-blauw met de finish-vlag erboven, doorschijnend: je ziet de kaart er nog door. */
export function zoneBar(g: Phaser.GameObjects.Graphics, top: number) {
  g.fillGradientStyle(KIT.blue, KIT.blue, KIT.blueDark, KIT.blueDark, 0.82).fillRect(0, top + 4, W, H - top);
  g.fillStyle(0xffffff, 0.07);
  for (let x = -60; x < W; x += 14) g.fillTriangle(x + 40, top + 4, x + 47, top + 4, x + 7, H);
  g.fillStyle(0x000000).fillRect(0, top - 1, W, 1).fillRect(0, top + 5, W, 1);
  flag(g, 0, top, W, 5, 2.5);
  return g;
}

export const CARD = { w: 222, h: 58 };
/** Eén zone om te kiezen. `set(true)` = deze wijs je aan: gouden rand en in volle kleur. */
export function zoneCard(s: Phaser.Scene, x: number, y: number, o: RouteOption, on: { over: () => void; tap: (p: Phaser.Input.Pointer) => void }) {
  const { w, h } = CARD, z = ZONES.find(q => q.id === o.zone), c = s.add.container(x, y);
  const frame = s.add.graphics(), art = artBox(s, o.zone, 0, 0, w, h), g = s.add.graphics(), dim = s.add.rectangle(0, 0, w, h, 0x05061a, 0.4).setOrigin(0);
  shade(g, 0, h - 34, w, 34);
  const name = text(s, 6, h - 22, (z?.name ?? o.zone).toUpperCase(), KIT.text, 16, '#000000', 5);
  c.add([frame, art, g, dim, name]);
  tagOf(s, c, w - 70, -6, o.wild);
  const hit = s.add.zone(-4, -8, w + 8, h + 14).setOrigin(0).setInteractive({ useHandCursor: true });
  hit.on('pointerover', on.over).on('pointerdown', on.tap);
  c.add(hit);
  return { c, set: (sel: boolean) => {
    frame.clear().fillStyle(KIT.ink).fillRect(-3, -3, w + 6, h + 6).fillStyle(sel ? KIT.gold : 0xffffff, sel ? 1 : 0.55).fillRect(-2, -2, w + 4, h + 4).fillStyle(KIT.ink).fillRect(-1, -1, w + 2, h + 2);
    dim.setVisible(!sel);
    c.y = y - (sel ? 2 : 0);
  } };
}

// ---------------------------------------------------------------- het venster
/**
 * Het venster is één schuin Heroes bold-vlak (Duncan koos mock-up D, 19 dec 2026). Bovenin de kop zoals de band: bij een keuze
 * beide zones, schuin gescheiden met OR (deze beweegt, de andere is donker met een pijltje: aanklikken = daarheen), anders
 * die ene zone over de hele breedte. Eronder de tabs links (langs de schuine rand) en de pagina rechts; READY en terug onderop.
 */
const WIN = { x: 14, y: 12, w: 440, h: 238 }, HEAD = 64, LEAN_W = 12;
type Rect = { x: number; y: number; w: number; h: number };
type Zo = { zone: string; wild?: boolean };
const pts = (q: number[][]) => q.map(([px, py]) => new Phaser.Geom.Point(px, py));
const CALM_WILD = (wild: boolean) => wild ? ['Tougher enemies, more loot', '#ff8a7a'] : ['Team heals 25% on arrival', '#7cd0ff'];
const nameOf = (q: Zo) => (q.zone === 'final' ? 'FINAL ZONE' : (ZONES.find(v => v.id === q.zone)?.name ?? q.zone)).toUpperCase();
const fxOf = (q: Zo): [string, string] => { const f = ZONES.find(v => v.id === q.zone)?.effect; return f ? [f.name.toUpperCase(), f.color] : ['NO ZONE EFFECT', '#c8cee8']; };

/**
 * Alles over een zone. `pair` = er is een keuze: de andere zone, of deze links staat, en `swap` (naar de andere).
 * Op de rand: CALM / WILD! bovenop elke zone, onderaan READY en rechtsonder het pijltje terug.
 */
export function zoneWindow(s: Phaser.Scene, o: Zo, act: { ready: () => void; back: () => void; redraw: () => void }, pair?: { other: Zo; left: boolean; swap: () => void }) {
  const { x, y, w, h } = WIN, HD = HEAD, LN = LEAN_W;
  /** de linkerrand van het vak op hoogte yy (het vak helt naar rechts, zoals alle bold-vlakken) */
  const edge = (yy: number) => x + LN * (y + h - yy) / h;
  const LIST = { y: y + HD + 14, w: 122 }, PAGE = { x: x + 152, y: y + HD + 17, w: w - 164, h: h - HD - 36 };
  const c = s.add.container(0, 0), topics = zoneTopics(o.zone, o.wild), stops: Array<() => void> = [];
  const dim = s.add.rectangle(0, 0, W, H, 0x000000, 0.4).setOrigin(0).setInteractive(), g = s.add.graphics();
  const art = s.add.container(0, 0), head = s.add.container(0, 0), lines = s.add.graphics(), tags = s.add.container(0, 0);
  // eerst het bewegende level stoppen, dan pas alles weg (bij DESTROY zijn de sprites al weg, en Sunset Hill stopt zijn waterval)
  const destroy = c.destroy.bind(c);
  c.destroy = (fromScene?: boolean) => { stops.splice(0).forEach(f => f()); destroy(fromScene); };
  // ---- het vak: dikke zwarte rand, Heroes-blauw met de schuine streepjes
  slant(g, x - 3, y - 3, w + 6, h + 6, LN, KIT.ink);
  bold(g, x, y, w, h, KIT.blue, KIT.blueDark, LN);
  // ---- de kop: de zone(s) zoals op de band
  const cm = edge(y + HD / 2) + w / 2, T = cm + 13, B = cm - 13;
  const whole = [[edge(y), y], [edge(y) + w, y], [edge(y + HD) + w, y + HD], [edge(y + HD), y + HD]];
  const parts = pair ? [
    { q: pair.left ? o : pair.other, poly: [[edge(y), y], [T, y], [B, y + HD], [edge(y + HD), y + HD]], cx: (edge(y + HD) + B) / 2 - 4, top: (edge(y) + T) / 2, me: pair.left },
    { q: pair.left ? pair.other : o, poly: [[T, y], [edge(y) + w, y], [edge(y + HD) + w, y + HD], [B, y + HD]], cx: (B + edge(y + HD) + w) / 2 + 12, top: (T + edge(y) + w) / 2, me: !pair.left },
  ] : [{ q: o, poly: whole, cx: cm, top: cm, me: true }];
  // donker verloop onderin de kop (voor de namen), alleen binnen de kop
  const shadeG = s.add.graphics(), hm = s.make.graphics({}, false);
  hm.fillStyle(0xffffff).fillPoints(pts(whole), true);
  shadeG.fillGradientStyle(0, 0, 0, 0, 0, 0, 0.85, 0.85).fillRect(x, y + 14, w + LN, HD - 14).setMask(hm.createGeometryMask());
  c.once(Phaser.GameObjects.Events.DESTROY, () => hm.destroy());
  const hits: Phaser.GameObjects.Zone[] = [];
  parts.forEach(({ q, poly, cx, top, me }) => {
    const ay = y - Phaser.Math.Clamp((CROP_Y[q.zone] ?? 40) * 2 - 6, 0, ART_H * 2 - HD), ax = Math.round(cx - 240);
    if (me) stops.push(liveZone(s, q.zone, art, poly, ax, ay));
    else {
      const mg = s.make.graphics({}, false);
      mg.fillStyle(0xffffff).fillPoints(pts(poly), true);
      art.add(s.add.image(ax, ay, zoneArt(s, q.zone)).setOrigin(0).setScale(2).setMask(mg.createGeometryMask()));
      c.once(Phaser.GameObjects.Events.DESTROY, () => mg.destroy());
    }
    const [fx, fc] = fxOf(q), name = text(s, Math.round(cx), y + HD - 39, nameOf(q), KIT.text, 16, '#000000', 5).setOrigin(0.5, 0);
    head.add(name);
    if (!pair && q.wild !== undefined) {
      // (één zone, maar wel Calm of Wild: wat dat doet naast het effect)
      const [cw, cc] = CALM_WILD(q.wild), a = text(s, 0, y + HD - 18, fx, fc, 8, '#000000', 3), b = text(s, 0, y + HD - 18, cw, cc, 8, '#000000', 3), x0 = Math.round(cx - (a.width + 14 + b.width) / 2);
      head.add([a.setX(x0), b.setX(x0 + a.width + 14)]);
    } else head.add(text(s, Math.round(cx), y + HD - 18, fx, fc, 8, '#000000', 3).setOrigin(0.5, 0));
    if (q.wild !== undefined) tagOf(s, tags, Math.round(top - (q.wild ? 36 : 32)), y - 9, q.wild, q.wild ? 72 : 64, 18);
    if (!me && pair) {
      // donker, met een pijltje naar buiten (dat heen en weer wipt); aanklikken = die zone
      const dm = s.add.graphics(), dir = pair.left ? 1 : -1, ch = s.add.graphics(), hx = dir > 0 ? edge(y + 14) + w - 18 : edge(y + 14) + 18;
      const paintDim = (over: boolean) => dm.clear().fillStyle(0x05061a, over ? 0.3 : 0.6).fillPoints(pts(poly), true);
      paintDim(false);
      ch.fillStyle(KIT.ink).fillTriangle(hx + dir * 7 + 1, y + 14, hx - dir * 5 + 1, y + 5, hx - dir * 5 + 1, y + 23);
      ch.fillStyle(0xffffff).fillTriangle(hx + dir * 7, y + 13, hx - dir * 5, y + 4, hx - dir * 5, y + 22);
      s.tweens.addCounter({ from: 0, to: 3, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: t => ch.setX(dir * Math.round(t.getValue() ?? 0)) });
      const xs = poly.map(v => v[0]), hz = s.add.zone(Math.min(...xs), y, Math.max(...xs) - Math.min(...xs), HD).setOrigin(0).setInteractive({ useHandCursor: true });
      hz.on('pointerover', () => paintDim(true)).on('pointerout', () => paintDim(false)).on('pointerdown', () => pair.swap());
      head.add([dm, ch]);
      hits.push(hz);
    }
  });
  // onder de kop een zwarte lijn met goud erin (zoals de scheiding), langs de schuine rand; bij een keuze de scheiding met OR
  const band = (y1: number, y2: number, col: number) => lines.fillStyle(col).fillPoints(pts([[edge(y1), y1], [edge(y1) + w, y1], [edge(y2) + w, y2], [edge(y2), y2]]), true);
  band(y + HD - 2, y + HD + 3, KIT.ink);
  band(y + HD, y + HD + 1, KIT.gold);
  if (pair) {
    lines.lineStyle(7, KIT.ink).lineBetween(T, y, B, y + HD).lineStyle(2, KIT.gold).lineBetween(T, y, B, y + HD);
    const my = y + HD / 2;
    lines.fillStyle(KIT.ink).fillCircle(cm, my, 13).fillStyle(KIT.gold).fillCircle(cm, my, 11).fillStyle(KIT.goldDark).slice(cm, my, 11, 0, Math.PI, false).fillPath();
  }
  // ---- tabs links (langs de schuine rand), pagina rechts
  const tabs = s.add.container(0, 0), page = s.add.container(0, 0), step = Math.min(19, Math.floor((h - HD - 30) / topics.length)), th = step - 4;
  const tabX = (i: number) => Math.round(edge(LIST.y + i * step + th) + 9);
  let cur = 0;
  const zones: Phaser.GameObjects.Zone[] = topics.map((_, i) => s.add.zone(tabX(i) - 8, LIST.y + i * step - 2, LIST.w + 18, step).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerdown', () => select(i)));
  const draw = () => {
    tabs.removeAll(true); page.removeAll(true);
    const tg = s.add.graphics();
    tabs.add(tg);
    topics.forEach((t, i) => {
      const on = i === cur, ty = LIST.y + i * step, tx = tabX(i) + (on ? 6 : 0), tc = int(t.col);
      bold(tg, tx, ty, LIST.w, th, tc.clone().darken(on ? 4 : 44).color, tc.clone().darken(on ? 40 : 66).color, 5, on ? KIT.paper : KIT.ink);
      const mark = topicIcon(s, t, tx + 13, ty + th / 2, 1);
      if (mark) tabs.add(mark);
      tabs.add(centerIn(text(s, 0, 0, t.name, on ? KIT.text : '#c8cee8', 8, '#000000', 3), tx, ty, LIST.w, th, 5, mark ? 14 : 0));
    });
    drawPage(s, page, topics[cur], PAGE);
    zones.forEach(q => c.bringToTop(q));
    act.redraw();
  };
  const select = (i: number) => { const n = Phaser.Math.Wrap(i, 0, topics.length); if (n === cur) return; cur = n; audio.sfx('cursormove'); draw(); };
  // ---- onderop: READY in het midden, het pijltje terug rechtsonder
  const ready = s.add.container(W / 2 - 108, y + h - 12), rg = s.add.graphics(), bits: Phaser.GameObjects.GameObject[] = [];
  const paint = (over: boolean) => {
    bits.splice(0).forEach(q => q.destroy());
    rg.clear();
    bold(rg, 0, 0, 208, 23, over ? 0xfff27a : KIT.gold, over ? 0xffb000 : KIT.goldDark, 8);
    bits.push(text(s, 108, 4, 'READY!', KIT.textInk, 16).setOrigin(0.5, 0));
    if (controls.look !== 'touch') bits.push(text(s, 194, 8, controls.name('z'), '#8a4a00', 8));
    ready.add(bits);
    act.redraw();
  };
  const rz = s.add.zone(-8, -6, 232, 40).setOrigin(0).setInteractive({ useHandCursor: true });
  ready.add([rg, rz]);
  rz.on('pointerover', () => paint(true)).on('pointerout', () => paint(false)).on('pointerdown', act.ready);
  const arrow = backArrow(s, x + w - 72, y + h - 8, act.back, [10, 8, 10, 10], false, 48);
  // (op het venster zelf tikken doet niks, ernaast gaat terug)
  const block = s.add.zone(x, y - 10, w + LN, h + 22).setOrigin(0).setInteractive();
  dim.on('pointerdown', act.back);
  c.add([dim, block, g, art, shadeG, head, lines, ...(pair ? [centerIn(text(s, 0, 0, 'OR', KIT.textInk, 8), cm - 11, y + HD / 2 - 6, 22, 12)] : []), tags, ...hits, tabs, page, ...zones, ready, arrow]);
  draw();
  paint(false);
  c.once(Phaser.GameObjects.Events.DESTROY, controls.onChange(() => paint(false)));
  return { c, move: (d: number) => select(cur + d) };
}

/** Een badnik met zijn voeten op (x, y), passend in w x h. */
function badnik(s: Phaser.Scene, id: string, x: number, y: number, w: number, h: number) {
  const d = FIGHTERS[id], sp = s.add.sprite(x, y, d.atlas, `${d.animPrefix}_idle_0`).setOrigin(0.5, 1);
  sp.setScale(Math.min(1, h / sp.height, w / sp.width)).setFlipX(!!d.facesRight);
  if (s.anims.exists(`${d.animPrefix}_idle`)) sp.play(`${d.animPrefix}_idle`);
  return sp;
}
/** Een noot of een gacha-bal, voor op de tab (k = 1) en groot op de pagina. */
function topicIcon(s: Phaser.Scene, t: ZoneTopic, x: number, y: number, k: number) {
  if (t.note) return s.add.image(x, y, `note_${t.note}`).setTint(k > 1 ? int(t.col).color : 0xffffff).setScale(k);
  if (t.ball === undefined) return undefined;
  const g = s.add.graphics(), r = k > 1 ? 13 : 4;
  g.fillStyle(0x000000).fillCircle(x, y, r + (k > 1 ? 2 : 1)).fillStyle(0xf4f4ff).fillCircle(x, y, r);
  g.fillStyle(t.ball).slice(x, y, r, Math.PI, 0, false).fillPath();
  if (k > 1) g.fillStyle(0x000000, 0.5).fillRect(x - r, y - 1, r * 2, 2);
  g.fillStyle(0xffffff, 0.85).fillRect(x - r / 2, y - r / 2 - 1, k > 1 ? 4 : 2, k > 1 ? 4 : 2);
  return g;
}
/** De pagina rechts (bold): een donker vlak, de titel als tabje in de kleur van het onderwerp op de bovenrand, en de uitleg. */
function drawPage(s: Phaser.Scene, c: Phaser.GameObjects.Container, t: ZoneTopic, { x, y, w, h }: Rect) {
  const g = s.add.graphics(), tc = int(t.col), title = text(s, 0, 0, t.title ?? t.name, KIT.text, 8, '#000000', 3), tw = title.width + 22;
  bold(g, x, y, w, h, 0x16206a, 0x080c30, 6);
  bold(g, x + 12, y - 9, tw, 15, tc.clone().darken(8).color, tc.clone().darken(46).color, 5);
  centerIn(title, x + 12, y - 9, tw, 15, 5);
  c.add([g, title]);
  if (t.side) c.add(text(s, x + w - 4, y + 5, t.side, KIT.textGold, 8, '#000000', 3).setOrigin(1, 0));
  if (t.foes) {
    // de badniks: sprite, type en naam, in twee kolommen
    const rows = Math.ceil(t.foes.length / 2), rh = Math.min(36, Math.floor((h - 14) / Math.max(1, rows)));
    t.foes.forEach((id, i) => {
      const d = FIGHTERS[id], bx = x + 10 + (i % 2) * (w / 2 - 4), by = y + 10 + Math.floor(i / 2) * rh;
      c.add([badnik(s, id, bx + 16, by + rh - 4, 32, rh - 5), s.add.image(bx + 41, by + rh / 2 - 1, `type_${d.type}`)]);
      richText(s, bx + 51, by + rh / 2 - (d.name.length > 9 && d.name.includes(' ') ? 11 : 6), d.name, 10, 10, '#ffffff', c, undefined, '#000000');
    });
    return;
  }
  const icon = topicIcon(s, t, x + w - 26, y + 34, t.note ? 3 : 2), cols = Math.floor((w - 22) / 8) - (icon ? 5 : 0);
  if (icon) c.add(icon);
  let ty = y + 15;
  for (const p of t.text) ty += richText(s, x + 10, ty, p, cols, 12, '#ffffff', c, undefined, '#000000') * 12 + 7;
}

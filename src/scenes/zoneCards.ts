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
  const z = ZONES.find(x => x.id === zone) ?? ZONES[0], built = BACKDROPS[z.backdrop].build(s, ART_H * 2), c = built.container;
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
/** het venster, de kop erin, de tabs links en de pagina rechts */
const WIN = { x: 18, y: 24, w: 444, h: 214 }, HEAD = 40;
const LIST = { x: WIN.x + 9, y: WIN.y + HEAD + 12, w: 122 }, PAGE = { x: WIN.x + 146, y: WIN.y + HEAD + 10, w: WIN.w - 158, h: WIN.h - HEAD - 26 };

/** Alles over een zone. Op de rand: links WILD / CALM, rechts het pijltje terug en onderaan READY. */
export function zoneWindow(s: Phaser.Scene, o: { zone: string; wild?: boolean }, act: { ready: () => void; back: () => void; redraw: () => void }) {
  const { x, y, w, h } = WIN, c = s.add.container(0, 0), z = ZONES.find(q => q.id === o.zone), e = z?.effect, topics = zoneTopics(o.zone, o.wild);
  const col = e ? int(e.color) : Phaser.Display.Color.ValueToColor(0x5a8aff), edge = col.clone().lighten(5).color;
  const dim = s.add.rectangle(0, 0, W, H, 0x000000, 0.4).setOrigin(0).setInteractive(), g = s.add.graphics();
  // rand in de kleur van het effect, en een doorschijnend vak: de kaart blijft er vaag achter te zien
  g.fillStyle(KIT.ink).fillRect(x - 3, y - 3, w + 6, 3).fillRect(x - 3, y + h, w + 6, 3).fillRect(x - 3, y, 3, h).fillRect(x + w, y, 3, h);
  g.fillStyle(edge).fillRect(x - 2, y - 2, w + 4, 1).fillRect(x - 2, y + h + 1, w + 4, 1).fillRect(x - 2, y - 1, 1, h + 2).fillRect(x + w + 1, y - 1, 1, h + 2);
  const a = col.clone().darken(62).color, b = col.clone().darken(84).color;
  g.fillGradientStyle(a, a, b, b, 0.86).fillRect(x, y + HEAD, w, h - HEAD);
  // zachte schuine banen over het vak
  g.fillStyle(0xffffff, 0.035);
  for (let i = 0; i < 9; i++) { const bx = x + 30 + i * 56; g.fillPoints([{ x: Math.min(x + w, bx + 60), y: y + HEAD }, { x: Math.min(x + w, bx + 84), y: y + HEAD }, { x: Math.max(x, Math.min(x + w, bx - 26)), y: y + h }, { x: Math.max(x, bx - 50), y: y + h }], true); }
  // ---- de kop: dezelfde achtergrond als op de kaart, met de badniks die er wonen
  const head = s.add.container(0, 0), hg = s.add.graphics();
  head.add([artBox(s, o.zone, x, y, w, HEAD), hg]);
  shade(hg, x, y + 8, w, HEAD - 8);
  hg.fillStyle(KIT.ink).fillRect(x, y + HEAD - 1, w, 7);
  flag(hg, x, y + HEAD, w, 4, 2);
  const name = text(s, x + 12, y + 18, (z?.name ?? o.zone).toUpperCase(), KIT.text, 16, '#000000', 5);
  head.add(name);
  const foes = z?.enemies ?? [], from = x + name.width + 24, to = x + w - 10, slot = Math.min(42, (to - from) / Math.max(1, foes.length));
  foes.forEach((id, i) => head.add(badnik(s, id, to - (foes.length - i - 0.5) * slot, y + HEAD - 2, slot + 8, 34)));
  // ---- tabs links, pagina rechts
  const tabs = s.add.container(0, 0), page = s.add.container(0, 0), step = Math.min(19, Math.floor((h - HEAD - 24) / topics.length));
  let cur = 0;
  const zones: Phaser.GameObjects.Zone[] = topics.map((_, i) => s.add.zone(LIST.x - 8, LIST.y + i * step - 2, LIST.w + 18, step).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerdown', () => select(i)));
  const draw = () => {
    tabs.removeAll(true); page.removeAll(true);
    const tg = s.add.graphics();
    tabs.add(tg);
    topics.forEach((t, i) => {
      const on = i === cur, ty = LIST.y + i * step, tx = LIST.x + (on ? 6 : 0), th = step - 4, tc = int(t.col);
      slant(tg, tx - (on ? 2 : 1), ty - (on ? 2 : 1), LIST.w + (on ? 4 : 2), th + (on ? 4 : 2), 5, on ? KIT.paper : KIT.ink);
      slant(tg, tx, ty, LIST.w, th, 5, tc.clone().darken(on ? 12 : 42).color, tc.clone().darken(on ? 48 : 68).color);
      if (on) tg.fillStyle(0xffffff, 0.35).fillRect(tx + 6, ty + 1, LIST.w - 4, 1);
      const mark = topicIcon(s, t, tx + 13, ty + th / 2, 1);
      if (mark) tabs.add(mark);
      tabs.add(centerIn(text(s, 0, 0, t.name, on ? KIT.text : '#c8cee8', 8, '#000000', 3), tx, ty, LIST.w, th, 5, mark ? 14 : 0));
    });
    drawPage(s, page, topics[cur]);
    zones.forEach(q => c.bringToTop(q));
    act.redraw();
  };
  const select = (i: number) => { const n = Phaser.Math.Wrap(i, 0, topics.length); if (n === cur) return; cur = n; audio.sfx('cursormove'); draw(); };
  // ---- op de rand: WILD / CALM, terug en READY
  if (o.wild !== undefined) tagOf(s, head, x + 14, y - 10, o.wild, 74, 17);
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
  const arrow = backArrow(s, x + w - 92, y - 10, act.back, [12, 12, 16, 10], false, 78);
  // (op het venster zelf tikken doet niks, ernaast gaat terug)
  const block = s.add.zone(x, y - 10, w, h + 22).setOrigin(0).setInteractive();
  dim.on('pointerdown', act.back);
  c.add([dim, block, g, head, tabs, page, ...zones, ready, arrow]);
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
/** De pagina rechts: een kop in de kleur van het onderwerp, en de uitleg met wat lucht ertussen. */
function drawPage(s: Phaser.Scene, c: Phaser.GameObjects.Container, t: ZoneTopic) {
  const { x, y, w, h } = PAGE, g = s.add.graphics(), tc = int(t.col);
  g.fillStyle(0x05061a, 0.62).fillRect(x, y, w, h);
  g.fillGradientStyle(tc.clone().darken(15).color, tc.clone().darken(15).color, tc.clone().darken(55).color, tc.clone().darken(55).color, 1).fillRect(x, y, w, 17);
  g.fillStyle(0xffffff, 0.35).fillRect(x, y, w, 1).fillStyle(KIT.ink).fillRect(x, y + 17, w, 1);
  c.add([g, text(s, x + 9, y + 3, t.title ?? t.name, KIT.text, 8, '#000000', 3)]);
  if (t.side) c.add(text(s, x + w - 5, y + 3, t.side, KIT.textGold, 8, '#000000', 3).setOrigin(1, 0));
  if (t.foes) {
    // de badniks: sprite, type en naam, in twee kolommen
    const rows = Math.ceil(t.foes.length / 2), rh = Math.min(36, Math.floor((h - 22) / Math.max(1, rows)));
    t.foes.forEach((id, i) => {
      const d = FIGHTERS[id], bx = x + 8 + (i % 2) * (w / 2 - 2), by = y + 22 + Math.floor(i / 2) * rh;
      c.add([badnik(s, id, bx + 16, by + rh - 4, 32, rh - 5), s.add.image(bx + 41, by + rh / 2 - 1, `type_${d.type}`)]);
      richText(s, bx + 51, by + rh / 2 - (d.name.length > 9 && d.name.includes(' ') ? 11 : 6), d.name, 10, 10, '#ffffff', c, undefined, '#000000');
    });
    return;
  }
  const icon = topicIcon(s, t, x + w - 26, y + 40, t.note ? 3 : 2), cols = Math.floor((w - 18) / 8) - (icon ? 5 : 0);
  if (icon) c.add(icon);
  let ty = y + 26;
  for (const p of t.text) ty += richText(s, x + 7, ty, p, cols, 12, '#ffffff', c, undefined, '#000000') * 12 + 7;
}

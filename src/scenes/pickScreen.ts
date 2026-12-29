// ---------------------------------------------------------------------------
// "Voor wie?"-scherm bij rewards en de shop: bovenaan het item dat je geeft, daaronder grote tegels om uit te kiezen
// (je team met wat het item voor hem doet, een move, je inzet, of je relics). Zelfde stijl als het New Move-scherm.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { HERO_COLORS, KIT, bold, boldBar, medallion, slant, text, titleBanner, centerIn } from './uiKit';
import { richText, wrapChars, RICH } from './richText';
import { costLabel, hitsLabel } from '../data/moveLabels';
import { markHud } from './battleCamera';
import { audio } from '../audio';
import { onlyPicks } from '../controls';
import { BACK, keyBar } from './keyBar';
import { MAX_BOOST, MOVES, movePower, type Fighter } from '../data/fighters';

const W = 480, H = 270;
const dark = (c: number, n: number) => Phaser.Display.Color.ValueToColor(c).darken(n).color;

/** Wat je geeft: staat bovenaan in de kleur van zijn tier. */
export interface PickItem { name: string; desc: string; color: number; icon: (x: number, y: number, size: number) => Phaser.GameObjects.GameObject; tag?: string }
/** Eén keuze. `draw` tekent de tegel in `c` vanaf (0, 0). */
export interface PickTile { w: number; h: number; draw: (c: Phaser.GameObjects.Container) => void; disabled?: string; item?: PickItem }
export interface PickOptions {
  title: string; titleColors?: [number, number]; item: PickItem; question: string; tiles: PickTile[]; cols?: number; gap?: number;
  /** wat Z doet ("GIVE") */
  verb?: string;
  /** X mag terug (anders moet je kiezen) */
  cancel: boolean;
  /** extra knop onderin ("PUT IN BAG"); geeft index tiles.length terug */
  extra?: { label: string; disabled?: boolean };
  /** zo lang telt een druk op Z nog niet */
  wait: number;
}

/** Geeft de index van de gekozen tegel, tiles.length voor de extra knop, of -1 bij terug. */
export function pickScreen(s: Phaser.Scene, o: PickOptions): { key: (k: string) => void; done: Promise<number> } {
  const c = markHud(s.add.container(0, 0).setDepth(60));
  c.add(s.add.rectangle(0, 0, W, H, 0x05061a, 0.92).setOrigin(0).setInteractive());
  const ban = titleBanner(s, o.title, ...(o.titleColors ?? [KIT.blue, KIT.blueDark]));
  c.add([ban.g, ban.t]);
  let resolve!: (i: number) => void;
  const done = new Promise<number>(r => { resolve = r; });
  const readyAt = performance.now() + o.wait;
  const n = o.tiles.length, EXTRA = n, cols = o.cols ?? Math.min(3, n), gap = o.gap ?? 14;
  let sel = Math.max(0, o.tiles.findIndex(t => !t.disabled)), picked = false;

  // (het vak groeit mee met de langste uitleg, bijv. van je relics; de rest schuift dan omlaag)
  const lines = (t: string) => wrapChars(t.replace(/\{[a-z/]\}/g, ''), 29).length;
  const more = Math.max(0, Math.max(lines(o.item.desc), ...o.tiles.map(t => t.item ? lines(t.item.desc) : 0)) - 2) * 11;
  // ---- het item: medaillon, naam op een witte balk, uitleg eronder
  const head = s.add.container(0, 0);
  c.add(head);
  const drawItem = (it: PickItem) => {
    head.removeAll(true);
    const x = 92, y = 52, w = 300, h = 46 + more, g = s.add.graphics();
    bold(g, x, y, w, h, it.color, dark(it.color, 45), 8);
    medallion(g, x + 28, y + 23, 15);
    // (korter als er een tabje met de zeldzaamheid naast zit)
    const nw = Math.max(it.name.length * 8 + 14, Math.min(190, it.tag ? w - 79 - it.tag.length * 8 : 190));
    bold(g, x + 52, y + 4, nw, 14, KIT.paper, KIT.paperDark, 4);
    head.add([g, it.icon(x + 28, y + 23, 22), centerIn(text(s, 0, 0, it.name.toUpperCase(), '#1a2050', 8, '#ffffff', 3), x + 52, y + 4, nw, 14, 4)]);
    richText(s, x + 52, y + 22, it.desc, 29, 11, '#ffffff', head, undefined, '#000000');
    if (it.tag) {
      const tt = text(s, x + w - 4, y - 5, it.tag, KIT.text, 8, '#000000', 3).setOrigin(1, 0), tg = s.add.graphics();
      bold(tg, x + w - tt.width - 14, y - 9, tt.width + 18, 15, dark(it.color, 15), dark(it.color, 50), 5);
      centerIn(tt, x + w - tt.width - 14, y - 9, tt.width + 18, 15, 5);
      head.add([tg, tt]);
    }
  };
  // ---- de vraag op een witte balk
  const qg = s.add.graphics(), q = text(s, W / 2 + 2, 112 + more, o.question.toUpperCase(), '#1a4ad8', 8, '#ffffff', 3).setOrigin(0.5, 0);
  const qx = Math.round(W / 2 - q.width / 2 - 16);
  bold(qg, qx, 108 + more, q.width + 28, 15, KIT.paper, KIT.paperDark, 5);
  centerIn(q, qx, 108 + more, q.width + 28, 15, 5);
  c.add([qg, q]);

  // ---- de tegels, per rij gecentreerd in de ruimte tussen de vraag en de onderrand
  const rows = Math.ceil(n / cols), th = o.tiles[0].h, rowGap = Math.min(10, gap);
  const y0 = Math.round(132 + more + Math.max(0, (112 - more - rows * th - (rows - 1) * rowGap) / 2));
  const tiles = o.tiles.map((t, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
    const x = Math.round(W / 2 - (inRow * t.w + (inRow - 1) * gap) / 2 + (i % cols) * (t.w + gap)) - 3, y = y0 + row * (th + rowGap);
    const k = s.add.container(x, y), on = s.add.graphics().setVisible(false);
    slant(on, -5, -4, t.w + 10, t.h + 8, 7, KIT.gold);
    k.add(on);
    t.draw(k);
    if (t.disabled) {
      k.each((ob: Phaser.GameObjects.GameObject) => { if (ob !== on) (ob as unknown as Phaser.GameObjects.Components.Alpha).setAlpha?.(0.45); });
      const wg = s.add.graphics(), wt = text(s, t.w / 2 + 4, t.h / 2 - 4, t.disabled, KIT.text, 8, '#000000', 3).setOrigin(0.5, 0);
      const wx = Math.round(t.w / 2 - wt.width / 2 - 8);
      bold(wg, wx, t.h / 2 - 8, wt.width + 18, 15, 0x6a7090, 0x2a2e40, 5);
      centerIn(wt, wx, t.h / 2 - 8, wt.width + 18, 15, 5);
      k.add([wg, wt]);
    }
    const hit = s.add.zone(0, 0, t.w + 4, t.h).setOrigin(0).setInteractive({ useHandCursor: !t.disabled });
    hit.on('pointerover', () => go(i));
    hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (t.disabled) { audio.sfx('errorclick'); return; }
      const was = sel === i;
      go(i);
      if (!onlyPicks(p, was)) pick();
    });
    k.add(hit);
    c.add(k);
    // van onderen naar binnen, kort na elkaar
    k.y = y + 24; k.setAlpha(0);
    s.tweens.add({ targets: k, y, alpha: 1, duration: 170, delay: Math.min(8, i) * 35, ease: 'Back.easeOut' });
    return { k, on };
  });

  // ---- onderin: toetsen en de extra knop
  c.add(keyBar(s, o.extra ? 16 : W / 2, 250, [{ k: 'z', label: o.verb ?? 'GIVE' }, ...(o.cancel ? [BACK] : [])], { align: o.extra ? 'left' : 'center', down: 10 }));
  let extraOn: Phaser.GameObjects.Graphics | undefined;
  if (o.extra) {
    const ex = s.add.container(W - 158, 250), g = s.add.graphics(), off = !!o.extra.disabled;
    extraOn = s.add.graphics().setVisible(false);
    slant(extraOn, -5, -3, 148, 20, 6, KIT.gold);
    bold(g, 0, 0, 138, 14, off ? 0x50566e : KIT.blue, off ? 0x2a2e40 : KIT.blueDark, 5);
    const hit = s.add.zone(0, -8, 144, 30).setOrigin(0).setInteractive({ useHandCursor: !off });
    hit.on('pointerover', () => go(EXTRA));
    hit.on('pointerdown', () => { go(EXTRA); pick(); });
    ex.add([extraOn, g, text(s, 72, 2, o.extra.label.toUpperCase(), off ? '#9aa0b8' : KIT.text, 8, '#000000', 3).setOrigin(0.5, 0), hit]);
    c.add(ex);
  }

  const usable = (i: number) => i === EXTRA ? !!o.extra && !o.extra.disabled : !!o.tiles[i] && !o.tiles[i].disabled;
  const draw = () => {
    tiles.forEach((t, i) => { t.on.setVisible(i === sel); });
    extraOn?.setVisible(sel === EXTRA);
    const it = o.tiles[sel]?.item;
    if (it) drawItem(it);
  };
  const go = (i: number) => {
    if (picked || i === sel || !usable(i)) return;
    sel = i; audio.sfx('cursormove'); draw();
  };
  const close = (i: number) => {
    picked = true;
    s.tweens.add({ targets: c, alpha: 0, duration: 130, onComplete: () => { c.destroy(); resolve(i); } });
  };
  const pick = () => {
    if (picked || performance.now() < readyAt) return;
    if (!usable(sel)) { audio.sfx('errorclick'); return; }
    audio.sfx('confirm2');
    close(sel);
  };
  /** volgende bruikbare tegel in stappen van d */
  const step = (d: number) => { for (let i = sel + d, t = 0; t < n; t++, i += d) { const j = (i + n * 4) % n; if (usable(j)) { go(j); return; } } };
  const key = (k: string) => {
    if (picked) return;
    if (['arrowleft', 'a'].includes(k)) { if (sel === EXTRA) go(n - 1); else step(-1); }
    else if (['arrowright', 'd'].includes(k)) { if (sel !== EXTRA) step(1); }
    else if (['arrowup', 'w'].includes(k)) { if (sel === EXTRA) { const f = o.tiles.findIndex(t => !t.disabled); if (f >= 0) go(f); } else if (sel - cols >= 0) go(sel - cols); }
    else if (['arrowdown', 's'].includes(k)) { if (sel !== EXTRA && sel + cols < n) go(sel + cols); else go(EXTRA); }
    else if (['z', 'enter', ' '].includes(k)) pick();
    else if (['x', 'escape', 'backspace'].includes(k) && o.cancel) { audio.sfx('back'); close(-1); }
  };
  if (!usable(sel)) sel = EXTRA;
  drawItem(o.item);
  draw();
  c.setAlpha(0);
  s.tweens.add({ targets: c, alpha: 1, duration: 140 });
  audio.sfx('whoosh', { volume: 0.35 });
  return { key, done };
}

/** Een teamgenoot: hoofdje, level, HP en Boost, en onderin wat hij ervan krijgt ("ATK 88 > 91"). */
export function mateTile(s: Phaser.Scene, f: Fighter, preview: string, disabled?: string): PickTile {
  const w = 140, h = 88;
  return { w, h, disabled, draw: c => {
    const [top, bottom] = HERO_COLORS[f.def.id] ?? [KIT.blue, KIT.blueDark], g = s.add.graphics(), part = Math.max(0, f.hp / f.maxHp);
    bold(g, 0, 0, w, h, f.fainted ? 0x4a5070 : top, f.fainted ? 0x1a1e38 : bottom, 8);
    medallion(g, 25, 32, 14);
    c.add([g, s.add.image(25, 32, 'ui', `head_${f.def.id}`),
      text(s, 14, 6, f.name.toUpperCase(), KIT.text, 8, '#000000', 3),
      text(s, w + 2, 6, `LV ${f.level}`, KIT.textGold, 8, '#000000', 3).setOrigin(1, 0)]);
    boldBar(g, 49, 23, w - 57, part, part > 0.5 ? 0x4ade5a : part > 0.2 ? KIT.gold : KIT.red);
    c.add(text(s, w - 3, 33, f.fainted ? 'KO' : `${f.hp}/${f.maxHp}`, f.fainted ? '#ff8a7a' : KIT.text, 8, '#000000', 3).setOrigin(1, 0));
    for (let k = 0; k < MAX_BOOST; k++) {
      g.fillStyle(KIT.ink).fillRect(45 + k * 14, 47, 13, 7);
      g.fillStyle(k < f.boost ? (f.boost >= MAX_BOOST ? KIT.gold : KIT.cyan) : 0x0c1048).fillRect(46 + k * 14, 48, 11, 5);
    }
    if (preview) {
      bold(g, 5, 64, w - 8, 16, 0x10206a, 0x060a2a, 4);
      c.add(centerIn(text(s, 0, 0, preview, RICH.good, 8, '#000000', 3), 5, 64, w - 8, 16, 4));
    }
  } };
}

/** Een move van een teamgenoot: naam, power en kosten, en wat hij wordt. */
export function moveTile(s: Phaser.Scene, f: Fighter, id: string, preview: string): PickTile {
  const w = 206, h = 42, m = MOVES[id];
  return { w, h, draw: c => {
    const [top, bottom] = HERO_COLORS[f.def.id] ?? [KIT.blue, KIT.blueDark], g = s.add.graphics();
    bold(g, 0, 0, w, h, top, bottom, 7);
    const pw = movePower(m, f);
    c.add([g, text(s, 13, 6, m.name.toUpperCase(), KIT.text, 8, '#000000', 3), text(s, 10, 17, `${pw ? `PWR ${pw}${m.multiHit ? ` x${hitsLabel(m)}` : ''}` : 'STATUS'}  ${costLabel(m, f.def.spinGain)}`, RICH.num, 8, '#000000', 3),
      text(s, 8, 29, preview, RICH.good, 8, '#000000', 3)]);
  } };
}

// ---------------------------------------------------------------------------
// Venster met een raster van icoontjes en de uitleg van het gekozen icoontje eronder: je relics en je buffs (J en K in het
// gevecht, of de knoppen linksboven). Pijltjes of de muis kiezen, X / Z / ernaast klikken sluit.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { audio } from '../audio';
import { controls } from '../controls';
import { markHud } from './battleCamera';
import { backArrow } from './keyBar';
import { richText, wrapChars, RICH } from './richText';
import { FONT, KIT, bold, slant, text, centerIn } from './uiKit';

const W = 480, H = 270;

export interface GridItem {
  name: string;
  desc: string;
  /** rand van het vakje en de streep naast de uitleg (boven, onder) */
  colors: [number, number];
  icon: (x: number, y: number, size: number) => Phaser.GameObjects.Image;
  /** rechts naast de naam (tekst, kleur) */
  side?: [string, string];
  /** nadeel: staat er pas met C (bij aanraken meteen) */
  catch?: string;
  /** getalletje op het icoontje (beurten of waves die nog over zijn, een percentage) */
  count?: string;
}
export interface GridOptions {
  title: string;
  items: GridItem[];
  first?: number;
  /** wat er staat als er niks in zit */
  empty?: string;
  /** iets extra's onderin (de sets bij je relics): vakjes die je ook kunt aanwijzen, met hun eigen uitleg in hetzelfde vak */
  foot?: { h: number; draw: (x: number, y: number, w: number) => Phaser.GameObjects.GameObject[]; items: GridItem[]; spots: (x: number, y: number, w: number) => Array<{ x: number; y: number; w: number; h: number }> };
  /** de toets die het venster opende, sluit het ook weer */
  toggle: string;
  onClose: () => void;
}

export function gridWindow(s: Phaser.Scene, o: GridOptions): { key: (k: string) => void; keyUp: () => void } {
  const L = markHud(s.add.container(0, 0).setDepth(60)), n = o.items.length, all = [...o.items, ...(o.foot?.items ?? [])];
  const dim = s.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setInteractive();
  const pw = 360, px = (W - pw) / 2 - 3, cols = 12, cell = 26;
  const rows = Math.ceil(n / cols), gridH = rows * cell;
  // (het uitlegvak groeit mee met de langste tekst)
  const descCols = 35, lh = 11, bare = (t: string) => t.replace(/\{[a-z/]\}/g, '');
  const descRows = Math.max(3, ...all.map(it => wrapChars(bare(it.desc), descCols).length + (it.catch ? wrapChars(`Side effect: ${it.catch}`, descCols).length : 0)));
  const dh = all.length ? 21 + descRows * lh : 40, footH = o.foot ? o.foot.h + 8 : 0;
  const ph = 28 + gridH + (n ? 6 : 0) + dh + footH + 10, py = Math.max(16, Math.round((H - ph) / 2) + 4);
  const g = s.add.graphics();
  bold(g, px, py, pw, ph, KIT.blue, KIT.blueDark, 8);
  // titel als gouden Heroes-tabje
  const tg = s.add.graphics(), title = text(s, px + 28, py - 6, n ? `${o.title}  ${n}` : o.title, KIT.text, 8, '#000000', 3);
  bold(tg, px + 14, py - 10, title.width + 30, 17, 0xe8b020, 0x7a5000, 6);
  centerIn(title, px + 14, py - 10, title.width + 30, 17, 6);
  L.add([dim, g, s.add.zone(px, py, pw + 8, ph).setOrigin(0).setInteractive(), tg, title, backArrow(s, px + pw - 62, py - 9, () => done(), [12, 10, 14, 8], false, 56)]);
  const gx = px + 4 + (pw - Math.min(cols, n) * cell) / 2 - (n > 9 ? 14 : 0), gy = py + 22;
  const dx = px + 14, dw = pw - 26, dy = gy + gridH + (n ? 6 : 0), tx = dx + 44;
  const spots = o.foot?.spots(dx, dy + dh + 9, dw) ?? [];
  const sel = s.add.graphics(), dg = s.add.graphics(), stripe = s.add.graphics();
  slant(dg, dx - 1, dy - 1, dw + 2, dh + 2, 6, KIT.ink, KIT.ink, 0.9);
  slant(dg, dx, dy, dw, dh, 6, 0x16204a, 0x080c24, 0.95);
  const dName = text(s, tx, dy + 4, '', KIT.textGold, 8, '#000000', 3), dSide = text(s, dx + dw - 6, dy + 4, '', KIT.text, 8, '#000000', 3).setOrigin(1, 0), dDesc = s.add.container(0, 0);
  const dCatch = s.add.text(tx, dy + 17, '', { fontFamily: FONT, fontSize: '8px', color: RICH.bad, wordWrap: { width: descCols * 8 + 4 }, lineSpacing: 1, stroke: '#000000', strokeThickness: 3 });
  L.add([dg, stripe, dName, dSide, dDesc, dCatch]);
  let dIcon: Phaser.GameObjects.Image | undefined, cur = 0, catchOpen = controls.look === 'touch';
  const show = (i: number) => {
    if (!all.length) return;
    cur = Phaser.Math.Clamp(i, 0, all.length - 1);
    const it = all[cur], x = gx + (cur % cols) * cell, y = gy + Math.floor(cur / cols) * cell, f = spots[cur - n];
    sel.clear().lineStyle(2, KIT.gold, 1);
    if (f) sel.strokePoints([{ x: f.x + 3, y: f.y - 3 }, { x: f.x + f.w + 8, y: f.y - 3 }, { x: f.x + f.w + 3, y: f.y + f.h + 3 }, { x: f.x - 3, y: f.y + f.h + 3 }], true, true);
    else sel.strokeRect(x - 1, y - 1, cell - 2, cell - 2);
    stripe.clear();
    slant(stripe, dx + 2, dy + 2, 34, dh - 4, 5, ...it.colors);
    dIcon?.destroy();
    L.add(dIcon = it.icon(dx + 21, dy + dh / 2, 20));
    dName.setText(it.name.toUpperCase());
    dSide.setText(it.side?.[0] ?? '').setColor(it.side?.[1] ?? KIT.text);
    dDesc.removeAll(true);
    const used = richText(s, tx, dy + 17, it.desc, descCols, lh, '#ffffff', dDesc, undefined, '#000000') * lh;
    dCatch.setText(it.catch ? (catchOpen ? `Side effect: ${it.catch}` : `Side effect: Hold ${controls.name('c')}`) : '').setY(dy + 17 + used);
  };
  o.items.forEach((it, i) => {
    const x = gx + (i % cols) * cell, y = gy + Math.floor(i / cols) * cell, bg = s.add.graphics(), c = (cell - 4) / 2;
    bg.fillStyle(0x0a0a30, 0.9).fillRect(x, y, cell - 4, cell - 4);
    bg.lineStyle(1, Phaser.Display.Color.ValueToColor(it.colors[0]).lighten(22).color, 1).strokeRect(x + 0.5, y + 0.5, cell - 5, cell - 5);
    const hit = s.add.zone(x - 2, y - 2, cell, cell).setOrigin(0).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => { if (i !== cur) { audio.sfx('cursormove', { volume: 0.6 }); show(i); } });
    hit.on('pointerdown', () => show(i));
    L.add([bg, it.icon(x + c, y + c, 16)]);
    if (it.count) L.add(text(s, x + cell - 2, y + cell - 1, it.count, KIT.text, 8, '#000000', 3).setOrigin(1, 1));
    L.add(hit);
  });
  if (!n) L.add(richText2(s, dx + dw / 2 + 4, all.length ? py + 11 : dy + 15, o.empty ?? ''));
  if (o.foot) {
    L.add(o.foot.draw(dx, dy + dh + 9, dw));
    spots.forEach((f, i) => {
      const hit = s.add.zone(f.x - 4, f.y - 6, f.w + 10, f.h + 14).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => { if (n + i !== cur) { audio.sfx('cursormove', { volume: 0.6 }); show(n + i); } }).on('pointerdown', () => show(n + i));
      L.add(hit);
    });
  }
  L.bringToTop(sel.setDepth(1));
  L.add(sel);
  show(o.first ?? 0);
  L.setAlpha(0);
  s.tweens.add({ targets: L, alpha: 1, duration: 150 });
  audio.sfx('confirm', { volume: 0.6 });
  let gone = false;
  const done = () => {
    if (gone) return;
    gone = true;
    // (terwijl het wegfadet vangt het geen klikken meer op)
    L.each((q: Phaser.GameObjects.GameObject) => q.disableInteractive());
    audio.sfx('back', { volume: 0.6 });
    o.onClose();
    s.tweens.add({ targets: L, alpha: 0, duration: 120, onComplete: () => L.destroy() });
  };
  dim.on('pointerdown', done);
  const move = (i: number) => { const was = cur; show(i); if (cur !== was) audio.sfx('cursormove', { volume: 0.6 }); };
  return {
    key: k => {
      if (['x', 'escape', 'backspace', 'z', 'enter', ' ', o.toggle].includes(k)) done();
      else if (['arrowleft', 'a'].includes(k)) move(cur - 1);
      else if (['arrowright', 'd'].includes(k)) move(cur + 1);
      // (onder de laatste rij zitten de vakjes van onderin)
      else if (['arrowup', 'w'].includes(k)) { if (cur >= n) { if (n) move(Math.max(0, n - 1)); } else if (cur - cols >= 0) move(cur - cols); }
      else if (['arrowdown', 's'].includes(k)) { if (cur < n) move(Math.floor(cur / cols) < rows - 1 ? Math.min(n - 1, cur + cols) : spots.length ? n : n - 1); }
      else if (k === 'c' && !catchOpen) { catchOpen = true; show(cur); }
    },
    keyUp: () => { catchOpen = controls.look === 'touch'; show(cur); },
  };
}
const richText2 = (s: Phaser.Scene, x: number, y: number, t: string) => text(s, x, y, t, '#b8c4ff', 8, '#000000', 3).setOrigin(0.5, 0);

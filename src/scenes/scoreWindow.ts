// Het SCORE-venster: klik op de rank-meter (of P). Duncans schets (19 dec 2026): de titel SCORE en de terug-pijl
// zoals bij RELICS en BUFFS, bovenin alle ranks met de Sonic Rush-letters en wat je ervoor moet doen (de rank waar
// de meter nu op staat licht op, met NOW), en onderin YOUR SCORES: je ranks van deze zone tot nu toe.
// Regels in data/ranks.ts.
import Phaser from 'phaser';
import { audio } from '../audio';
import type { Rank } from '../data/ranks';
import { markHud } from './battleCamera';
import { backArrow } from './keyBar';
import { KIT, bold, centerIn, slant, text } from './uiKit';

const W = 480, H = 270;
export interface ScoreInfo { duo: boolean; par: number; zone: Rank[]; now: Rank }

/** Opent het venster; key() krijgt de toetsen zolang het open is (X, Esc, Z of P sluit het, net als RELICS). */
export function scoreWindow(s: Phaser.Scene, d: ScoreInfo, onClose: () => void) {
  const L = markHud(s.add.container(0, 0).setDepth(60));
  const dim = s.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setInteractive();
  const rows: Array<[Rank, string]> = d.duo
    ? [['SS', 'Win without any hits'], ['S', `Win within ${d.par} turns`], ['A', `Win within ${d.par + 1} turns`], ['B', 'Win in more turns'], ['C', "Someone gets KO'd"]]
    : [['S', `Win within ${d.par} turns, no hits`], ['A', `Win within ${d.par} turns`], ['B', 'Win in more turns'], ['C', "Someone gets KO'd"]];
  const pw = 360, px = Math.round((W - pw) / 2) - 3, rowH = 28, barH = 21, lean = 5;
  const bx = px + 14, bw = pw - 26, listH = rows.length * rowH + 8, scoresH = 37;
  const ph = 18 + listH + 23 + scoresH + 12, py = Math.max(14, Math.round((H - ph) / 2) + 4);
  const g = s.add.graphics();
  bold(g, px, py, pw, ph, KIT.blue, KIT.blueDark, 8);
  // titel als gouden Heroes-tabje (en DUO ernaast in een duo), terug-pijl rechtsboven
  const title = text(s, 0, 0, 'SCORE', KIT.text, 8, '#000000', 3), tw = title.width + 30;
  const tg = s.add.graphics();
  bold(tg, px + 14, py - 10, tw, 17, 0xe8b020, 0x7a5000, 6);
  centerIn(title, px + 14, py - 10, tw, 17, 6);
  let close = () => {};
  L.add([dim, g, s.add.zone(px, py, pw + 8, ph).setOrigin(0).setInteractive(), tg, title, backArrow(s, px + pw - 62, py - 9, () => close(), [12, 10, 14, 8], false, 56)]);
  if (d.duo) {
    const dg = s.add.graphics(), dx = px + 14 + tw + 10;
    bold(dg, dx, py - 10, 44, 17, 0xff8a3a, 0xa83a10, 6);
    L.add([dg, centerIn(text(s, 0, 0, 'DUO', KIT.text, 8, '#000000', 3), dx, py - 10, 44, 17, 6)]);
  }
  const box = (y: number, h: number) => {
    const bg = s.add.graphics();
    slant(bg, bx - 1, y - 1, bw + 2, h + 2, 6, KIT.ink, KIT.ink, 0.9);
    slant(bg, bx, y, bw, h, 6, 0x16204a, 0x080c24, 0.95);
    L.add(bg);
  };
  // bovenin: per rank een schuine Rush-balk, de letter links eroverheen en de uitleg in het midden van de balk
  const by = py + 16;
  box(by, listH);
  const barX = bx + 20, barW = bw - 28, textX = bx + 44, textW = bx + bw - 8 - 38 - textX;
  rows.forEach(([r, t], i) => {
    const ry = by + 5 + i * rowH, now = r === d.now, bar = s.add.graphics();
    if (now) slant(bar, barX - 2, ry + 1, barW + 4, barH + 4, lean, 0xffd23a, 0xd08a00);
    slant(bar, barX, ry + 3, barW, barH, lean, now ? 0x3a64e8 : 0x26367e, now ? 0x16309a : 0x121c50);
    bar.fillStyle(0xffffff, now ? 0.3 : 0.12).fillRect(barX + lean + 1, ry + 4, barW - 4, 1);
    const iw = s.textures.getFrame('rankfx', `rank_${r}`).width;
    L.add([bar, s.add.image(bx + 25 - Math.floor(iw / 2), ry, 'rankfx', `rank_${r}`).setOrigin(0)]);
    L.add(centerIn(text(s, 0, 0, t, '#ffffff', 8, '#000000', 3), textX, ry + 3, textW, barH, lean));
    if (now) L.add(centerIn(text(s, 0, 0, 'NOW', KIT.textGold, 8, '#000000', 3), textX + textW, ry + 3, 38, barH, lean));
  });
  // onderin: YOUR SCORES (wordt het te breed, dan worden de letters kleiner)
  const ly = by + listH + 6;
  L.add(centerIn(text(s, 0, 0, 'YOUR SCORES', KIT.textGold, 8, '#000000', 3), px, ly, pw, 12));
  const sy = ly + 16;
  box(sy, scoresH);
  if (!d.zone.length) L.add(centerIn(text(s, 0, 0, 'No waves won in this zone yet', '#9aa8e0', 8, '#000000', 3), bx, sy, bw, scoresH, 6));
  else {
    const ws = d.zone.map(r => s.textures.getFrame('rankfx', `rank_${r}`).width), gap = 4;
    const full = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1), k = Math.min(1, (bw - 20) / full);
    let x = bx + 3 + (bw - full * k) / 2;
    d.zone.forEach((r, i) => {
      L.add(s.add.image(Math.round(x), sy + Math.round((scoresH - 27 * k) / 2), 'rankfx', `rank_${r}`).setOrigin(0).setScale(k));
      x += (ws[i] + gap) * k;
    });
  }
  audio.sfx('confirm', { volume: 0.6 });
  close = () => { L.destroy(); audio.sfx('back', { volume: 0.6 }); onClose(); };
  dim.on('pointerdown', () => close());
  return { key: (k: string) => { if (['x', 'escape', 'backspace', 'z', 'enter', ' ', 'p'].includes(k)) close(); } };
}

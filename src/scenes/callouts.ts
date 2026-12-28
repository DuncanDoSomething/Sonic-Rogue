// ---------------------------------------------------------------------------
// Bouwstenen voor wat vroeger in het tekstvak stond (zie docs/design/textbox.md):
// - grote callouts boven het doelwit (CRITICAL!, SUPER!, 3 HITS!, DODGE!, SHIELD BREAK!): stijl A, verloop in de
//   letters met een rand in een donkere tint van de kleur en een zwarte rand erachter;
// - kleine tagjes (Heroes-plaat) die even boven een sprite ploppen: stat-tags (ATK ▲▲), status-woorden, losse info;
// - vaste status-tagjes bij de HP-box (STN 2, PSN 3) en labels (BOSS, SHELL);
// - een rood foutlabel bij de knop die je indrukte;
// - tekst met kleur-markup voor het tekstvak ({e}45 EXP{/}).
// ---------------------------------------------------------------------------
import Phaser from 'phaser';
import { FONT, KIT, bold, slant, text } from './uiKit';
import { RICH } from './richText';

const hex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;
const shade = (c: string, d: number) => Phaser.Display.Color.ValueToColor(hex(c)).darken(d).color;
const shadeHex = (c: string, d: number) => '#' + shade(c, d).toString(16).padStart(6, '0');
const lighter = (c: string, d: number) => '#' + Phaser.Display.Color.ValueToColor(hex(c)).lighten(d).color.toString(16).padStart(6, '0');

// ---------------------------------------------------------------- grote callouts
export const CALLOUT = {
  crit: '#ffd23a', foeCrit: '#ff6a5a', super: '#ff6a3a', hits: '#ffffff', dodge: '#6ad8ff', shield: '#9adfff', block: '#8ad8ff',
} as const;

/** Stijl A: een woord met verloop, gekleurde rand en zwarte rand erachter (in een container op 0,0, iets schuin). */
export function calloutWord(s: Phaser.Scene, word: string, col: string, size = 16) {
  const back = s.add.text(0, 0, word, { fontFamily: FONT, fontSize: `${size}px`, color: '#000000', stroke: '#000000', strokeThickness: size >= 16 ? 8 : 5 }).setOrigin(0.5);
  const t = s.add.text(0, 0, word, { fontFamily: FONT, fontSize: `${size}px`, color: col, stroke: shadeHex(col, 45), strokeThickness: size >= 16 ? 3 : 2 }).setOrigin(0.5);
  const grd = t.context.createLinearGradient(0, 0, 0, t.height);
  grd.addColorStop(0, lighter(col, 22)); grd.addColorStop(0.5, col); grd.addColorStop(0.55, shadeHex(col, 12)); grd.addColorStop(1, shadeHex(col, 22));
  t.setFill(grd);
  return s.add.container(0, 0, [back, t]).setAngle(-6);
}

// ---------------------------------------------------------------- kleine tagjes (Heroes-plaat)
/** Een woord op een schuin kleurvlak, gecentreerd (voor korte pops boven een sprite). */
export function wordTag(s: Phaser.Scene, word: string, col: string) {
  const t = text(s, 0, 0, word, '#ffffff', 8, '#000000', 3).setOrigin(0.5);
  const w = t.width + 14, h = 15;
  const g = s.add.graphics();
  const grey = col === '#ffffff';
  bold(g, -w / 2 - 4, -h / 2, w, h, grey ? 0x9aa6d8 : hex(col), grey ? 0x5a6a9a : shade(col, 40), 8);
  return s.add.container(0, 0, [g, t]);
}

/** ATK rood, DEF groen, SPD blauw, ACC goud (EVA paars); omlaag = donkerdere tint, de pijltjes blijven. */
export const STAT_COL: Record<string, number> = { ATK: 0xe8443a, DEF: 0x2aa84a, SPD: 0x1a6aff, ACC: 0xf2a020, EVA: 0x9a4ae0 };
/** Stat-tag: ATK ▲▲ (by > 0), DEF ▼ (by < 0), of met een woord in plaats van pijltjes (ATK MAX). */
export function statTag(s: Phaser.Scene, stat: string, by: number, note?: string) {
  const up = by > 0;
  const base = Phaser.Display.Color.ValueToColor(STAT_COL[stat] ?? 0x9aa6d8);
  // (staat er een getal in plaats van een woord, zoals ACC -3, dan houdt hij de kleur van de stat)
  const dim = note !== undefined && !/^[+-]\d/.test(note);
  const top = dim ? 0x5a6a9a : up ? base.color : base.clone().darken(28).color;
  const bottom = dim ? 0x2a3050 : up ? base.clone().darken(38).color : base.clone().darken(55).color;
  const t = text(s, 0, 0, note ? `${stat} ${note}` : stat, up || dim ? '#ffffff' : '#d8dcf0', 8, '#000000', 3).setOrigin(0, 0.5);
  const n = note ? 0 : Math.min(3, Math.abs(by)), h = 13, w = t.width + 8 + n * 8 + (n ? 6 : 0);
  const g = s.add.graphics();
  bold(g, -6, -h / 2, w, h, top, bottom, 5);
  const arrows = s.add.graphics();
  for (let i = 0; i < n; i++) {
    const ax = t.width + 6 + i * 8;
    arrows.fillStyle(0x000000).fillTriangle(ax - 1, up ? 3 : -3, ax + 7, up ? 3 : -3, ax + 3, up ? -4 : 4);
    arrows.fillStyle(up ? 0xffffff : 0xb8bcd8).fillTriangle(ax, up ? 2 : -2, ax + 6, up ? 2 : -2, ax + 3, up ? -2 : 2);
  }
  const c = s.add.container(0, 0, [g, t, arrows]);
  // (gecentreerd rond 0, net als wordTag)
  c.list.forEach(o => { (o as unknown as Phaser.GameObjects.Components.Transform).x -= (w - 12) / 2; });
  c.setData('w', w);
  return c;
}

// ---------------------------------------------------------------- vaste tags bij de HP-box
export type StatusCode = 'ICE' | 'STN' | 'FRZ' | 'PSN' | 'SHK';
export const STATUS_COL: Record<StatusCode, string> = { ICE: '#5ab4ff', STN: '#ffe14a', FRZ: '#9ae8ff', PSN: '#c07aff', SHK: '#a8f04a' };
/** het woord dat even boven de sprite plopt voordat hij naar zijn vaste plek vliegt */
export const STATUS_WORD: Record<StatusCode, string> = { ICE: 'ICE BLOCK', STN: 'STUNNED', FRZ: 'FROZEN', PSN: 'POISONED', SHK: 'SHOCKED' };

/** Linksboven = (0,0) van de tekst; het vlak loopt van x-6 tot x-6+w. data: w, off (= -6), num (het getal). */
export function statusTag(s: Phaser.Scene, code: StatusCode, turns: number, small = false) {
  const col = STATUS_COL[code];
  // op een duo-kaart: precies zo hoog als de regel waar anders het level staat
  if (small) {
    const t = text(s, 0, 0, code, '#10131c'), num = text(s, t.width + 5, 0, String(turns), '#10131c'), g = s.add.graphics(), w = t.width + 20;
    slant(g, -5, -2, w + 1, 11, 3, KIT.ink);
    slant(g, -4, -1, w - 1, 9, 3, hex(col), shade(col, 18));
    const c = s.add.container(0, 0, [g, t, num]);
    c.setData('w', w); c.setData('off', -4); c.setData('num', num);
    return c;
  }
  const t = text(s, 0, -1, code, '#ffffff', 8, '#000000', 3);
  const num = text(s, t.width + 6, -1, String(turns), '#ffffff', 8, '#000000', 3);
  const w = t.width + 22, h = 13;
  const g = s.add.graphics();
  bold(g, -6, -2, w, h, hex(col), shade(col, 45), 6);
  const c = s.add.container(0, 0, [g, t, num]);
  c.setData('w', w); c.setData('off', -6); c.setData('num', num);
  return c;
}

/** Label zoals BOSS / SHELL / LOCK-ON. Linksboven = (0,0) van de tekst; het vlak loopt van x-9 tot x-9+w. */
export function plainTag(s: Phaser.Scene, label: string, top: number, bottom: number) {
  const t = text(s, 2, -1, label, KIT.text, 8, '#000000', 3);
  const g = s.add.graphics();
  bold(g, -9, -2, t.width + 16, 13, top, bottom, 6);
  const c = s.add.container(0, 0, [g, t]);
  c.setData('w', t.width + 16); c.setData('off', -9); c.setData('label', t);
  return c;
}

// ---------------------------------------------------------------- foutlabel bij een knop
/** Rood labeltje met een puntje naar beneden (midden-onder = 0,0). */
export function errorLabel(s: Phaser.Scene, msg: string) {
  const t = text(s, 0, -12, msg.toUpperCase(), '#ffffff', 8, '#000000', 3).setOrigin(0.5, 0);
  const w = t.width + 12;
  const g = s.add.graphics();
  bold(g, -w / 2 - 3, -14, w, 14, KIT.red, KIT.redDark, 5);
  g.fillStyle(0x000000).fillTriangle(-6, 0, 6, 0, 0, 6).fillStyle(KIT.red).fillTriangle(-4, 0, 4, 0, 0, 4);
  return s.add.container(0, 0, [g, t]);
}

// ---------------------------------------------------------------- gekleurde tekst voor het tekstvak
/** {e}EXP{/} lichtblauw, {r}rings{/} goud, {g}groen{/}, {n}getal{/} goud, {s}stat{/} cyaan, {b}oranje{/}. */
export const MARK: Record<string, string> = { e: RICH.stat, r: RICH.num, g: RICH.good, n: RICH.num, s: RICH.stat, b: RICH.bad,
  // tiers (zelfde kleuren als de rewardkaarten)
  c: '#b4bcd8', u: '#4ade5a', a: '#6ab8ff', p: '#d08aff', o: '#f2c230' };
/** Markup-letter per tier-woord */
export const TIER_MARK: Record<string, string> = { COMMON: 'c', UNCOMMON: 'u', RARE: 'a', 'SUPER RARE': 'p', 'ULTRA RARE': 'o' };
export const hasMarkup = (t: string) => /\{[a-z]\}/.test(t);
/** Markup weghalen (voor plekken die gewone tekst nodig hebben). */
export const plain = (t: string) => t.replace(/\{[a-z/]\}/g, '');

type Seg = { t: Phaser.GameObjects.Text; full: string };
/**
 * Zet tekst met markup neer als losse tekst-objecten (in `parent`), gewrapt op `width` px.
 * Geeft een functie terug die de eerste n tekens laat zien (voor het typemachine-effect) en het totaal.
 */
export function richMsg(s: Phaser.Scene, parent: Phaser.GameObjects.Container, x: number, y: number, src: string, width: number, lineH: number) {
  // in woorden met hun kleur
  const words: Array<{ w: string; c: string; nl?: boolean }> = [];
  for (const part of src.split(/(\{[a-z]\}[\s\S]*?\{\/\})/)) {
    if (!part) continue;
    const m = part.match(/^\{([a-z])\}([\s\S]*)\{\/\}$/);
    const c = m ? MARK[m[1]] ?? '#ffffff' : '#ffffff';
    const body = m ? m[2] : part;
    body.split(/(\n| )/).forEach(w => { if (w === '\n') words.push({ w: '', c, nl: true }); else if (w !== '') words.push({ w, c }); });
  }
  const measure = s.add.text(0, 0, '', { fontFamily: FONT, fontSize: '8px' }).setVisible(false);
  const segs: Seg[] = [];
  let cx = 0, row = 0;
  for (const wd of words) {
    if (wd.nl) { cx = 0; row++; continue; }
    measure.setText(wd.w);
    const ww = measure.width;
    if (wd.w !== ' ' && cx > 0 && cx + ww > width) { cx = 0; row++; }
    if (wd.w === ' ' && cx === 0) continue;
    const prev = segs[segs.length - 1];
    if (prev && prev.t.style.color === wd.c && prev.t.y === y + row * lineH) { prev.full += wd.w; }
    else {
      const t = s.add.text(x + cx, y + row * lineH, '', { fontFamily: FONT, fontSize: '8px', color: wd.c }).setShadow(1, 1, '#0a0a30', 0);
      parent.add(t); segs.push({ t, full: wd.w });
    }
    cx += ww;
  }
  measure.destroy();
  const total = segs.reduce((n, sg) => n + sg.full.length, 0);
  const show = (n: number) => { let left = n; for (const sg of segs) { if (sg.t.active) sg.t.setText(sg.full.slice(0, Math.max(0, left))); left -= sg.full.length; } };
  return { show, total };
}

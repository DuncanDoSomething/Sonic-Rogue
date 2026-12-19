import Phaser from 'phaser';
import { RELIC_COLOR, type RelicDef } from '../data/relics';

// ---------------------------------------------------------------------------
// UI-bouwstenen voor de nieuwe menu's en HUD. Twee stijlen die op elkaar aansluiten:
// - "glass" (Sonic Advance): glanzend blauwe schuine platen met een lichtrandje, voor wat je tijdens het
//   vechten steeds ziet (battle-HUD, items, options);
// - "bold" (Sonic Heroes): felle kleurvlakken met zwarte randen en diagonale streepjes, voor de schermen die
//   je bewust opent (pauze, party, rewards, How to Play, stats).
// Allebei gebruiken ze dezelfde kleuren, dezelfde schuine hoek en dezelfde gouden selectie.
// ---------------------------------------------------------------------------

export const FONT = '"Press Start 2P", monospace';

export const KIT = {
  /** rand van glass-vormen */
  navy: 0x0a0a30,
  /** rand van bold-vormen */
  ink: 0x000000,
  glassTop: 0x3a5af0, glassBottom: 0x10186a,
  blue: 0x1a4ad8, blueDark: 0x0a1a6a,
  red: 0xe8443a, redDark: 0x7a1020,
  green: 0x2aa84a, greenDark: 0x0a5a20,
  orange: 0xf2a020, orangeDark: 0x8a4a00,
  pink: 0xe85a9a, pinkDark: 0x7a1a4a,
  gold: 0xffd23a, goldDark: 0xf0a000,
  paper: 0xffffff, paperDark: 0xd8dcf0,
  empty: 0x0c1048,
  cyan: 0x50f8f8,
  /** tekstkleuren */
  text: '#ffffff', textGold: '#ffd23a', textInk: '#000000', textBlue: '#1a4ad8', textCyan: '#6ad8ff', textNavy: '#281060',
};

/** kaartkleur per character (boven, onder) */
export const HERO_COLORS: Record<string, [number, number]> = {
  sonic: [KIT.blue, KIT.blueDark], tails: [KIT.orange, KIT.orangeDark], knuckles: [KIT.red, KIT.redDark],
  amy: [KIT.pink, KIT.pinkDark], cream: [0xf0c070, 0x8a5a20], shadow: [0x3a3a4a, 0x101018], silver: [0x24b0a8, 0x0a3e50],
  // (alleen als rival)
  rouge: [0xd83a8a, 0x4a0a3a],
};

/** Naamkleur van een held op een donker vlak. */
export const HERO_TEXT: Record<string, string> = { sonic: '#7aa8ff', tails: '#ffc050', knuckles: '#ff7a6a', amy: '#ff9ac8', cream: '#ffe0a0', shadow: '#c0c0d8', silver: '#8af0e4' };

/** Kleuren van een relic: de type-kleur, en een character-relic in de kleur van dat character. */
/**
 * De kleur van een type (boven, onder), zoals de teams in Heroes: snelheid blauw, vliegen goud, kracht rood, CHAOS paars
 * (Silver). Voor Silvers move-balken in het Fight-menu en in de training. In tekst: {a}SPEED{/}, {o}FLY{/}, {x}POWER{/},
 * {p}CHAOS{/} (richText).
 */
export const TYPE_BAR: Record<string, [number, number]> = { speed: [0x3a8aff, 0x0a2a90], fly: [0xffc030, 0x9a5a00], power: [0xff5a4a, 0x8a1020], chaos: [0x4c2ea2, 0x1c0f52] };
export const TYPE_WORD: Record<string, string> = { speed: '{a}SPEED{/}', fly: '{o}FLY{/}', power: '{x}POWER{/}', chaos: '{p}CHAOS{/}' };
export const relicColors = (r: RelicDef): [number, number] => (r.hero ? HERO_COLORS[r.hero] : undefined) ?? RELIC_COLOR[r.type];

/** Naam van een relic op een donker of blauw vlak: de kleur van zijn set, of van het character waar hij bij hoort. */
const RELIC_TEXT: Record<string, string> = { speed: '#6ad8ff', fly: '#ffd23a', power: '#ff7a6a', neutral: '#d0d6ee', eggman: '#f09ae0' };
export const relicText = (r: RelicDef) => (r.hero ? HERO_TEXT[r.hero] : undefined) ?? RELIC_TEXT[r.type];

/** de vaste helling van alle schuine vormen (px per hele hoogte van een knop) */
export const LEAN = 10;

/** Parallellogram: bovenkant van (x + lean) tot (x + lean + w), onderkant van x tot x + w. Met twee kleuren een verloop. */
export function slant(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, lean: number, top: number, bottom = top, alpha = 1) {
  const a = { x: x + lean, y }, b = { x: x + lean + w, y }, c = { x: x + w, y: y + h }, d = { x, y: y + h };
  g.fillGradientStyle(top, top, bottom, bottom, alpha);
  g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
  g.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
  return g;
}

/** Goud geblokte finish-band. */
export function checker(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, size = 6, h = 3) {
  for (let i = 0; i * size < w; i++) g.fillStyle(i % 2 ? KIT.goldDark : KIT.gold).fillRect(x + i * size, y, Math.min(size, w - i * size), h);
  return g;
}

export const text = (s: Phaser.Scene, x: number, y: number, t: string, color = KIT.text, size = 8, stroke?: string, thick = 0) =>
  s.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, color, ...(stroke ? { stroke, strokeThickness: thick } : {}) });

/** Rand om een tekst aan of uit (3 of 0), zonder dat de letters verspringen: een rand duwt ze anders 2 px naar rechts en omlaag. */
export function outline(t: Phaser.GameObjects.Text, color: string, thick: 0 | 3) {
  const right = t.originX === 0.5;
  t.setStroke(color, thick);
  t.setDisplayOrigin(right ? t.width / 2 : thick ? 2 : 0, thick ? 2 : 0);
  return t;
}

/**
 * Zet een regel tekst precies in het midden van een (schuin) vlak: dezelfde x, y, w, h en lean als waarmee je het vlak tekent.
 * De letters van het font zijn 7 van de 8 px breed en hoog, en een rand duwt ze een paar px op; hier telt alleen wat je echt ziet.
 * `left`: zoveel ruimte is links al bezet (een icoontje of de ring), de tekst komt in het midden van wat overblijft.
 */
export function centerIn<T extends Phaser.GameObjects.Text>(t: T, x: number, y: number, w: number, h: number, lean = 0, left = 0): T {
  const rim = Math.ceil((t.style.strokeThickness || 0) / 2), k = parseInt(String(t.style.fontSize), 10) / 8, iw = (t.text.length * 8 - 1) * k * t.scaleX, ih = 7 * k * t.scaleY;
  return t.setPosition(
    Math.round(x + lean / 2 + left + (w - left - iw) / 2) + (t.displayOriginX - rim) * t.scaleX,
    Math.floor(y + (h - ih) / 2) + (t.displayOriginY - rim) * t.scaleY);
}

/** Zet een regel tekst zo neer dat de letters (7 px hoog bij 8px) precies op `top` beginnen, met of zonder rand. */
export function glyphTop<T extends Phaser.GameObjects.Text>(t: T, top: number): T {
  const rim = Math.ceil((t.style.strokeThickness || 0) / 2);
  return t.setY(top + (t.displayOriginY - rim) * t.scaleY);
}
/** Alleen verticaal centreren in een vlak (y, h): voor tekst die links of rechts uitgelijnd blijft (een regel in een lijst). */
export function middleIn<T extends Phaser.GameObjects.Text>(t: T, y: number, h: number): T {
  const ih = 7 * (parseInt(String(t.style.fontSize), 10) / 8) * t.scaleY;
  return glyphTop(t, Math.floor(y + (h - ih) / 2));
}

/** Glass-plaat (Advance): rand, glanzend blauw verloop, lichtrandje bovenaan; met `sel` goud. */
export function glass(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, sel = false, lean = LEAN) {
  slant(g, x - 2, y - 2, w + 4, h + 4, lean, KIT.navy);
  slant(g, x, y, w, h, lean, sel ? 0xffe060 : KIT.glassTop, sel ? KIT.goldDark : KIT.glassBottom);
  g.fillStyle(0xffffff, sel ? 0.55 : 0.35).fillRect(x + lean + 1, y + 1, w - 4, 1);
  return g;
}

/** Schuine glass-plaat voor de HUD-boxen, met een accentstreep onderaan (cyaan voor jou, rood voor de vijand). */
export function plate(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, accent: number, alpha = 0.95, lean = 8) {
  slant(g, x - 2, y - 2, w + 4, h + 4, lean, KIT.navy, KIT.navy, alpha);
  slant(g, x, y, w, h, lean, KIT.glassTop, KIT.glassBottom, alpha);
  g.fillStyle(0xffffff, 0.35 * alpha).fillRect(x + lean + 1, y + 1, w - 4, 1);
  slant(g, x, y + h - 3, w, 3, 1, accent, accent, alpha);
  return g;
}

/** Donker glas met een cyaan streepje onderaan; de rechterkant loopt schuin, zoals de knoppen ernaast (tekstvak). */
export function darkGlass(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, lean = 6) {
  slant(g, x - 2, y - 1, w - 2, h + 2, lean, KIT.navy);
  slant(g, x, y + 1, w - 6, h - 2, lean, 0x1c2a8a, 0x080c38);
  g.fillStyle(0xffffff, 0.3).fillRect(x + lean + 1, y + 2, w - 12, 1);
  slant(g, x, y + h - 3, w - 6, 2, 0, KIT.cyan, KIT.cyan, 0.8);
  return g;
}

/** Bold-vlak (Heroes): zwarte rand, kleurverloop, diagonale streepjes en hetzelfde lichtrandje als glass. */
export function bold(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, top: number, bottom: number, lean = LEAN, border: number = KIT.ink) {
  slant(g, x - 2, y - 2, w + 4, h + 4, lean, border);
  slant(g, x, y, w, h, lean, top, bottom);
  g.fillStyle(0xffffff, 0.08);
  for (let i = -h; i < w; i += 10) {
    const x0 = x + lean + i;
    // (streepjes die links buiten de vorm beginnen niet tekenen: bij hoge kaarten gaf dat een lichtbundel naast de kaart)
    if (x0 + 5 <= x + lean) continue;
    g.fillTriangle(Math.max(x + lean, x0), y, Math.min(x + lean + w, x0 + 5), y, x0 + 5 - lean, y + h);
  }
  g.fillStyle(0xffffff, 0.3).fillRect(x + lean + 1, y + 1, w - 4, 1);
  return g;
}

/** Wit (of goud als geselecteerd) bold-knopvlak, zoals de opties in het pauzemenu. */
export function slab(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, sel: boolean, lean = LEAN + 2) {
  slant(g, x - 2, y - 2, w + 4, h + 4, lean, KIT.ink);
  slant(g, x, y, w, h, lean, sel ? KIT.gold : KIT.paper, sel ? KIT.goldDark : KIT.paperDark);
  g.fillStyle(0xffffff, 0.6).fillRect(x + lean + 1, y + 1, w - 4, 1);
  return g;
}

/** Rond medaillon (zwarte rand, wit of goud). */
export function medallion(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, sel = false, fill?: number) {
  g.fillStyle(KIT.ink).fillCircle(cx, cy, r + 3);
  g.fillStyle(fill ?? (sel ? KIT.gold : KIT.paper)).fillCircle(cx, cy, r);
  return g;
}

/** hoe ver de kop van de linkerrand staat, en hoe breed hij dan is tot de schuine kant: links en rechts van het woord evenveel ruimte */
const TITLE_X = 17;
const titleWidth = (chars: number, size: number) => chars * size - size / 8 + TITLE_X * 2;
/** Grote kop in een schuin kleurvlak linksboven (PAUSE, PARTY, REWARD...); het vlak is zo breed als het woord. `note`: een klein woord erachter. */
export function titleBanner(s: Phaser.Scene, label: string, top: number, bottom: number, x = -16, y = 9, size = 24, note = '') {
  const g = s.add.graphics(), extra = note ? note.length * 8 + 12 : 0, w = titleWidth(label.length, size) + extra - x - 8;
  bold(g, x, y, w, 32, top, bottom, 16);
  const t = centerIn(text(s, 0, 0, label, KIT.text, size, '#000000', size > 16 ? 6 : 5), 0, y, titleWidth(label.length, size), 32);
  const n = note ? centerIn(text(s, 0, 0, note, KIT.textGold, 8, '#000000', 3), 0, y, note.length * 8, 32).setX(titleWidth(label.length, size) - TITLE_X + 12) : undefined;
  return { g, t, n };
}
/** Dezelfde kop in glass-stijl, met een finish-vlag eronder (OPTIONS, ITEMS). */
export function glassTitle(s: Phaser.Scene, label: string, y: number) {
  const g = s.add.graphics(), w = titleWidth(label.length, 16);
  glass(g, -10, y, w + 5, 24);
  checker(g, 0, y + 26, w - 5);
  return { g, t: centerIn(text(s, 0, 0, label, KIT.text, 16, '#0a0a30', 5), 0, y, w, 24) };
}

/** HP-balk in glass-stijl (schuin, met glans). */
export function glassBar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, frac: number, color: number) {
  slant(g, x - 1, y - 1, w + 2, 7, 3, KIT.navy);
  slant(g, x, y, w, 5, 3, KIT.empty);
  const fw = Math.max(0, Math.round(w * frac));
  if (fw > 0) {
    slant(g, x, y, fw, 5, 3, color, Phaser.Display.Color.ValueToColor(color).darken(25).color);
    g.fillStyle(0xffffff, 0.4).fillRect(x + 3, y, Math.max(0, fw - 2), 1);
  }
  return g;
}

/** HP-balk in bold-stijl (dikke rand, streepjes per 10%). */
export function boldBar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, frac: number, color: number) {
  g.fillStyle(KIT.ink).fillRect(x - 2, y - 2, w + 4, 10);
  g.fillStyle(0x30303a).fillRect(x, y, w, 6);
  const fw = Math.max(0, Math.round(w * frac));
  g.fillStyle(color).fillRect(x, y, fw, 6);
  g.fillStyle(0xffffff, 0.5).fillRect(x, y, fw, 2);
  for (let i = 1; i < 10; i++) g.fillStyle(KIT.ink, 0.35).fillRect(x + Math.round((w * i) / 10), y, 1, 6);
  return g;
}

/** Bold-onderbalk met een hint links en rechts (zoals "> SWITCH IN" en "X BACK"). */
export function bottomBar(s: Phaser.Scene, left: string, right: string, y = 238) {
  const g = s.add.graphics();
  g.fillStyle(KIT.ink).fillRect(0, y, 480, 270 - y);
  slant(g, 0, y + 3, 480, 270 - y - 3, 0, KIT.paper, KIT.paperDark);
  const ty = Math.round(y + 3 + (270 - y - 3) / 2 - 4);
  const l = text(s, 14, ty, left, KIT.textBlue);
  const r = text(s, 466, ty, right, KIT.textInk).setOrigin(1, 0);
  return { g, l, r };
}

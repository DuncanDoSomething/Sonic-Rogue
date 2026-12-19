// ---------------------------------------------------------------------------
// Uitlegtekst met kleur: getallen in goud, stats in cyaan, wat een move/passive doet in groen
// en nadelen in oranje. Zo zie je bij de eerste blik wat iets doet, in plaats van een muur tekst.
// Werkt per regel: woorden met dezelfde kleur worden één tekst-object.
// ---------------------------------------------------------------------------
import Phaser from 'phaser';

const FONT = '"Press Start 2P", monospace';

export const RICH = {
  num: '#ffd23a',
  stat: '#6ad8ff',
  good: '#7cf07c',
  bad: '#ff9a5a',
};
/** Dezelfde kleuren, donkerder: voor tekst op een lichte (crème) achtergrond, zoals Tails' tips. */
export const RICH_ON_LIGHT: Record<string, string> = {
  [RICH.num]: '#b86a00',
  [RICH.stat]: '#1a5ac0',
  [RICH.good]: '#1a8a2a',
  [RICH.bad]: '#c8401a',
  // de types (TYPE_WORD): SPEED blauw, FLY geel, POWER rood (Duncan: zo zie je meteen welk type het is)
  '#6ab8ff': '#1a50d0',
  '#f2c230': '#a88000',
  '#ff6a5a': '#d02a1a',
};

const STATS = new Set(['atk', 'def', 'spd', 'acc', 'hp', 'boost', 'power', 'pwr']);
const GOOD = new Set([
  'stun', 'stuns', 'stunned', 'flinch', 'flinches', 'crit', 'crits', 'critical', 'heal', 'heals', 'healed',
  'raises', 'dodge', 'dodges', 'survives', 'first', 'miss', 'misses', 'doubled', 'doubles', 'harder', 'free', 'crits',
]);
const BAD = new Set(['lowers', 'costs', 'cost', 'recoil']);
/** woord ervoor dat ook groen wordt: "never misses", "always hits", "strikes first" */
const LEADS = new Set(['never', 'always', 'strikes', 'goes']);
const NUMBER = /^[+\-x]?\d+(\.\d+)?(%|x)?$/i;

/** Kleur per woord (zonder leestekens), of undefined = de basiskleur. */
export function wordColors(words: string[]): Array<string | undefined> {
  const core = (w: string) => w.replace(/^[^\w+\-]+/, '').replace(/[^\w%]+$/, '').toLowerCase();
  const out = words.map(w => {
    const c = core(w);
    if (!c) return undefined;
    if (NUMBER.test(c)) return RICH.num;
    if (STATS.has(c)) return RICH.stat;
    if (GOOD.has(c)) return RICH.good;
    if (BAD.has(c)) return RICH.bad;
    return undefined;
  });
  // "Never misses", "Always strikes first": het woord ervoor hoort erbij
  for (let i = words.length - 2; i >= 0; i--) {
    if (LEADS.has(core(words[i])) && out[i + 1] === RICH.good) out[i] = RICH.good;
  }
  // extra spaties (lege woorden) horen bij het woord ervoor (vooraan: bij het eerste woord),
  // zodat er nooit een tekst-object met alleen spaties is (die meet geen breedte)
  const first = words.findIndex(w => w !== '');
  for (let i = 0; i < words.length; i++) {
    if (words[i] !== '') continue;
    out[i] = i < first ? out[first] : out[i - 1];
  }
  return out;
}

/** Knipt een zin op in regels van max `n` tekens (op woorden). Extra spaties blijven staan. */
export function wrapChars(text: string, n: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line: string | null = null;
    for (const w of para.split(' ')) {
      const next: string = line === null ? w : `${line} ${w}`;
      if (next.length > n && line !== null && line.trim() !== '') { out.push(line); line = w; } else line = next;
    }
    out.push(line ?? '');
  }
  return out;
}

/**
 * Eén regel met kleuren, als tekst-objecten naast elkaar (in `parent` als die er is).
 * Geeft de objecten terug.
 */
export function richLine(scene: Phaser.Scene, x: number, y: number, line: string, base: string, parent?: Phaser.GameObjects.Container, forced?: Array<string | undefined>, palette?: Record<string, string>, stroke?: string) {
  const words = line.split(' ');
  const auto = wordColors(words);
  const mixed = forced ? auto.map((c, i) => forced[i] ?? c) : auto;
  const colors = palette ? mixed.map(c => (c ? palette[c] ?? c : c)) : mixed;
  const objs: Phaser.GameObjects.Text[] = [];
  let i = 0, cx = x;
  while (i < words.length) {
    const color = colors[i] ?? base;
    let j = i;
    while (j + 1 < words.length && (colors[j + 1] ?? base) === color) j++;
    const last = j === words.length - 1;
    const t = scene.add.text(cx, y, words.slice(i, j + 1).join(' ') + (last ? '' : ' '), { fontFamily: FONT, fontSize: '8px', color, ...(stroke ? { stroke, strokeThickness: 3 } : {}) });
    objs.push(t);
    parent?.add(t);
    cx += t.width;
    i = j + 1;
  }
  return objs;
}

/** Markup in uitleg-teksten (zelfde letters als de textbox): {g}goed{/} {b}slecht{/} {n}getal{/} {s}stat{/}. */
const MARKUP: Record<string, string> = { g: RICH.good, b: RICH.bad, n: RICH.num, r: RICH.num, s: RICH.stat, e: RICH.stat,
  // tiers (zelfde kleuren als de rewardkaarten)
  c: '#b4bcd8', u: '#4ade5a', a: '#6ab8ff', p: '#d08aff', o: '#f2c230',
  // types (TYPE_WORD in uiKit): snelheid = a (blauw), vliegen = o (goud), chaos = p (paars), en kracht rood
  x: '#ff6a5a' };

/** Haalt de markup weg; per teken de gevraagde kleur (of undefined). */
function parseMarkup(text: string) {
  let plain = '';
  const charCol: Array<string | undefined> = [];
  for (const part of text.split(/(\{[a-z]\}[\s\S]*?\{\/\})/)) {
    if (!part) continue;
    const m = part.match(/^\{([a-z])\}([\s\S]*)\{\/\}$/);
    const t = m ? m[2] : part;
    for (const ch of t) { plain += ch; charCol.push(m ? MARKUP[m[1]] : undefined); }
  }
  return { plain, charCol };
}

/** Een heel stuk tekst, gewrapt op `cols` tekens. Geeft het aantal regels terug. */
export function richText(scene: Phaser.Scene, x: number, y: number, text: string, cols: number, lineH: number, base: string, parent?: Phaser.GameObjects.Container, palette?: Record<string, string>, stroke?: string) {
  if (!/\{[a-z]\}/.test(text)) {
    const lines = wrapChars(text, cols);
    lines.forEach((l, i) => richLine(scene, x, y + i * lineH, l, base, parent, undefined, palette, stroke));
    return lines.length;
  }
  // met markup: de gemarkeerde woorden in hun kleur, de rest op de gewone manier
  const { plain, charCol } = parseMarkup(text);
  const lines = wrapChars(plain, cols);
  let cur = 0;
  lines.forEach((l, i) => {
    const forced = l.split(' ').map(w => {
      if (!w) return undefined;
      const at = plain.indexOf(w, cur);
      if (at < 0) return undefined;
      cur = at + w.length;
      return charCol[at];
    });
    richLine(scene, x, y + i * lineH, l, base, parent, forced, palette, stroke);
  });
  return lines.length;
}

/** Rijke tekst (de woorden in hun kleur), elke regel in het midden tussen x en x + w. Geeft het aantal regels. */
export function richTextCentered(scene: Phaser.Scene, x: number, y: number, w: number, text: string, cols: number, lineH: number, parent: Phaser.GameObjects.Container, base = '#ffffff', palette?: Record<string, string>, stroke = '#000000') {
  const tmp = scene.add.container(0, 0);
  const n = richText(scene, 0, y, text, cols, lineH, base, tmp, palette, stroke);
  const rows = new Map<number, Phaser.GameObjects.Text[]>();
  for (const o of tmp.list as Phaser.GameObjects.Text[]) rows.set(o.y, [...(rows.get(o.y) ?? []), o]);
  for (const row of rows.values()) {
    const x0 = Math.min(...row.map(o => o.x)), x1 = Math.max(...row.map(o => o.x + o.width));
    const dx = Math.round(x + (w - (x1 - x0)) / 2 - x0);
    row.forEach(o => o.setX(o.x + dx));
  }
  parent.add([...tmp.list]);
  tmp.destroy();
  return n;
}

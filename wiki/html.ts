// ---------------------------------------------------------------------------
// Hulpjes om de pagina's van de wiki te schrijven: veilige tekst, woorden in kleur, sprites en spoilers.
// Links binnen de wiki beginnen met "@/" ("@/heroes/sonic/"): layout.ts maakt daar het goede pad van voor de pagina waar hij op staat.
// ---------------------------------------------------------------------------
import type { FighterType } from '../src/data/fighters';
import type { RelicType } from '../src/data/relics';
import sheets from './img/sprites.json';

export const esc = (t: string | number) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const pct = (n: number) => `${Math.round(n * 100)}%`;
export const turns = (n: number) => `${n} turn${n === 1 ? '' : 's'}`;
/** "EGG HAMMER 3" -> "Egg Hammer 3" */
export const titleCase = (t: string) => t.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
/** "NEW BOSSES" -> "New bosses" */
export const sentenceCase = (t: string) => t.toLowerCase().replace(/^./, c => c.toUpperCase());
/** Voor in een adres: "Leaf Forest" -> "leaf-forest" */
export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------------------------------------------------------------- woorden in kleur
/** Net als in de game: getallen goud, stats cyaan, types in hun eigen kleur, KO rood. **vet** en de markup van de game ({g}goed{/}) kunnen ook. */
const WORDS = new RegExp([
  String.raw`Chaos 0|\d vs \d|No\.2|BACK IN 2`, // (namen met een cijfer erin: geen getal)
  String.raw`(?<bold>\*\*[^*]+\*\*)`,
  String.raw`(?<mark>\{[a-z]\}.*?\{\/\})`,
  String.raw`(?<num>[+-]\d+(?:\.\d+)?%?|\b\d+(?:\.\d+)?(?:-\d+)?%|\b\d+(?:\.\d+)?x\b|\bx\d+(?:\.\d+)?|\b\d+\/\d+\b|\b\d+(?:-\d+)?\b(?! ?-Boost))`,
  String.raw`\b(?<stat>ATK|DEF|SPD|ACC|HP|EXP|Boost)\b`,
  String.raw`\b(?<type>SPEED|FLY|POWER|CHAOS)\b`,
  String.raw`\b(?<ko>KO(?:'d|s)?)\b`,
].join('|'), 'g');
const MARKS: Record<string, string> = { g: 'good', b: 'bad', n: 'num', s: 'stat', a: 'speed', o: 'fly', x: 'power', p: 'chaos' };

export function rich(text: string): string {
  let out = '', at = 0;
  for (const m of text.matchAll(WORDS)) {
    const g = m.groups!, i = m.index!;
    out += esc(text.slice(at, i));
    at = i + m[0].length;
    if (g.bold) out += `<b>${rich(g.bold.slice(2, -2))}</b>`;
    else if (g.mark) out += `<span class="${MARKS[g.mark[1]] ?? 'num'}">${esc(g.mark.slice(3, -3))}</span>`;
    else if (g.num) out += `<span class="num">${esc(g.num)}</span>`;
    else if (g.stat) out += `<span class="stat">${g.stat}</span>`;
    else if (g.type) out += `<span class="type ${g.type.toLowerCase()}">${g.type}</span>`;
    else if (g.ko) out += `<span class="bad">${esc(g.ko)}</span>`;
    else out += esc(m[0]);
  }
  return out + esc(text.slice(at));
}

// ---------------------------------------------------------------- sprites
export type Sheet = keyof typeof sheets;
interface Cell { x: number; y: number; w: number; h: number; /** een animatie: zoveel plaatjes van `fw` breed, en hoe lang elk duurt */ n?: number; fw?: number; d?: number[] }
const cells = (sheet: Sheet) => sheets[sheet] as unknown as Record<string, Cell>;
export const hasSprite = (sheet: Sheet, name: string) => name in cells(sheet);

/** Een sprite, `k` keer zo groot. Een animatie speelt vanzelf af, behalve met `still`. */
export function sprite(sheet: Sheet, name: string, k = 1, cls = '', still = false): string {
  const c = cells(sheet)[name];
  if (!c) throw new Error(`wiki: geen plaatje "${name}" in ${sheet}.png (zie tools/build_wiki_art.py)`);
  const names = ['sprite', `of-${sheet}`, c.n && c.n > 1 && !still ? `${sheet}-${name}` : '', cls].filter(Boolean).join(' ');
  return `<i class="${names}" style="--x:${c.x};--y:${c.y};--w:${c.fw ?? c.w};--h:${c.h};--k:${k}" aria-hidden="true"></i>`;
}

/** De css bij de bladen: waar ze staan, hoe breed ze zijn, en van elke animatie zijn keyframes. */
export function spriteCss(): string {
  const css: string[] = [];
  for (const sheet of Object.keys(sheets) as Sheet[]) {
    css.push(`.of-${sheet}{background-image:url(img/${sheet}.png);--sheet:${sheets[sheet]._.w}}`);
    for (const [name, c] of Object.entries(cells(sheet))) {
      if (!c.n || c.n < 2) continue;
      const total = c.d!.reduce((a, b) => a + b, 0);
      let t = 0;
      const steps = c.d!.map((ms, i) => { const at = +((t / total) * 100).toFixed(3); t += ms; return `${at}%{background-position-x:calc(${c.x + i * c.fw!}*var(--k)*-1px)}`; });
      css.push(`@keyframes ${sheet}-${name}{${steps.join('')}}.${sheet}-${name}{animation:${sheet}-${name} ${total}ms step-end infinite}`);
    }
  }
  return css.join('\n');
}

export const TYPE_NAME: Record<FighterType | RelicType, string> = { speed: 'SPEED', fly: 'FLY', power: 'POWER', chaos: 'CHAOS', neutral: 'NEUTRAL', eggman: 'EGGMAN' };
export const typeIcon = (t: FighterType, k = 1) => sprite('icons', `type_${t}`, k, 'type-icon');
export const typeChip = (t: FighterType) => `<span class="chip t-${t}">${typeIcon(t)}${TYPE_NAME[t]}</span>`;
export const typeWord = (t: FighterType) => `<span class="type ${t}">${TYPE_NAME[t]}</span>`;

// ---------------------------------------------------------------- spoilers
/** Wat eerst dicht is (Duncan, 29 dec 2026): de eindbaas, Silver en Shadow. Wiki.js zet `show-<naam>` op <html> als je het wilt zien. */
export type Secret = 'shadow' | 'silver' | 'final';
export const SECRETS: Secret[] = ['shadow', 'silver', 'final'];
export const SPOILER_TAG = '<em class="tag spoiler">SPOILER</em>';

function addClass(html: string, cls: string): string {
  const m = /^<([a-z0-9]+)(?: class="([^"]*)")?/.exec(html);
  if (!m) throw new Error(`wiki: een spoiler moet één element zijn, niet "${html.slice(0, 60)}"`);
  return `<${m[1]} class="${m[2] ? `${m[2]} ` : ''}${cls}"${html.slice(m[0].length)}`;
}
/** Twee keer hetzelfde element: `shut` tot de bezoeker het wil zien, daarna `open`. Allebei moeten ze één element zijn. */
export const secret = (id: Secret | undefined, shut: string, open: string) => (id ? addClass(shut, `shut-${id}`) + addClass(open, `open-${id}`) : open);
/** Hetzelfde midden in een zin. */
export const secretText = (id: Secret, shut: string, open: string) => `<span class="shut-${id}">${shut}</span><span class="open-${id}">${open}</span>`;

// ---------------------------------------------------------------- vaste stukjes van een pagina
export const LENS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';
/** Een kop op een rode plaat, met rechts ruimte voor een zinnetje of een link. */
export const heading = (title: string, note = '', id = '') => `<h2 class="sec"${id ? ` id="${id}"` : ''}><span>${title}</span>${note ? `<em>${note}</em>` : ''}</h2>`;
/** Waar ben ik: Home / Heroes / Sonic. De laatste is de pagina zelf. */
export const crumbs = (...trail: Array<[string, string?]>) => `<nav class="crumbs" aria-label="Breadcrumbs"><a href="@/">Home</a>${trail.map(([t, to]) => `<i>/</i>${to ? `<a href="@/${to}">${t}</a>` : `<span>${t}</span>`}`).join('')}</nav>`;
export const pageHead = (pic: string, title: string, text: string, updated: string) => `<div class="page-head"><div class="pic">${pic}</div><div><h1>${title}</h1><p>${text}</p><p class="updated">Last updated: ${updated}</p></div></div>`;
export const list = (cls: string, items: string[]) => `<ul class="${cls}">${items.map(t => `<li>${rich(t)}</li>`).join('')}</ul>`;
/** "30, 50 and 70" */
export const andList = (items: Array<string | number>) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

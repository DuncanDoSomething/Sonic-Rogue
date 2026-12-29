import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CREDITS } from '../src/data/credits';
import { FIGHTERS } from '../src/data/fighters';
import { ALTS } from '../src/data/moveAlts';
import { RELICS } from '../src/data/relics';
import { ZONES } from '../src/data/zones';
import checked from '../wiki/checked.json';
import { BOSS_GUIDES, COMING_BOSSES } from '../wiki/content/bosses';
import { HERO_GUIDES } from '../wiki/content/heroes';
import { ZONE_GUIDES } from '../wiki/content/zones';
import { HERO_IDS, RELIC_ROWS, SECRET_WORDS, secretIn } from '../wiki/data';
import { changes, facts } from '../wiki/facts';
import { SECRETS, rich, secret, type Secret } from '../wiki/html';
import { LIVE_ROOT, lostHtml, searchRows, spriteCss, wikiFiles, wikiPages } from '../wiki/site';
import { creditParts } from '../wiki/pages/credits';

const files = wikiFiles({ version: 'test' }), pages = wikiPages(), html = (path: string) => files[`${path}index.html`];
const everyPage = [...pages.map(p => [p.path, html(p.path)]), ['404', lostHtml({ version: 'test' })]];

// ---------------------------------------------------------------- een kleine lezer voor onze eigen html (er zit geen browser in deze tests)
interface Tag { name: string; attrs: Record<string, string>; text: string; /** de klassen van alles waar dit in zit, en van zichzelf */ inside: string[] }
const VOID = ['meta', 'link', 'img', 'input', 'br', 'circle', 'path'];
/** Alle tags van een pagina, met de tekst die er direct in staat. Klopt er iets niet (een tag die niet dichtgaat), dan is dat een fout. */
function read(source: string): Tag[] {
  const all: Tag[] = [], open: Tag[] = [];
  const doc = source.replace(/<!doctype html>/i, '').replace(/<(script)\b[^>]*>[\s\S]*?<\/script>/g, '');
  for (const m of doc.matchAll(/<(\/?)([a-z0-9]+)((?:\s+[a-zA-Z:-]+(?:="[^"]*"|='[^']*')?)*)\s*(\/?)>|[^<]+|</g)) {
    if (m[0] === '<') throw new Error(`losse "<": ${doc.slice(m.index!, m.index! + 80)}`);
    if (!m[2]) { if (open.length) open[open.length - 1].text += m[0]; continue; }
    if (m[1]) { const last = open.pop(); if (last?.name !== m[2]) throw new Error(`</${m[2]}> sluit <${last?.name}>: ${doc.slice(Math.max(0, m.index! - 80), m.index! + 20)}`); continue; }
    const attrs = Object.fromEntries([...m[3].matchAll(/([a-zA-Z:-]+)(?:="([^"]*)"|='([^']*)')?/g)].map(a => [a[1], a[2] ?? a[3] ?? '']));
    const tag: Tag = { name: m[2], attrs, text: '', inside: [...(open[open.length - 1]?.inside ?? []), ...(attrs.class ?? '').split(' ').filter(Boolean)] };
    all.push(tag);
    if (!m[4] && !VOID.includes(m[2])) open.push(tag);
  }
  if (open.length) throw new Error(`niet dicht: ${open.map(t => t.name).join(' ')}`);
  return all;
}
const parsed = new Map(everyPage.map(([path, source]) => [path, read(source)]));
/** Wat je te zien krijgt als alleen deze spoilers open zijn. */
const seen = (tags: Tag[], shown: Secret[] = []) => tags.filter(t => !SECRETS.some(s => t.inside.includes(`${shown.includes(s) ? 'shut' : 'open'}-${s}`)));

describe('wiki', () => {
  it('elke held, zone, boss en relic van de game staat erop', () => {
    const heroes = Object.keys(FIGHTERS).filter(id => FIGHTERS[id].ultimate);
    expect([...HERO_IDS].sort()).toEqual(heroes.sort());
    expect(Object.keys(ZONE_GUIDES).sort()).toEqual(ZONES.map(z => z.id).sort());
    for (const z of [...ZONES.map(z => z.id), 'final']) expect(BOSS_GUIDES.filter(b => b.zone === z).length, z).toBe(1);
    expect(RELIC_ROWS.length).toBe(new Set(Object.values(RELICS).map(r => r.name)).size);
    // elke nieuwe versie van een move ook, op de pagina van zijn held
    for (const [id, alt] of Object.entries(ALTS)) expect(parsed.get(pages.find(p => (p.realTitle ?? p.title) === FIGHTERS[alt.hero].name)!.path)!.some(t => t.attrs.id === id), id).toBe(true);
  });

  it('elke pagina heeft een eigen adres en titel, en precies één kop', () => {
    expect(new Set(pages.map(p => p.path)).size).toBe(pages.length);
    expect(new Set(pages.map(p => p.title)).size).toBe(pages.length);
    for (const [path, tags] of parsed) for (const shown of [[], SECRETS]) expect(seen(tags, shown).filter(t => t.name === 'h1').length, `${path} ${shown}`).toBe(1);
    for (const p of pages) { expect(p.path, p.path).toMatch(/^([a-z0-9-]+\/)*$/); expect(p.desc.length, p.path).toBeLessThanOrEqual(155); }
  });

  it('elke link en elk plaatje bestaat, en geen id staat er dubbel op', () => {
    const ids = new Map([...parsed].map(([path, tags]) => [path, tags.map(t => t.attrs.id).filter(Boolean)]));
    for (const [path, list] of ids) expect(list.length, path).toBe(new Set(list).size);
    /** een adres binnen de wiki, vanaf de map van de pagina: 'heroes/sonic/' + '../../relics/#chiliDog' */
    const check = (from: string, to: string) => {
      const url = new URL(to, `https://x${LIVE_ROOT}${from === '404' ? '' : from}`), path = url.pathname.slice(LIVE_ROOT.length), where = `${from} -> ${to}`;
      if (url.host !== 'x' || url.pathname === LIVE_ROOT.replace('wiki/', '')) return;          // (een andere site, of de game)
      expect(url.pathname.startsWith(LIVE_ROOT), where).toBe(true);
      if (path.startsWith('img/')) { expect(existsSync(`wiki/${path}`), where).toBe(true); return; }
      if (path === 'style.css' || path === 'wiki.js') return;
      expect(ids.has(path), where).toBe(true);
      if (url.hash) expect(ids.get(path), where).toContain(url.hash.slice(1));
    };
    for (const [path, tags] of parsed) for (const t of tags) for (const to of [t.attrs.href, t.attrs.src]) if (to) check(path, to);
    for (const [, , to] of searchRows()) check('', to);
    for (const [, file] of [...spriteCss().matchAll(/url\(([^)]+)\)/g)]) check('', file);
    expect(existsSync('wiki/img/share.png')).toBe(true);
    // (een label of een tab die nergens bij hoort)
    for (const [path, tags] of parsed) for (const t of tags) if (t.attrs['aria-controls']) expect(ids.get(path), `${path} ${t.attrs['aria-controls']}`).toContain(t.attrs['aria-controls']);
  });

  it('verklapt niks: Shadow, Silver en de eindbaas staan alleen in wat dicht is', () => {
    const word = (s: Secret) => new RegExp(`\\b(${SECRET_WORDS[s].map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'i');
    for (const [path, tags] of parsed) {
      const visible = seen(tags), said = visible.map(t => [t.text, t.attrs.content, t.attrs.alt, t.attrs['aria-label'], t.attrs.href?.replace(LIVE_ROOT, ''), t.attrs['data-name']].filter(Boolean).join(' ')).join(' ');
      // (ShadowMastah is iemand die sprites maakt)
      for (const s of SECRETS) expect(said.replace(/Shadow ?Mastah/gi, '').match(word(s))?.[0], `${path} verklapt ${s}`).toBeUndefined();
    }
    for (const [name, what, to, hidden] of searchRows()) if (secretIn(`${name} ${what} ${to}`)) expect(hidden, `zoeken: ${name}`).not.toBe('');
    for (const p of pages) if (p.secret) { expect(secretIn(`${p.path} ${p.title} ${p.desc}`), p.path).toBeUndefined(); expect(html(p.path)).toContain('noindex'); }
    // en open je er een, dan zie je hem ook
    for (const p of pages) if (p.secret) expect(seen(parsed.get(p.path)!, [p.secret]).some(t => t.name === 'h1' && t.text === p.realTitle), p.path).toBe(true);
    // twee elementen naast elkaar kan niet: dan zou het tweede altijd open staan
    expect(() => secret('silver', 'tekst zonder element', '<b>x</b>')).toThrow();
  });

  it('onze eigen teksten zijn nagelezen sinds de game het laatst veranderde', () => {
    const different = changes(checked, facts());
    expect(different, `\nDe game zegt nu iets anders over deze pagina's. Lees de teksten in wiki/content/ na, en draai dan: npm run wiki:checked\n${different.join('\n')}\n`).toEqual([]);
  });

  it('schrijft zoals de game: "enemy", "turns" in plaats van "par", en geen puntkomma\'s', () => {
    for (const [path, tags] of parsed) {
      // (de namen in de credits zijn van andere mensen)
      const text = seen(tags, SECRETS).filter(t => !['style', 'title'].includes(t.name)).map(t => t.text.replace(/&(amp|lt|gt|quot);/g, '')).join('\n');
      expect(text.match(/.*\b(foes?|par)\b.*/i)?.[0], path).toBeUndefined();
      if (path !== 'credits/') expect(text.match(/.*;.*/)?.[0], path).toBeUndefined();
      expect(text.match(/.*(undefined|NaN|\[object|\{[a-z/]\}|\*\*).*/)?.[0], path).toBeUndefined();
    }
  });

  it('de credits van de game staan er allemaal op', () => {
    const parts = creditParts(), all = parts.flatMap(p => p.entries.map(e => `${e.who ?? ''} ${e.what}`)).join(' '), squeeze = (t: string) => t.replace(/ - | |-/g, '');
    let on = false;
    for (const [text, kind] of CREDITS) {
      if (kind === 'head') { on = true; expect(parts.some(p => p.title === text), text).toBe(true); } else if (on && kind !== 'title' && kind !== 'warn' && text) expect(squeeze(all), text).toContain(squeeze(text));
    }
  });

  it('kleurt de goede woorden, en maakt van tekst nooit html', () => {
    expect(rich('ATK +1 & <b>')).toBe('<span class="stat">ATK</span> <span class="num">+1</span> &amp; &lt;b&gt;');
    expect(rich('**2x** {g}HEAL{/} for SPEED')).toBe('<b><span class="num">2x</span></b> <span class="good">HEAL</span> for <span class="type speed">SPEED</span>');
    expect(rich('Chaos 0 KOs')).toBe('Chaos 0 <span class="bad">KOs</span>');
  });

  it('de volgende bosses staan er als "coming soon" op tot ze een eigen pagina hebben', () => {
    for (const [, name] of COMING_BOSSES) expect(BOSS_GUIDES.some(b => b.name === name), name).toBe(false);
    for (const h of HERO_IDS) expect(HERO_GUIDES[h].relics.length, h).toBe(5);
  });
});

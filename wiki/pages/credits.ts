// De credits, uit dezelfde lijst als CREDITS in de game (src/data/credits.ts). De namen van mensen staan er altijd, alleen een geheime held is ???.
import { CREDITS } from '../../src/data/credits';
import { SECRET_NAMES, UPDATED } from '../data';
import { SECRETS, crumbs, esc, heading, pageHead, secretText, sentenceCase, sprite } from '../html';
import type { Page } from '../layout';

interface Entry { who?: string; what: string }
interface Part { title: string; entries: Entry[] }

/** In de game past een regel vaak niet op het scherm en loopt hij door op de volgende. Hier plakken we ze weer aan elkaar: "wie - wat". */
export function creditParts(lines = CREDITS): Part[] {
  const parts: Part[] = [];
  let entry: Entry | undefined, names = '';
  lines.forEach(([text, kind], i) => {
    if (kind === 'title' || kind === 'warn' || !text) { entry = undefined; return; }
    if (kind === 'head') { parts.push({ title: text, entries: [] }); entry = undefined; return; }
    if (!parts.length) return;                                                              // (de titel van de game zelf)
    const dash = text.indexOf(' - ');
    if (dash < 0 && text.endsWith(',') && lines[i + 1]?.[0].includes(' - ')) { names = `${text} `; return; }
    if (dash < 0 && entry && (entry.who || text.startsWith('('))) { entry.what += ` ${text}`; return; }
    entry = dash < 0 ? { what: text } : { who: names + text.slice(0, dash), what: text.slice(dash + 3) };
    names = '';
    parts[parts.length - 1].entries.push(entry);
  });
  return parts;
}

/** Met een hoofdletter, en een geheime naam eerst als ???. */
const hide = (text: string) => SECRETS.reduce((t, s) => t.replace(new RegExp(SECRET_NAMES[s].join('|'), 'g'), name => secretText(s, '???', name)), esc(text.replace(/^[a-z]/, c => c.toUpperCase())));
const TITLES: Record<string, string> = { 'SONIC THE HEDGEHOG': 'Sonic the Hedgehog' };

export const creditsPage = (): Page => ({
  path: 'credits/', nav: 'credits/', title: 'Credits',
  desc: 'Everyone who made the sprites, sounds and tools behind Sonic Rogue.',
  body: `${crumbs(['Credits'])}${pageHead(sprite('icons', 'ring', 4), 'Credits', 'Sonic Rogue is a fan game by Duncan, inspired by PokeRogue. The sprites and sounds on this wiki come from the game. Thank you to everyone below!', UPDATED)}
${creditParts().map(p => `${heading(TITLES[p.title] ?? sentenceCase(p.title))}<dl class="credits">${p.entries.map(e => (e.who ? `<div><dt>${esc(e.who)}</dt><dd>${hide(e.what)}</dd></div>` : `<div class="whole"><dd>${hide(e.what)}</dd></div>`)).join('')}</dl>`).join('\n')}`,
});

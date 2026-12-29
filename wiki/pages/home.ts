// De voorpagina: het startscherm van de game, wat er nieuw is, en de weg naar de rest.
import { ZONES } from '../../src/data/zones';
import { bossCard, heroCard } from '../cards';
import { BOSS_GUIDES } from '../content/bosses';
import { GAME, HERO_IDS, NEW_BOSSES, PATCH_NAME, RELIC_ROWS } from '../data';
import { heading, sprite } from '../html';
import type { Page } from '../layout';

const plate = (to: string, text: string, cls = '') => `<a class="plate${cls ? ` ${cls}` : ''}" href="${to}"><span>${text}</span></a>`;
const shortcut = (to: string, pic: string, name: string, text: string) => `<a class="shortcut" href="@/${to}">${pic}<span><b>${name}</b><small>${text}</small></span></a>`;
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const word = (n: number) => NUMBER[n] ?? `${n}`;

export const homePage = (): Page => ({
  path: '', nav: '', title: 'Sonic Rogue Wiki',
  desc: 'Heroes, moves, relics, zones and bosses of Sonic Rogue, a free Sonic fan game you play in your browser.',
  body: `<div class="start"><div class="sky"></div><div class="title"><img class="big-logo" src="@/img/logo-heroes.png" alt="Sonic Rogue" width="418" height="168"><div class="board"><h1>Sonic Rogue Wiki</h1><p>Heroes, moves, relics, zones and bosses. Everything you need for your next run.</p></div></div>
<nav class="menu" aria-label="Quick menu">${plate(GAME, `${sprite('icons', 'ring', 2)}Play the game`, 'gold')}${plate('@/heroes/', 'Heroes')}${plate('@/bosses/', 'Bosses')}${plate('@/relics/', 'Relics')}${plate('@/guide/', 'Beginner guide')}</nav></div>
${NEW_BOSSES.length ? heading(`New in the ${PATCH_NAME}`, '<a href="@/patch-notes/">Read the patch notes</a>') : heading('Bosses', '<a href="@/bosses/">All bosses</a>')}
<div class="grid five">${(NEW_BOSSES.length ? NEW_BOSSES : BOSS_GUIDES).map(b => bossCard(b, NEW_BOSSES.length > 0)).join('\n')}</div>
${heading('Heroes', '<a href="@/heroes/">All heroes</a>')}
<div class="grid heroes">${HERO_IDS.map(heroCard).join('\n')}</div>
${heading('Start here')}
<div class="grid three">
${shortcut('guide/', `<span class="shortcut-pic low">${sprite('heroes', 'guide_tails', 2)}</span>`, 'Beginner guide', 'Your first run, step by step, with tips from Tails.')}
${shortcut('relics/', `<span class="shortcut-pic plain">${['ui__monitor_shoes', 'mon_tornado', 'ui__monitor_power'].map(i => sprite('icons', i, 2)).join('')}</span>`, 'Relics', `All ${RELIC_ROWS.length} relics, and what a full set gives you.`)}
${shortcut('zones/', '<span class="shortcut-pic z-twinkle"></span>', 'Zones', `${word(ZONES.length).replace(/^./, c => c.toUpperCase())} zones, ${word(new Set(ZONES.flatMap(z => z.effect?.kind ?? [])).size)} zone effects, and how to deal with them.`)}
</div>`,
});

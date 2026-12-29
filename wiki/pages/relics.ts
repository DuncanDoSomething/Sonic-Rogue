// Alle relics op een pagina, met filters op set en zeldzaamheid, en wat een volle set je geeft.
import { SET_TYPES } from '../../src/data/relics';
import { relicCard, setCards } from '../cards';
import { RELIC_ROWS, UPDATED } from '../data';
import { LENS, TYPE_NAME, crumbs, heading, pageHead, sprite, typeIcon } from '../html';
import type { Page } from '../layout';

const button = (is: string, text: string, label = '') => `<button data-is="${is}" type="button"${label ? ` aria-label="${label}"` : ''}>${text}</button>`;
const all = '<button class="active" data-is="*" type="button">All</button>';

export const relicsPage = (): Page => ({
  path: 'relics/', nav: 'relics/', title: 'Relics',
  desc: `All ${RELIC_ROWS.length} relics of Sonic Rogue and what they do, plus the Speed, Fly and Power set bonuses.`,
  body: `${crumbs(['Relics'])}${pageHead(sprite('icons', 'ui__monitor_shoes', 3), 'Relics', 'Relics help your whole team for the rest of the run. You get them from rivals, bosses and a little luck.', UPDATED)}
${heading('Set bonuses')}${setCards()}
${heading('All relics', `Showing <b data-count="relic">${RELIC_ROWS.length}</b> relics`)}
<div class="filter" data-filter="relic"><label class="search">${LENS}<input type="search" placeholder="Search a relic or effect" aria-label="Search a relic or effect" data-find></label>
<div class="group" data-group="set">${all}${SET_TYPES.map(t => button(t, typeIcon(t, 1.5), TYPE_NAME[t])).join('')}${button('neutral', 'Neutral')}${button('hero', 'Hero')}${button('eggman', 'Eggman')}</div>
<div class="group" data-group="rarity">${all}${button('common', 'Common')}${button('uncommon', 'Uncommon')}${button('rare', 'Rare')}${button('starter', 'Starter')}</div></div>
<div class="grid relics" data-list="relic">${RELIC_ROWS.map(relicCard).join('\n')}</div><p class="empty" hidden>No relic found.</p>`,
});

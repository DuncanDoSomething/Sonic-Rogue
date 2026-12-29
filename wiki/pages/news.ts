// De patch notes, uit dezelfde lijst als PATCH NOTES in de game (src/data/patchNotes.ts).
import { PATCH, type PatchCard, type PatchNumber } from '../../src/data/patchNotes';
import { RELICS } from '../../src/data/relics';
import { bossCard } from '../cards';
import { HERO_GUIDES } from '../content/heroes';
import { NEW_BOSSES, PATCH_NAME, UPDATED, relicIcon, secretIn } from '../data';
import { SPOILER_TAG, crumbs, esc, heading, pageHead, rich, secret, sentenceCase, sprite, titleCase } from '../html';
import type { Page } from '../layout';

const number = (n: PatchNumber) => `<span class="patch-number ${n.good ? 'good' : 'bad'}">${n.label ? `<small>${n.label}</small>` : ''}${n.was ? `<s>${n.was}</s>` : ''}<b>${n.now}</b></span>`;
const card = (icon: string, name: string, text: string, numbers = '') => `<div class="patch-card"><span class="relic-icon">${icon}</span><div><b>${name}</b><p>${text}</p>${numbers}</div></div>`;
function patchCard(c: PatchCard): string {
  const icon = c.relic ? sprite('icons', relicIcon(RELICS[c.relic])) : sprite('icons', `head_${c.head}`, 2);
  return secret(HERO_GUIDES[c.head ?? '']?.secret ?? secretIn(`${c.name} ${c.text}`),
    card('<b class="question">?</b>', '???', `A change for something secret. ${SPOILER_TAG}`),
    card(icon, esc(titleCase(c.name)), rich(c.text), c.numbers ? `<p class="patch-numbers">${c.numbers.map(number).join('')}</p>` : ''));
}

export const newsPage = (): Page => ({
  path: 'patch-notes/', nav: 'patch-notes/', title: 'Patch notes',
  desc: `What is new in Sonic Rogue: the ${PATCH_NAME} of ${UPDATED}.`,
  body: `${crumbs(['Patch notes'])}${pageHead(sprite('icons', 'mon_alert', 3), PATCH_NAME, rich(PATCH.intro), UPDATED)}
${NEW_BOSSES.length ? `${heading('New bosses')}<div class="grid five">${NEW_BOSSES.map(b => bossCard(b)).join('\n')}</div>` : ''}
${heading('Changes')}<div class="grid three top-align">${PATCH.changed.map(col => `<div class="patch-col"><h3>${sentenceCase(col.name)}</h3>${col.cards.map(patchCard).join('')}</div>`).join('\n')}</div>
<div class="two">${PATCH.fixed.map(l => `<div>${heading(sentenceCase(l.name))}<ul class="tips">${l.lines.map(t => secret(secretIn(t), '<li>Something about a secret.</li>', `<li>${rich(t)}</li>`)).join('')}</ul></div>`).join('\n')}</div>`,
});

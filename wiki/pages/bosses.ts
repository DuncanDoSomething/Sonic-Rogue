// De bosses: de lijst, en per machine van Eggman een pagina met zijn regel, hoe je hem verslaat en wat je ervan ziet.
import { BOSS_RULES, type BossRuleId } from '../../src/data/bossRules';
import { WAVES_PER_ZONE, ZONES, isMainBossWave } from '../../src/data/zones';
import { bossCard, machine } from '../cards';
import { BOSS_GUIDES, COMING_BOSSES, type BossGuide } from '../content/bosses';
import { UPDATED, bossPath, bring, isNew, shieldsOf, typesOf, waveOf, zoneById, zonePath } from '../data';
import { andList, crumbs, esc, heading, list, pageHead, rich, sprite, turns, typeChip, typeWord } from '../html';
import type { Page } from '../layout';

/** De waves met een zone boss: het einde van een zone waar geen machine van Eggman wacht. */
const zoneBossWaves = () => ZONES.map((_z, i) => (i + 1) * WAVES_PER_ZONE).filter(w => !isMainBossWave(w) && !BOSS_GUIDES.some(b => waveOf(b) === w));

export const bossesPage = (): Page => ({
  path: 'bosses/', nav: 'bosses/', title: 'Bosses',
  desc: 'Every Eggman boss of Sonic Rogue: the rule of each machine, its type and shields, and how to beat it.',
  body: `${crumbs(['Bosses'])}${pageHead(sprite('heroes', 'talk_eggman_smug'), 'Bosses', 'Every Eggman machine has its own rule. Learn the rule, and you can beat the boss.', UPDATED)}
${heading('Eggman machines', `Showing <b>${BOSS_GUIDES.length}</b> bosses`)}<div class="grid five">${BOSS_GUIDES.map(b => bossCard(b, isNew(b.zone))).join('\n')}</div>
${heading('Zone bosses', `Waves ${andList(zoneBossWaves())}`, 'zone-bosses')}<div class="grid three">${COMING_BOSSES.map(([id, name]) => `<div class="coming"><span>${sprite('bosses', id, 2)}</span><div><b>${name}</b><small>Page coming soon</small></div></div>`).join('')}</div>`,
});

// ---------------------------------------------------------------- een boss
const ruleIcon = (id: BossRuleId) => `<i class="rule-icon">${sprite('icons', `trait_${id}`, 2)}</i>`;
const ruleSteps = (steps: Array<[string, string]>) => `<ol class="rule" style="--n:${steps.length > 4 ? 3 : steps.length}">${steps.map(([title, text]) => `<li><h3>${esc(title)}</h3><p>${rich(text)}</p></li>`).join('')}</ol>`;
const fact = (name: string, value: string) => `<div><small>${name}</small><b>${value}</b></div>`;

export function bossPage(b: BossGuide): Page {
  const rule = BOSS_RULES[b.rule], types = typesOf(b), zone = zoneById[b.zone], two = b.part2;
  return {
    path: bossPath(b), nav: 'bosses/', secret: b.secret, realTitle: b.name,
    title: b.secret ? 'Final boss' : b.name,
    desc: b.secret ? 'The final boss of Sonic Rogue. Spoiler warning!' : `How to beat the ${b.name} in Sonic Rogue: how ${rule.name} works, what to bring, and tips.`,
    body: `${crumbs(['Bosses', 'bosses/'], [b.name])}
<div class="boss-head"><span class="scene z-${b.zone}"><span class="floor"></span>${machine(b, 2)}</span><div class="zone-text"><small>${b.secret ? 'FINAL BOSS' : 'EGGMAN BOSS'}</small><h1>${b.name}</h1><p class="slogan">${esc(b.short)}</p><p class="chips">${types.map(typeChip).join('')}<span class="chip">Wave ${waveOf(b)}</span>${zone ? `<a class="chip" href="@/${zonePath(zone.id)}">${zone.name}</a>` : ''}</p>
<div class="facts">${fact('Shields', shieldsOf(b))}${fact('For an S or A rank', `${turns(rule.par)} or less`)}${fact('Bring', andList(bring(types).map(typeWord)))}</div></div></div>
<blockquote class="says eggman">${sprite('heroes', 'talk_eggman_angry')}<p>${esc(b.quote)}</p></blockquote>
${heading(`${ruleIcon(b.rule)}${two ? 'Part 1' : 'The rule'}: ${rule.name}`, two ? b.name : '')}${ruleSteps(b.how)}
${two ? `${heading(`${ruleIcon(two.rule)}Part 2: ${BOSS_RULES[two.rule].name}`, two.name)}<div class="part2 z-final">${['jam', 'egg', 'smash'].map(k => sprite('bosses', k, 3)).join('')}</div>${ruleSteps(two.how)}` : ''}
<div class="two"><div>${heading('How to beat it')}${list('tips', b.tips)}</div><div>${heading('What you see')}<p class="look">${rich(b.look)}</p><div class="last"><h3>${sprite('icons', 'trait_lastStand', 2)}Last shield</h3><p>${rich(b.last)}</p></div></div></div>`,
  };
}

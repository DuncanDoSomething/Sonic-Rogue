// ---------------------------------------------------------------------------
// De kaartjes die op meer dan een pagina staan: held, boss, zone en relic, en de drie types tegen elkaar.
// Een geheime held, relic of boss heeft twee kaartjes: een dichte (???) en de echte, zie `secret` in html.ts.
// ---------------------------------------------------------------------------
import { BOSS_RULES } from '../src/data/bossRules';
import { FIGHTERS, TYPE_BEATS, TYPE_STRONG, TYPE_WEAK, type BaseType } from '../src/data/fighters';
import { SET_BONUS, SET_NAMES, SET_TYPES, TIER_LABEL, type RelicDef } from '../src/data/relics';
import { FINAL_WAVE } from '../src/data/zones';
import type { BossGuide } from './content/bosses';
import { HERO_GUIDES } from './content/heroes';
import { bossOf, bossPath, heroPath, relicIcon, waveOf, zoneById, zonePath } from './data';
import { SPOILER_TAG, esc, rich, secret, sentenceCase, sprite, typeChip, typeIcon } from './html';

export const heroCard = (h: string) => {
  const f = FIGHTERS[h], g = HERO_GUIDES[h];
  return secret(g.secret,
    `<a class="hero-card h-secret" href="@/${heroPath(h)}" data-type="?" data-name="???">${SPOILER_TAG}<span class="art">${g.secret ? sprite('heroes', `art_${h}_x`, 2) : ''}</span><b>???</b></a>`,
    `<a class="hero-card h-${h}" href="@/${heroPath(h)}" data-type="${f.type}" data-name="${esc(f.name.toLowerCase())}">${typeIcon(f.type, 2)}<span class="art">${sprite('heroes', `art_${h}`, 2)}</span><b>${f.name}</b></a>`);
};

/** De machine van een boss. De hamer van de Tank II hangt aan kettingballen naast hem (dus die staat er los bij). */
export const machine = (b: BossGuide, k: number) => (b.secret ? sprite('bosses', 'robo', k, 'machine')
  : b.zone === 'leafforest' ? `<span class="tank" style="--k:${k}">${sprite('bosses', 'mallet', k, 'mallet')}${sprite('bosses', b.zone, k, 'machine')}</span>` : sprite('bosses', b.zone, k, 'machine'));
/** De brede machines iets kleiner, dan passen ze op hun kaartje. */
const CARD_SCALE: Record<string, number> = { twinkle: 1.2, leafforest: 1.4, skycanyon: 1.4 };
export const bossCard = (b: BossGuide, isNew = true) => {
  const zone = zoneById[b.zone]?.name;
  return secret(b.secret,
    `<a class="boss-card unknown" href="@/${bossPath(b)}"><span class="scene z-final">${sprite('heroes', 'patch_secret_glow', 1.5, 'machine glow')}${sprite('heroes', 'patch_secret', 1.5, 'machine')}<b class="question">?</b></span>${SPOILER_TAG}<span class="caption"><b>???</b><small>Wave ${waveOf(b)}</small></span></a>`,
    `<a class="boss-card" href="@/${bossPath(b)}"><span class="scene z-${b.zone}">${machine(b, CARD_SCALE[b.zone] ?? 1.5)}</span>${typeIcon(BOSS_RULES[b.rule].type, 1.5)}${isNew ? '<em class="tag new">NEW</em>' : ''}<span class="caption"><b>${b.name}</b><small>Wave ${waveOf(b)}${zone ? `, ${zone}` : ''}</small></span></a>`);
};

export const zoneCard = (id: string) => {
  const z = zoneById[id], effect = z.effect ? `<span class="effect-name" style="--e:${z.effect.color}">${z.effect.name}</span>` : '<span class="effect-name none">No zone effect</span>';
  return `<a class="zone-card" href="@/${zonePath(id)}"><span class="scene z-${id}"></span><span class="caption"><b>${z.name}</b><small>${effect}<span>${bossOf(id).name}</span></small></span></a>`;
};
/** Achter de laatste zone: wave 90. */
export const lastWaveCard = (b: BossGuide) => secret(b.secret,
  `<a class="zone-card" href="@/${bossPath(b)}"><span class="scene z-final"></span><span class="caption"><b>???</b><small><span>Wave ${FINAL_WAVE}</span>${SPOILER_TAG}</small></span></a>`,
  `<a class="zone-card" href="@/${bossPath(b)}"><span class="scene z-final"></span><span class="caption"><b>Space</b><small><span class="effect-name none">The final boss</span></small></span></a>`);

/** In welke kleur een relic staat: die van zijn set, of van zijn held. */
export const relicColor = (r: RelicDef) => (r.hero ? `h-${r.hero}` : `t-${r.type}`);
export const relicCard = (r: RelicDef) => {
  const hidden = r.hero ? HERO_GUIDES[r.hero].secret : undefined, gizoid = r.tier === 'gizoid';
  const kind = r.hero ? `${FIGHTERS[r.hero].name} only` : gizoid ? 'Any type' : r.type === 'neutral' ? 'Neutral' : r.type === 'eggman' ? 'Eggman' : `${SET_NAMES[r.type]} set`;
  const text = gizoid ? 'Counts as a SPEED, FLY or POWER relic for your set. You choose which one.' : r.desc;
  const rarity = r.tier === 'eggman' ? '' : `<span class="rarity r-${r.tier}">${sentenceCase(TIER_LABEL[r.tier])}</span>`;
  const card = (cls: string, name: string, icon: string, tags: string, body: string, find: string, id = '') =>
    `<article class="relic-card ${cls}"${id ? ` id="${id}"` : ''} data-set="${r.hero ? 'hero' : gizoid ? SET_TYPES.join(' ') : r.type}" data-rarity="${r.tier}" data-name="${esc(find.toLowerCase())}"><div class="relic-icon">${icon}</div><div><h3>${name}</h3><p class="relic-tags">${tags}</p><p>${body}</p></div></article>`;
  return secret(hidden,
    card('t-secret', '???', '<b class="question">?</b>', `<span class="set">Secret hero</span>${rarity}`, `A relic for a secret hero. ${SPOILER_TAG}`, '???'),
    card(relicColor(r), esc(r.name), sprite('icons', relicIcon(r), 2), `<span class="set">${kind}</span>${rarity}`, `${rich(text)}${r.catch ? `<span class="catch">${rich(r.catch)}</span>` : ''}`, `${r.name} ${text} ${r.catch ?? ''}`, r.id));
};

/** Wat je krijgt voor een set van 3 (en van 5). */
export const setCards = (both = true) => `<div class="grid three sets">${SET_TYPES.map(t => `<article class="set-card t-${t}"><h3>${typeIcon(t, 2)}${SET_NAMES[t]} set</h3>${SET_BONUS[t].slice(0, both ? 2 : 1).map((text, i) => `<p><b>${[3, 5][i]}</b><span>${rich(text)}</span></p>`).join('')}</article>`).join('')}</div>`;

/** Speed > Fly > Power > Speed. */
export const matchups = (text = '') => `<div class="types">${(Object.entries(TYPE_BEATS) as Array<[BaseType, BaseType]>).sort(([a], [b]) => ORDER.indexOf(a) - ORDER.indexOf(b))
  .map(([a, b]) => `<div class="matchup">${typeChip(a)}<span class="beats"><b>${TYPE_STRONG}x</b>beats</span>${typeChip(b)}</div>`).join('')}<p>${text}There is also one secret type. Nothing beats it, and it beats nothing.</p></div>`;
const ORDER: BaseType[] = ['speed', 'fly', 'power'];
export const WEAK_TEXT = rich(`The other way around you deal only ${TYPE_WEAK}x damage. `);

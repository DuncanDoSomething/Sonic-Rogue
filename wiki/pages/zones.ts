// De zones: de route van een run, en per zone een pagina met zijn effect, tips, boss en badniks.
import { COUNTERS, FIGHTERS, TRAITS, type CounterId, type TraitId } from '../../src/data/fighters';
import { FINAL_WAVE, WAVES_PER_ZONE, ZONES } from '../../src/data/zones';
import { zoneTopics } from '../../src/data/zoneGuide';
import { bossCard, lastWaveCard, zoneCard } from '../cards';
import { ZONE_GUIDES } from '../content/zones';
import { STRETCHES, UPDATED, bossOf, bossPath, placeOf, stretchOf, waveOf, wavesOf, zoneById, zonePath } from '../data';
import { andList, crumbs, esc, hasSprite, heading, list, pageHead, plural, rich, sentenceCase, sprite, titleCase, typeChip } from '../html';
import type { Page } from '../layout';

/** Kiezen doe je vanaf de eerste groep met meer dan een zone. */
const firstChoice = () => STRETCHES.find(s => s.zones.length > 1)!;
const ORDER = ['', 'first', 'second', 'third', 'fourth'];

export function zonesPage(): Page {
  const topic = (wild: boolean) => zoneTopics(ZONES[0].id, wild).find(t => t.name === (wild ? 'WILD' : 'CALM'))!.text.map(t => `<p>${rich(t)}</p>`).join('');
  const stretch = STRETCHES.map(s => `<section style="--n:${s.zones.length};--span:${s.zones.length > 1 ? 6 : 3}"><h2 class="sub"><span>Waves ${wavesOf(s)}${s.zones.length > 1 ? ', in any order' : ''}</span></h2><div class="grid zones">${s.zones.map(zoneCard).join('')}</div></section>`).join('\n');
  return {
    path: 'zones/', nav: 'zones/', title: 'Zones',
    desc: `All ${ZONES.length} zones of Sonic Rogue: which waves they are, their zone effect, their boss and their badniks.`,
    body: `${crumbs(['Zones'])}${pageHead('<span class="scene z-leafforest"></span>', 'Zones', `A run goes through all ${ZONES.length} zones, ${WAVES_PER_ZONE} waves each. From the ${ORDER[firstChoice().from] ?? firstChoice().from} zone on you choose your own route.`, UPDATED)}
<div class="route">${stretch}
<section style="--n:1;--span:6"><h2 class="sub"><span>Wave ${FINAL_WAVE}</span></h2><div class="grid zones">${lastWaveCard(bossOf('final'))}</div></section></div>
${heading('Calm or Wild?')}<div class="pair"><div class="calm"><h3>Calm</h3>${topic(false)}</div><div class="wild"><h3>Wild</h3>${topic(true)}</div></div>`,
  };
}

// ---------------------------------------------------------------- een zone
const ABILITIES: Record<string, { name: string; short: string }> = { ...TRAITS, ...COUNTERS };
export const badnikCard = (id: string) => {
  const f = FIGHTERS[id], traits = [f.trait, ...(f.counters ?? [])].filter(Boolean) as Array<TraitId | CounterId>;
  return `<article class="badnik" id="${id}"><div class="badnik-pic">${sprite('badniks', id, 2)}</div><div><h3>${esc(f.name)}</h3><p class="chips">${typeChip(f.type)}</p>${traits.map(t => `<p class="trait"><b>${hasSprite('icons', `trait_${t}`) ? sprite('icons', `trait_${t}`) : ''}${esc(ABILITIES[t].name)}</b>${rich(ABILITIES[t].short)}</p>`).join('')}</div></article>`;
};

/** Komt een zone op meer dan een plek, dan wacht zijn machine maar op een van die waves. */
function bossNote(id: string): string {
  const { from, to } = stretchOf(id), wave = waveOf(bossOf(id)), others = Array.from({ length: to - from + 1 }, (_, i) => (from + i) * WAVES_PER_ZONE).filter(w => w !== wave);
  if (!others.length) return '';
  const last = others[0] === FINAL_WAVE;
  return `<p class="note">${rich(`This boss waits on wave ${wave}. On wave ${andList(others)} you meet `)}${last ? `the <a href="@/${bossPath(bossOf('final'))}">final boss</a>` : 'a <a href="@/bosses/#zone-bosses">zone boss</a>'}.</p>`;
}

export function zonePage(id: string): Page {
  const z = zoneById[id], g = ZONE_GUIDES[id], effect = z.effect, chosen = stretchOf(id);
  const topics = zoneTopics(id).filter(t => t.name !== 'BADNIKS'), hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  // (het venster in de game heeft de ballen aan de linkerkant, hier niet)
  const cards = topics.map((t, i) => `<article class="effect${i ? '' : ' first'}" style="--e:${t.col}"><h3>${t.ball !== undefined ? `<i class="ball" style="--e:${hex(t.ball)}"></i>` : ''}${esc(i ? sentenceCase(t.title ?? t.name) : titleCase(t.title ?? t.name))}${t.side ? `<em>${t.side}</em>` : ''}</h3>${t.text.filter(x => !/on the left/.test(x)).map(x => `<p>${rich(x)}</p>`).join('')}</article>`);
  return {
    path: zonePath(id), nav: 'zones/', title: z.name,
    desc: `${z.name} in Sonic Rogue: ${effect ? `the ${titleCase(effect.name)} zone effect` : 'no zone effect'}, tips, the boss and its ${z.enemies.length} badniks.`,
    body: `${crumbs(['Zones', 'zones/'], [z.name])}
<div class="zone-head"><span class="scene z-${id}"></span><div class="zone-text"><small>ZONE</small><h1>${z.name}</h1><p class="slogan">${esc(g.short)}</p><p class="chips"><span class="chip">${placeOf(id)}</span><span class="chip">Waves ${wavesOf(chosen)}</span>${effect ? `<span class="chip effect-name" style="--e:${effect.color}">${effect.name}</span>` : ''}</p></div></div>
${heading('Zone effect')}${effect ? `<div class="effects" style="--n:${[3, 5].includes(cards.length) ? 2 : 3}">${cards.join('')}</div>` : '<p class="intro">This zone has no effect. Just you and the badniks.</p>'}
<div class="two"><div>${heading('Tips')}${list('tips', g.tips)}</div><div>${heading('Boss')}<div class="one">${bossCard(bossOf(id), false)}</div>${bossNote(id)}</div></div>
${heading('Who lives here', plural(z.enemies.length, 'badnik'))}<div class="grid badniks">${z.enemies.map(badnikCard).join('')}</div>`,
  };
}
